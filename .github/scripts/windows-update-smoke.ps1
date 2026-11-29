param(
  [Parameter(Mandatory=$true)][string]$BaseArchive,
  [Parameter(Mandatory=$true)][string]$UpdateArchive,
  [Parameter(Mandatory=$true)][string]$Manifest,
  [Parameter(Mandatory=$true)][string]$WorkspaceRoot
)
$ErrorActionPreference = 'Stop'
if (-not [IO.Path]::IsPathRooted($WorkspaceRoot)) { throw 'Use an absolute isolated test workspace.' }
if (Test-Path $WorkspaceRoot) { throw 'The update smoke workspace must be a new directory.' }
foreach ($file in @($BaseArchive, $UpdateArchive, $Manifest)) {
  if (-not [IO.Path]::IsPathRooted($file) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
    throw 'Provide absolute paths to the base ZIP, update ZIP, and signed manifest.'
  }
}
New-Item -ItemType Directory -Path $WorkspaceRoot | Out-Null
$Extracted = Join-Path $WorkspaceRoot 'extracted'
Expand-Archive -LiteralPath $BaseArchive -DestinationPath $Extracted
$AppDirectory = Join-Path $Extracted 'PRISM'
$Exe = Join-Path $AppDirectory 'PRISM.exe'
$RouteCache = Join-Path $AppDirectory 'resources/desktop/web/apps/web/.next/server/route-cache'
if (-not (Test-Path -LiteralPath $Exe)) { throw 'The base archive does not contain PRISM.exe.' }
$PrismProfile = Join-Path $WorkspaceRoot 'test'
New-Item -ItemType Directory -Path $PrismProfile | Out-Null
$Ready = Join-Path $PrismProfile 'ready.json'
$State = Join-Path $PrismProfile 'updater-state.json'
$ActiveManifest = Join-Path $WorkspaceRoot 'manifest-active.json'
$CorruptionMarker = Join-Path $WorkspaceRoot 'corrupt-download'
$Utf8 = [Text.UTF8Encoding]::new($false)
$SignedManifest = [IO.File]::ReadAllText($Manifest)
$Envelope = $SignedManifest | ConvertFrom-Json
$Payload = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Envelope.payload)) | ConvertFrom-Json
$TargetVersion = $Payload.version
if (-not $TargetVersion -or $Payload.url -ne 'http://127.0.0.1:38744/PRISM-Windows-x64.zip') {
  throw 'The test manifest must name the loopback archive on port 38744.'
}
$PrismProcess = $null
$ServerProcess = $null
$PreviousSmokeDir = $env:PRISM_WINDOWS_SMOKE_DIR
$PreviousFeed = $env:PRISM_WINDOWS_UPDATE_TEST_FEED
$CdpPort = 38745

# Keep the test server runtime outside the program folder so the updater can replace that folder.
$ServerNode = Join-Path $WorkspaceRoot 'server-node.exe'
Copy-Item -LiteralPath (Join-Path $AppDirectory 'resources/runtime/node.exe') -Destination $ServerNode
$ServerScript = Join-Path $WorkspaceRoot 'server.mjs'
$ServerReady = Join-Path $WorkspaceRoot 'server-ready'
$ServerSource = @'
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { Transform } from 'node:stream';
const [manifest, archive, corrupt, ready] = process.argv.slice(2);
const server = createServer((request, response) => {
  if (request.method !== 'GET') { response.writeHead(405).end(); return; }
  if (request.url === '/windows-update.json') {
    const bytes = readFileSync(manifest);
    response.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': bytes.length, 'Cache-Control': 'no-store' });
    response.end(bytes);
    return;
  }
  if (request.url === '/PRISM-Windows-x64.zip') {
    response.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': statSync(archive).size });
    const source = createReadStream(archive);
    source.on('error', () => response.destroy());
    if (!existsSync(corrupt)) { source.pipe(response); return; }
    let changed = false;
    source.pipe(new Transform({ transform(chunk, _encoding, next) {
      if (!changed && chunk.length) { chunk[0] ^= 1; changed = true; }
      next(null, chunk);
    } })).pipe(response);
    return;
  }
  response.writeHead(404).end();
});
server.listen(38744, '127.0.0.1', () => writeFileSync(ready, 'ready'));
'@
[IO.File]::WriteAllText($ServerScript, $ServerSource, $Utf8)

# CDP is enabled only on the disposable test process, never in a shipped app configuration.
$BrowserScript = Join-Path $WorkspaceRoot 'browser-storage.mjs'
$BrowserInput = Join-Path $WorkspaceRoot 'browser-storage.json'
$BrowserSource = @'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const [port, origin, input] = process.argv.slice(2);
assert.equal(origin, 'http://127.0.0.1:38741');
assert.equal(port, '38745');
const instruction = JSON.parse(readFileSync(input, 'utf8'));
assert.ok(['seed', 'verify'].includes(instruction.mode));
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = targets.find((entry) => entry.type === 'page' && entry.url.startsWith(origin + '/') && !entry.url.includes('/focus-pet'));
assert.ok(target, 'The isolated native workspace has no CDP page');
const address = new URL(target.webSocketDebuggerUrl);
assert.equal(address.protocol, 'ws:');
assert.ok(['127.0.0.1', 'localhost'].includes(address.hostname));
assert.equal(address.port, port);
const socket = new WebSocket(address);
try {
  const result = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('The browser storage check timed out')), 15000);
    const fail = (error) => { clearTimeout(timeout); reject(error); };
    socket.onerror = () => fail(new Error('Could not connect to the isolated native workspace'));
    socket.onopen = () => {
      const entries = JSON.stringify(instruction.entries);
      const expression = `(() => {
        const entries = ${entries};
        if (${JSON.stringify(instruction.mode)} === 'seed') {
          for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }
        return Object.fromEntries(Object.keys(entries).map(key => [key, localStorage.getItem(key)]));
      })()`;
      socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
    };
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(String(data));
      if (message.id !== 1) return;
      clearTimeout(timeout);
      if (message.error || message.result?.exceptionDetails) return fail(new Error('The synthetic browser storage operation failed'));
      resolve(message.result.result.value);
    };
  });
  assert.deepEqual(result, instruction.entries, 'LaTeX source or recovery draft changed across the update');
  console.log(`Native LaTeX project and nonempty recovery draft ${instruction.mode === 'seed' ? 'seeded' : 'preserved'} in the isolated browser profile.`);
} finally { socket.close(); }
'@
[IO.File]::WriteAllText($BrowserScript, $BrowserSource, $Utf8)
$ReviewBefore = Join-Path $WorkspaceRoot 'review-before.json'
$ReviewAfter = Join-Path $WorkspaceRoot 'review-after.json'
$ReviewScript = Join-Path $WorkspaceRoot 'verify-review.mjs'
$ReviewSource = @'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const [beforeFile, afterFile] = process.argv.slice(2);
const before = JSON.parse(readFileSync(beforeFile, 'utf8'));
const after = JSON.parse(readFileSync(afterFile, 'utf8'));
const persistentCard = ({ retrievability, retrievability_computed_at, ...card }) => card;
assert.equal(before.history.length, 1, 'The test must contain a real submitted review');
assert.deepEqual(persistentCard(after.card), persistentCard(before.card), 'Persistent FSRS card state changed during installation');
assert.deepEqual(after.history, before.history, 'Review event history changed during installation');
console.log('The actual FSRS card state and submitted review event survived the native update.');
'@
[IO.File]::WriteAllText($ReviewScript, $ReviewSource, $Utf8)

function Set-ApiSession([object]$Record) {
  if ($Record.origin -ne 'http://127.0.0.1:38741' -or $Record.token -notmatch '^[a-f0-9]{64}$') {
    throw 'Invalid application startup record.'
  }
  if (-not $Record.hasMain) { throw 'The native window did not render the PRISM workspace.' }
  $script:Session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $cookie = New-Object System.Net.Cookie('prism_desktop', $Record.token, '/', '127.0.0.1')
  $script:Session.Cookies.Add($cookie)
  $script:Origin = $Record.origin
}
function Visit-Companion {
  $response = Invoke-WebRequest -Uri "$script:Origin/focus-pet" -WebSession $script:Session
  if ($response.StatusCode -ne 200) { throw 'The companion page did not load.' }
}
function Wait-Ready([string]$Version, [int]$PreviousPid = 0) {
  for ($i = 0; $i -lt 240; $i++) {
    Start-Sleep -Milliseconds 500
    $failure = Join-Path $PrismProfile 'startup-error.txt'
    if (Test-Path -LiteralPath $failure) { throw (Get-Content -Raw -LiteralPath $failure) }
    if (Test-Path -LiteralPath $State) {
      try { $stateRecord = Get-Content -Raw -LiteralPath $State | ConvertFrom-Json } catch { continue }
      if ($stateRecord.status -in @('error', 'rolled-back')) { throw "Update failed: $($stateRecord.message)" }
    }
    if (-not (Test-Path -LiteralPath $Ready)) { continue }
    try { $record = Get-Content -Raw -LiteralPath $Ready | ConvertFrom-Json } catch { continue }
    if ($Version -and $record.version -ne $Version) { continue }
    if ($PreviousPid -and $record.pid -eq $PreviousPid) { continue }
    Set-ApiSession $record
    $script:PrismProcess = Get-Process -Id $record.pid -ErrorAction Stop
    # Retain the native process handle so ExitCode remains available after the app exits.
    $null = $script:PrismProcess.Handle
    return $record
  }
  throw 'The expected native app did not become ready in 120 seconds.'
}
function Wait-UpdateState([string]$Status) {
  for ($i = 0; $i -lt 360; $i++) {
    Start-Sleep -Milliseconds 500
    if (-not (Test-Path -LiteralPath $State)) { continue }
    try { $record = Get-Content -Raw -LiteralPath $State | ConvertFrom-Json } catch { continue }
    if ($record.status -eq $Status) { return $record }
    if ($record.status -in @('error', 'rolled-back') -and $Status -ne 'error') {
      throw "Update failed: $($record.message)"
    }
  }
  throw "Updater did not reach '$Status' in 180 seconds."
}
function Trigger-Update {
  if (Test-Path -LiteralPath $State) { Remove-Item -LiteralPath $State }
  New-Item -ItemType File -Path (Join-Path $PrismProfile 'update') -Force | Out-Null
}
function Read-Api([string]$Path) {
  return Invoke-RestMethod -Uri "$script:Origin/api/v1$Path" -WebSession $script:Session
}
function Write-Api([string]$Method, [string]$Path, [object]$Data, [string]$Version) {
  $headers = @{ Origin=$script:Origin; 'Idempotency-Key'=[guid]::NewGuid().ToString() }
  if ($Version) { $headers['If-Match'] = '"' + $Version + '"' }
  return Invoke-RestMethod -Method $Method -Uri "$script:Origin/api/v1$Path" -WebSession $script:Session -ContentType 'application/json' -Headers $headers -Body ($Data | ConvertTo-Json -Depth 10)
}
function Stop-Prism {
  New-Item -ItemType File -Path (Join-Path $PrismProfile 'stop') -Force | Out-Null
  if (-not $script:PrismProcess.WaitForExit(20000)) { throw 'PRISM did not close gracefully.' }
  if ($script:PrismProcess.ExitCode -ne 0) { throw "PRISM closed with exit code '$($script:PrismProcess.ExitCode)'." }
}
function Invoke-BrowserStorage([string]$Mode, [hashtable]$Entries) {
  $instruction = @{ mode=$Mode; entries=$Entries } | ConvertTo-Json -Depth 20 -Compress
  [IO.File]::WriteAllText($BrowserInput, $instruction, $Utf8)
  & $ServerNode $BrowserScript ([string]$CdpPort) $script:Origin $BrowserInput
  if ($LASTEXITCODE -ne 0) { throw 'The isolated browser storage check failed.' }
}
try {
  [IO.File]::WriteAllText($ActiveManifest, $SignedManifest, $Utf8)
  $arguments = @($ServerScript, $ActiveManifest, $UpdateArchive, $CorruptionMarker, $ServerReady) | ForEach-Object { '"' + $_ + '"' }
  $ServerProcess = Start-Process -FilePath $ServerNode -ArgumentList $arguments -PassThru -WindowStyle Hidden -RedirectStandardError (Join-Path $WorkspaceRoot 'server-error.log')
  for ($i = 0; $i -lt 30 -and -not (Test-Path -LiteralPath $ServerReady); $i++) {
    if ($ServerProcess.HasExited) { throw 'The loopback update server exited.' }
    Start-Sleep -Milliseconds 500
  }
  if (-not (Test-Path -LiteralPath $ServerReady)) { throw 'The loopback update server did not start.' }
  $env:PRISM_WINDOWS_SMOKE_DIR = $PrismProfile
  $env:PRISM_WINDOWS_UPDATE_TEST_FEED = 'http://127.0.0.1:38744/windows-update.json'
  $PrismProcess = Start-Process -FilePath $Exe -ArgumentList @('--remote-debugging-address=127.0.0.1', "--remote-debugging-port=$CdpPort") -PassThru
  $initial = Wait-Ready ''
  if ($initial.version -eq $TargetVersion) { throw 'The target archive must have a newer version than the base.' }
  if ((Read-Api '/knowledge-items?limit=1').items.Count -ne 0) { throw 'The base included personal notes.' }
  $noteId = [guid]::NewGuid().ToString()
  $note = Write-Api 'Post' '/knowledge-items' @{ id=$noteId; title='Windows update persistence'; type='theorem'; content='Synthetic update test note.' } ''
  $otherId = [guid]::NewGuid().ToString()
  $null = Write-Api 'Post' '/knowledge-items' @{ id=$otherId; title='Linked Windows test note'; type='definition'; content='Synthetic linked note.' } ''
  $null = Write-Api 'Post' '/knowledge-relations' @{ id=[guid]::NewGuid().ToString(); source_item_id=$noteId; target_item_id=$otherId; relation_type='depends_on' } ''
  $referenceId = [guid]::NewGuid().ToString()
  $attachmentId = [guid]::NewGuid().ToString()
  $annotationId = [guid]::NewGuid().ToString()
  $pdf = [Text.Encoding]::UTF8.GetBytes("%PDF-1.7`nSynthetic in-app update fixture.`n")
  $pdfHash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($pdf)).ToLowerInvariant()
  $null = Write-Api 'Post' '/research/references' @{ id=$referenceId; title='Synthetic update reference' } ''
  $null = Write-Api 'Post' "/research/references/$referenceId/attachments" @{
    id=$attachmentId; format='pdf'; file_name='Synthetic fixture.pdf'; size_bytes=$pdf.Length; sha256=$pdfHash
  } ''
  $null = Write-Api 'Put' "/research/attachments/$attachmentId/chunk" @{ offset=0; data=[Convert]::ToBase64String($pdf) } ''
  $null = Write-Api 'Post' "/research/attachments/$attachmentId/complete" @{} ''
  $null = Write-Api 'Post' "/research/reference-pdfs/$attachmentId/annotations" @{
    id=$annotationId; kind='highlight'; color='yellow'; page=1; text='Synthetic update excerpt'
    comment="Synthetic backlink [[/knowledge/${otherId}|Linked Windows test note]]"
    rects=@(@{ x=0.1; y=0.2; width=0.3; height=0.04 }); tags=@('upgrade fixture')
  } ''
  $prefs = Read-Api '/me/preferences'
  $savedPrefs = Write-Api 'Patch' '/me/preferences' @{ daily_review_limit=37 } $prefs.version
  $cardId = [guid]::NewGuid().ToString()
  $null = Write-Api 'Post' "/knowledge-items/$noteId/cards" @{
    id=$cardId; card_type='statement'; prompt='Recall the synthetic update statement.'; answer='Synthetic answer: $x^2+1$.'
  } ''
  $card = Read-Api "/review/cards/$cardId"
  $deviceId = [guid]::NewGuid().ToString()
  $null = Write-Api 'Post' '/devices' @{ id=$deviceId; name='Synthetic Windows update device'; platform='web' } ''
  $reviewKey = [guid]::NewGuid().ToString()
  $reviewHeaders = @{ Origin=$script:Origin; 'Idempotency-Key'=$reviewKey }
  $reviewBody = @{
    card_id=$cardId; device_id=$deviceId; rating='good'; reviewed_at=[DateTime]::UtcNow.ToString('o')
    duration_ms=1000; base_version=$card.version; idempotency_key=$reviewKey
  } | ConvertTo-Json -Depth 10
  $null = Invoke-RestMethod -Method Post -Uri "$script:Origin/api/v1/review/events" -WebSession $script:Session -ContentType 'application/json' -Headers $reviewHeaders -Body $reviewBody
  $savedCard = Read-Api "/review/cards/$cardId"
  $savedHistory = Read-Api "/review/history?card_id=$cardId"
  if (@($savedHistory.items).Count -ne 1) { throw 'The synthetic review was not committed.' }
  [IO.File]::WriteAllText($ReviewBefore, (@{ card=$savedCard; history=@($savedHistory.items) } | ConvertTo-Json -Depth 30), $Utf8)
  New-Item -ItemType File -Path (Join-Path $PrismProfile 'appearance-dark') | Out-Null
  $appearanceReady = $false
  for ($i=0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    try { $current = Get-Content -Raw -LiteralPath $Ready | ConvertFrom-Json } catch { continue }
    if ($current.theme -eq 'dark') { $appearanceReady = $true; break }
  }
  if (-not $appearanceReady) { throw 'The appearance test setup failed.' }

  # Seed the established local-preview canvas path with synthetic linked content.
  $userId = (Read-Api '/me').id
  $latexKey = "prism.latex-workbench.v1.$userId"
  $latexDraftKey = "$latexKey.draft.$([guid]::NewGuid().ToString())"
  $latexProjectId = [guid]::NewGuid().ToString()
  $latexCreated = [DateTime]::UtcNow.ToString('o')
  $latexSource = '\documentclass{article}' + "`n" + '\begin{document}' + "`n" + '\section{Synthetic saved chapter}' + "`n" + 'Saved formula $x^2+1$.' + "`n" + '\end{document}'
  $latexBibliography = '@article{fixture, title={Synthetic reference}, author={PRISM}, year={2026}}'
  $latexSourceLink = @{
    id="knowledge:$noteId"; kind='knowledge'; entityId=$noteId; title='Windows update persistence'; href="/knowledge/$noteId"
    content='Synthetic update test note.'; insertedTex='Synthetic source snapshot.'; updatedAt=$latexCreated
  }
  $latexProject = @{
    id=$latexProjectId; title='Synthetic saved LaTeX project'; engine='pdflatex'; livePreview=$false
    source=$latexSource; bibliography=$latexBibliography; sources=@($latexSourceLink)
    createdAt=$latexCreated; updatedAt=$latexCreated; archivedAt=$null
  }
  $latexBook = @{ version=1; revision=4; projects=@($latexProject) }
  $latexSaved = $latexBook | ConvertTo-Json -Depth 20 -Compress
  # The draft differs from the saved project, so an empty book or a discarded recovery cannot pass.
  $latexDraftProject = @{} + $latexProject
  $latexDraftProject.source = $latexSource.Replace('Saved formula $x^2+1$.', 'Unsaved draft formula $\frac{x^2+1}{y}$.')
  $latexDraftBook = @{ version=1; revision=4; projects=@($latexDraftProject) }
  $latexDraft = @{ version=1; expected=$latexSaved; book=$latexDraftBook; updatedAt=$latexCreated } | ConvertTo-Json -Depth 25 -Compress
  $latexEntries = @{ $latexKey=$latexSaved; $latexDraftKey=$latexDraft }
  Invoke-BrowserStorage 'seed' $latexEntries
  $canvasId = [guid]::NewGuid().ToString()
  $canvasDirectory = Join-Path $PrismProfile "workspace/workspace-folders/$userId"
  New-Item -ItemType Directory -Path $canvasDirectory -Force | Out-Null
  $canvas = @{
    id=$canvasId; title='Synthetic update canvas'; version=3; updatedAt=[DateTime]::UtcNow.ToString('o')
    nodes=@(@{ id=[guid]::NewGuid().ToString(); kind='note'; title='Original local board note'
      text='Synthetic canvas source.'; x=80; y=80; color='violet'; links=@(@{ href="/knowledge/$noteId"; label='Original source' }) })
    edges=@()
  }
  [IO.File]::WriteAllText((Join-Path $canvasDirectory 'canvases.json'), (ConvertTo-Json -InputObject @($canvas) -Depth 10), $Utf8)

  # Alter a signature while retaining a valid envelope. The installed program must stay intact.
  $badEnvelope = $SignedManifest | ConvertFrom-Json
  $signature = [Convert]::FromBase64String($badEnvelope.signature)
  $signature[0] = $signature[0] -bxor 1
  $badEnvelope.signature = [Convert]::ToBase64String($signature)
  [IO.File]::WriteAllText($ActiveManifest, ($badEnvelope | ConvertTo-Json -Compress), $Utf8)
  Trigger-Update
  $rejected = Wait-UpdateState 'error'
  if ($PrismProcess.HasExited) { throw 'A bad manifest stopped the installed app.' }
  if ((Get-Content -Raw -LiteralPath (Join-Path $AppDirectory 'resources/app/package.json') | ConvertFrom-Json).version -ne $initial.version) {
    throw 'A bad manifest replaced the installed app.'
  }
  Write-Output 'Invalid manifest signature was rejected before installation.'

  [IO.File]::WriteAllText($ActiveManifest, $SignedManifest, $Utf8)
  # The older standalone runtime creates this disposable prerender cache while the companion opens.
  # Keep a copy beside the test program to exercise the documented one-time recovery.
  Visit-Companion
  if (Test-Path -LiteralPath $RouteCache) {
    Trigger-Update
    $blocked = Wait-UpdateState 'error'
    if ($blocked.message -notmatch 'extra files') { throw "Unexpected legacy cache failure: $($blocked.message)" }
    Move-Item -LiteralPath $RouteCache -Destination (Join-Path $WorkspaceRoot 'legacy-route-cache')
    Write-Output 'Confirmed the old version refuses its generated companion cache and can retry after moving it.'
  }

  # Serve corrupted bytes with the signed length to exercise download digest/signature validation.
  New-Item -ItemType File -Path $CorruptionMarker | Out-Null
  Trigger-Update
  $rejectedDownload = Wait-UpdateState 'error'
  if ($PrismProcess.HasExited) { throw 'A corrupt download stopped the installed app.' }
  if ((Get-Content -Raw -LiteralPath (Join-Path $AppDirectory 'resources/app/package.json') | ConvertFrom-Json).version -ne $initial.version) {
    throw 'A corrupt download replaced the installed app.'
  }
  if ($rejectedDownload.message -notmatch 'checksum or signature') { throw "Unexpected download failure: $($rejectedDownload.message)" }
  Remove-Item -LiteralPath $CorruptionMarker
  Write-Output 'Corrupt download was rejected before installation.'

  $oldPid = $PrismProcess.Id
  Trigger-Update
  $installed = Wait-UpdateState 'installed'
  $updated = Wait-Ready $TargetVersion $oldPid
  Visit-Companion
  $latex = Read-Api '/local-latex/status'
  if ($latex.available -ne $false -or @($latex.engines).Count -ne 0 -or
      $latex.message -notmatch 'macOS with TeX Live or MacTeX') {
    throw 'Windows must explain the local LaTeX compiler limitation without sending document content.'
  }
  if (Test-Path -LiteralPath $RouteCache) { throw 'The updated companion wrote a cache into the installation.' }
  $restoredPdf = Join-Path $WorkspaceRoot 'restored-fixture.pdf'
  Invoke-WebRequest -Uri "$script:Origin/api/v1/research/attachments/$attachmentId/download" -WebSession $script:Session -OutFile $restoredPdf
  if ((Get-FileHash -LiteralPath $restoredPdf -Algorithm SHA256).Hash.ToLowerInvariant() -ne $pdfHash) {
    throw 'The original PDF bytes changed during installation.'
  }
  $canvases = @((Read-Api '/study-canvases').items)
  $restoredCanvas = $canvases | Where-Object { $_.id -eq $canvasId }
  if (-not $restoredCanvas -or $restoredCanvas.version -ne 3 -or
      $restoredCanvas.nodes[0].text -ne 'Synthetic canvas source.' -or
      $restoredCanvas.nodes[0].links[0].href -ne "/knowledge/$noteId") {
    throw 'The local study canvas or its original source link changed during installation.'
  }
  $restored = Read-Api "/knowledge-items/$noteId"
  $marks = Read-Api "/research/reference-pdfs/$attachmentId/annotations"
  if (-not ($marks.items | Where-Object { $_.id -eq $annotationId -and $_.text -eq 'Synthetic update excerpt' -and $_.tags -contains 'upgrade fixture' })) {
    throw 'The PDF annotation was missing after installation.'
  }
  $target = [Uri]::EscapeDataString("/knowledge/$otherId")
  $backlinks = Read-Api "/workspace-backlinks?href=$target"
  if (-not ($backlinks.items | Where-Object { $_.href.EndsWith("annotation=$annotationId") })) {
    throw 'The PDF annotation backlink was missing after installation.'
  }
  $restoredPrefs = Read-Api '/me/preferences'
  $appearance = $updated.appearance | ConvertFrom-Json
  if ($restored.content -ne $note.content) { throw 'The note changed during installation.' }
  if ($restoredPrefs.daily_review_limit -ne 37) { throw 'The review setting changed during installation.' }
  $restoredCard = Read-Api "/review/cards/$cardId"
  $restoredHistory = Read-Api "/review/history?card_id=$cardId"
  [IO.File]::WriteAllText($ReviewAfter, (@{ card=$restoredCard; history=@($restoredHistory.items) } | ConvertTo-Json -Depth 30), $Utf8)
  & $ServerNode $ReviewScript $ReviewBefore $ReviewAfter
  if ($LASTEXITCODE -ne 0) { throw 'The actual FSRS card or review history changed during installation.' }
  $edges = (Read-Api '/graph').edges
  if (-not ($edges | Where-Object { $_.source -eq "knowledge:$noteId" -and $_.target -eq "knowledge:$otherId" })) {
    throw 'The knowledge link was missing after installation.'
  }
  if ($updated.theme -ne 'dark' -or $appearance.textSize -ne 18) { throw 'Appearance changed during installation.' }
  if ((Get-Content -Raw -LiteralPath (Join-Path $AppDirectory 'resources/app/package.json') | ConvertFrom-Json).version -ne $TargetVersion) {
    throw 'The original program folder did not receive the update.'
  }
  # The real updater relaunch has already been verified above. It intentionally drops CLI
  # debug arguments, so reopen only this disposable profile to inspect the same browser storage.
  $updatedPid = $PrismProcess.Id
  Stop-Prism
  $PrismProcess = Start-Process -FilePath $Exe -ArgumentList @('--remote-debugging-address=127.0.0.1', "--remote-debugging-port=$CdpPort") -PassThru
  $reopened = Wait-Ready $TargetVersion $updatedPid
  if ($reopened.origin -ne $initial.origin) { throw 'The browser storage origin changed during the test.' }
  Invoke-BrowserStorage 'verify' $latexEntries
  Trigger-Update
  $currentState = Wait-UpdateState 'current'
  Stop-Prism
  Write-Output "Windows in-app update $($initial.version) -> $TargetVersion passed. Invalid signatures and corrupted downloads were rejected. The native app relaunched with its synthetic note, knowledge link, PDF attachment, annotation, backlink, local study canvas and source links, actual FSRS card and review event, review setting, Dark appearance, and font size preserved. A second isolated restart confirmed the nonempty LaTeX project, bibliography, source link, and distinct recovery draft were preserved. The next check reported current."
} finally {
  $env:PRISM_WINDOWS_SMOKE_DIR = $PreviousSmokeDir
  $env:PRISM_WINDOWS_UPDATE_TEST_FEED = $PreviousFeed
  if ($PrismProcess -and -not $PrismProcess.HasExited) {
    & taskkill /PID $PrismProcess.Id /T /F | Out-Null
  }
  if ($ServerProcess -and -not $ServerProcess.HasExited) { Stop-Process -Id $ServerProcess.Id -Force }
}
