# PRISM

English | [简体中文](./README.zh-CN.md)

PRISM is a local workspace for mathematics and academic research. Write Markdown and LaTeX notes, review them with spaced repetition, and read or annotate PDFs from arXiv and your own Library. Connect notes, source excerpts, proof attempts, and results to research questions, then bring next actions into Dashboard.

Version 0.3.10 is available for Apple silicon Macs, Intel Macs and Windows x64, with in-app update support on all three platforms.

[Download for Apple silicon](https://github.com/Sam-superlab/prism/releases/download/v0.3.10/PRISM-macOS-arm64.zip) · [Download for Intel Mac](https://github.com/Sam-superlab/prism/releases/download/v0.3.10/PRISM-macOS-x64.zip) · [Download for Windows](https://github.com/Sam-superlab/prism/releases/download/v0.3.10/PRISM-Windows-x64.zip) · [Release notes](https://github.com/Sam-superlab/prism/releases/tag/v0.3.10) · [Website](https://sam-superlab.github.io/prism/)

## Install

### macOS

Requires macOS 13.5 or later. Check **Apple menu → About This Mac** for your chip or processor.

1. Download and unzip `PRISM-macOS-arm64.zip` for Apple silicon or `PRISM-macOS-x64.zip` for Intel.
2. Move `PRISM.app` to **Applications**, then open it.
3. If macOS blocks the first launch and you trust the download, open **System Settings → Privacy & Security** and choose **Open Anyway** if offered. [Apple's first-launch instructions](https://support.apple.com/en-us/102445)

This free preview uses an ad-hoc signature and is not notarized by Apple. macOS decides whether first-launch approval is available.

### Windows

Requires Windows 10 or 11 (64-bit x64).

1. Download `PRISM-Windows-x64.zip`.
2. Extract the entire ZIP into a folder you can keep, then open `PRISM.exe`.
3. The preview is unsigned. If Windows shows a SmartScreen prompt, only continue if you trust this GitHub release. Your organization may restrict unsigned apps.

Windows 0.2.6 adds in-app updates. If you have 0.2.5, close PRISM and download/extract the current version once. Keep the AppData directory to retain your notes and settings.

Starting with 0.2.16, PRISM checks for updates once an hour while running on Mac and Windows. If a check was due while the app was closed, it checks when reopened. Installation requires confirmation.

From 0.2.6 onward, choose **File → Check for Updates…**, download the available update, then select **Install and Restart**. PRISM verifies signed update information and the download before replacing the application. Save open edits before installing. Keep PRISM in its own writable folder with the extracted program files together.

The updater replaces the program folder and retains the AppData workspace and browser profile. If the updated application fails to start, it attempts to restore the prior program.

#### Updating from an older Windows build with the desktop companion

If **Check for Updates…** reports extra files after the desktop companion has run, hide Pip from its right-click menu if it is visible. With PRISM open, move `resources/desktop/web/apps/web/.next/server/route-cache` from the extracted PRISM program folder to a temporary location outside it, if present. Then choose **File → Check for Updates…** again. This folder holds generated previews. The new version keeps them in memory.

You can also extract the current ZIP into a fresh folder and open `PRISM.exe`. It uses the existing `%APPDATA%\PRISM Desktop` workspace and appearance settings. Keep that AppData folder.

## Getting started

Pip helps you choose subjects and arXiv research areas by name, then opens your first round of papers. The guide is available in English, Simplified Chinese, and Japanese. Knowledge, Practice, and Research each have a short walkthrough the first time you open them. You can skip a guide and resume it from the section or **Settings → Getting Started**.

The Dashboard checklist walks through creating a note, making a review card, and completing the first review. The example stays temporary until you select **Keep this example**.

## Editors, study workspaces and appearance

Open **Editors** in the sidebar, then choose **LaTeX editor** or **Markdown editor**. Visual and Code views edit the same TeX source. Visual mode displays supported headings, emphasis, equations and formulas, and a formula opens for editing when clicked. Ordinary text can include special characters such as `%`, `$`, `&` and `_` safely; formula editing and Code view retain raw TeX. Custom commands retain their source representation. Use the compiled PDF for exact typesetting.

Use **Ω** for searchable formula templates, symbols, and a matrix builder. Visual formulas open directly in the text with a live preview. The keyboard icon in each editor lists its shortcuts, including formatting, find/replace, and math insertion. On Mac, math uses **Control+M** or **Control+Shift+M**; standalone documents save with **Command+S**. Windows uses the corresponding Control shortcuts.

Closing an edited LaTeX document offers **Save and close**, **Don’t Save**, **Close, keep recovery copy**, and **Keep editing**. Don’t Save removes only this window’s unsaved draft and retains previously saved documents and other recovery copies.

On macOS, local compilation requires a TeX Live or MacTeX installation with pdfLaTeX or XeLaTeX. Windows supports local editing and TeX/BibTeX export. Its compiler status explains the current availability.

Open **Study Workspace** from the sidebar or the compact button in the PDF toolbar. Move and connect notes or excerpts beside the PDF. Adding a selected passage retains its original page and annotation link.

In **Settings → Appearance**, choose the default Prism palette or the new Linen, Grove, Slate and Dusk palettes. Each follows Light, Dark or Automatic appearance. The existing accent, font, reduced-motion and contrast controls apply alongside the palette.

Open **Settings → Getting Started → Browse all guides** for 13 guides in English, Chinese or Japanese, including Visual LaTeX, Markdown and appearance.

LaTeX projects and study boards are stored locally and are preserved when updating. Export LaTeX source separately. The legacy data export covers Knowledge and literature, so save a board's notes to Knowledge when you need that format.

## Study and planning

- Write Markdown and LaTeX notes and organize them by subject and chapter.
- Add review cards for definitions, statements, hypotheses, or proofs.
- Open **Dashboard → Exam review plan** to schedule multiple FSRS review rounds before an exam, with daily budgets, fixed dates and completed work preserved. Real ratings refresh the plan; future rounds are estimates, not review records.
- Open **Weekly research review** on Dashboard or Research for local Friday recaps, source links and suggested next steps that you confirm before creating tasks.
- From a Knowledge note, create linked practice, add a manual card or review its due cards. PDF source pages and annotations stay linked.
- In Markdown editors, `$` pairs automatically with the cursor inside; selected text can be wrapped.
- For Proof Recall, select **Proof** when editing a card and add ordered hints. Mark difficult steps during review to retain them in your review history.
- Dashboard shows your daily plan, time capacity, and seven days of review activity.
- Use the plus button in the tab strip to open a page, or Command-click on Mac and Control-click on Windows. Switch between horizontal and vertical tabs in the toolbar. PRISM remembers your tabs and their order on this computer.
- Open **Workspace Graph** in the sidebar to explore links between notes, projects, research objects, and papers. Knowledge and Research also show local graphs.
- In Discover, organize Saved, Interested, and Liked papers into optional folders stored on your device. In Research, search for materials by title or narrow the results to those folders.
- Add References to a project and insert citations from the editor. To move an existing Zotero library, choose **Library → Import bibliography** and select a Zotero RDF export.

## Library

Open **Library** from the sidebar to organize collections, browse references, and view details and attachments side by side. Click **Title**, **Authors**, or **Year** to sort. Drag the dividers to resize the panes, or use the toolbar button to hide details. PRISM remembers these choices on this computer.

## PDF Reader and backlinks

Open **PDF Reader** from the sidebar to resume a saved arXiv paper. Discover → Saved also opens papers in the reader. Papers are cached on demand, and **Settings → Saved paper PDFs** lets you adjust or clear the cache or manage offline copies.

Select a saved highlight or page note and choose **Create Knowledge note**. The new note links to the exact paper version, page, and annotation. Saved arXiv annotations are stored on the device that created them. Another device can still open the linked paper version and page.

Type `[[` or click the link icon in a Markdown editor to choose a Knowledge note, Research record, PDF page, or annotation. Open **Backlinks** on a target to see where it is referenced.

## Updates and local data

On Mac, choose **PRISM → Check for Updates…**. Sparkle verifies signatures on the feed and download. Updating replaces the app bundle.

Workspaces are stored separately from the program. Notes, review history, and preferences remain on the same computer when you replace the app. Appearance settings stay in the app's local browser profile.

- Mac workspace — `~/Library/Application Support/PRISM Desktop`.
- Windows workspace — the PRISM Desktop folder in your Windows application-data directory.

This public repository contains the download website, update feed, and release-verification tooling. Download packages start with a fresh workspace. Personal notes, databases, exports, and API keys are excluded.

Cloud sync, hosted accounts, production payments and cloud AI are outside this desktop release.
