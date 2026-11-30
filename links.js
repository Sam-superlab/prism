function repositoryUrl() {
  const configured = document.querySelector('meta[name="prism-repository"]').content.trim();
  if (/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/.test(configured)) {
    return configured.replace(/\/$/, '');
  }

  const owner = location.hostname.match(/^([\w-]+)\.github\.io$/)?.[1];
  const project = location.pathname.split('/')[1];
  if (!owner || (project && !/^[\w.-]+$/.test(project))) return;
  return `https://github.com/${owner}/${project || location.hostname}`;
}

const repository = repositoryUrl();
if (repository) {
  const releases = `${repository}/releases`;
  const tag = document.querySelector('meta[name="prism-release-tag"]').content.trim();
  const version = /^[a-z0-9][\w.-]*$/i.test(tag) ? tag : null;
  const download = version ? `${releases}/download/${version}` : `${releases}/latest/download`;
  const macTag = document.querySelector('meta[name="prism-macos-release-tag"]')?.content.trim();
  const macDownload = /^v\d+\.\d+\.\d+$/.test(macTag ?? '')
    ? `${releases}/download/${macTag}`
    : download;
  const destinations = {
    download: `${macDownload}/PRISM-macOS-arm64.zip`,
    macIntel: `${download}/PRISM-macOS-x64.zip`,
    windows: `${download}/PRISM-Windows-x64.zip`,
    install: `${repository}/blob/main/README.md#install`,
    releases: /^v\d+\.\d+\.\d+$/.test(macTag ?? '') ? `${releases}/tag/${macTag}` : version ? `${releases}/tag/${version}` : releases,
  };

  for (const link of document.querySelectorAll('[data-github-link]')) {
    const destination = destinations[link.dataset.githubLink];
    if (destination) {
      link.href = destination;
      link.hidden = false;
    }
  }
  const previewNotice = document.querySelector('[data-local-preview]');
  if (previewNotice) previewNotice.hidden = true;
}

// The landing-page examples stay in memory and never send workspace data.
const demoTabs = [...document.querySelectorAll('[data-demo]')];
function selectDemo(tab, moveFocus = false) {
  for (const candidate of demoTabs) {
    const active = candidate === tab;
    candidate.setAttribute('aria-selected', String(active));
    candidate.tabIndex = active ? 0 : -1;
    document.getElementById(candidate.getAttribute('aria-controls')).hidden = !active;
  }
  for (const item of document.querySelectorAll('[data-nav]')) {
    item.classList.toggle('active', item.dataset.nav === tab.dataset.demo);
  }
  if (moveFocus) tab.focus();
}
for (const [index, tab] of demoTabs.entries()) {
  tab.addEventListener('click', () => selectDemo(tab));
  tab.addEventListener('keydown', (event) => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % demoTabs.length;
    if (event.key === 'ArrowLeft') next = (index + demoTabs.length - 1) % demoTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = demoTabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    selectDemo(demoTabs[next], true);
  });
}
const revealButton = document.getElementById('reveal-answer');
const answer = document.getElementById('review-answer');
revealButton.addEventListener('click', () => {
  const expanded = revealButton.getAttribute('aria-expanded') === 'true';
  revealButton.setAttribute('aria-expanded', String(!expanded));
  answer.hidden = expanded;
  revealButton.textContent = expanded ? 'Reveal answer' : 'Hide answer';
});
const samplePapers = [
  {
    title: 'Spectral methods for graph partitioning',
    abstract: 'Explore how the eigenvalues of a graph Laplacian reveal structure, connectivity, and useful ways to divide a network.',
    reason: 'Connects your interest in eigenvectors with a concrete application.',
  },
  {
    title: 'Understanding diagonalization through examples',
    abstract: 'A guided look at eigenbases, repeated eigenvalues, and the examples that show when a matrix can be diagonalized.',
    reason: 'Builds on your sample notes about eigenvectors and change of basis.',
  },
  {
    title: 'Geometry behind the singular value decomposition',
    abstract: 'View linear transformations through rotations and scaling, connecting algebraic factorization with geometric intuition.',
    reason: 'Offers another perspective on the structure of linear maps.',
  },
];
let paperIndex = 0;
const paperCard = document.querySelector('.discover-paper');
const paperStatus = document.querySelector('.paper-demo-status');
for (const button of document.querySelectorAll('[data-paper-action]')) {
  button.addEventListener('click', () => {
    const previous = samplePapers[paperIndex];
    paperIndex = (paperIndex + 1) % samplePapers.length;
    const next = samplePapers[paperIndex];
    document.getElementById('paper-demo-title').textContent = next.title;
    document.getElementById('paper-demo-abstract').textContent = next.abstract;
    document.getElementById('paper-demo-reason').textContent = next.reason;
    const action = {interested: 'Marked interested', save: 'Saved', skip: 'Skipped'}[button.dataset.paperAction];
    paperStatus.textContent = `${action}: “${previous.title}”. Demo only; nothing is saved or sent.`;
    paperCard.classList.remove('paper-changing');
    // Restart the entrance only after a user action, with reduced motion handled in CSS.
    void paperCard.offsetWidth;
    paperCard.classList.add('paper-changing');
  });
}
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.08});
  for (const item of document.querySelectorAll('.reveal')) observer.observe(item);
  document.documentElement.classList.add('motion-ready');
}
