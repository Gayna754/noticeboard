import './style.css';

const sampleIssue = {
  key: 'SUP-1842',
  summary: 'Checkout spins after applying a discount code',
  status: 'Waiting for engineering',
  project: 'SUPPORT'
};
const sampleRelated = [
  { key: 'BUG-391', summary: 'Checkout does not finish when promo is applied', status: 'In Progress' },
  { key: 'SUP-1827', summary: 'Customer sees a loading spinner after coupon entry', status: 'Open' },
  { key: 'KB-204', summary: 'Troubleshooting failed discount codes', status: 'Published' }
];

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function similarity(a, b) {
  const words = (value) => new Set(value.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((word) => word.length > 2));
  const left = words(a); const right = words(b);
  const overlap = [...left].filter((word) => right.has(word)).length;
  return Math.round((overlap / Math.max(1, new Set([...left, ...right]).size)) * 100);
}

let issue = sampleIssue;
let related = sampleRelated;
let aiEnabled = false;
let saved = new Set();

async function loadIssue() {
  try {
    // Load the Forge bridge only inside Atlassian; standalone demo pages do not have that host bridge.
    const { invoke } = await import('@forge/bridge');
    const context = await invoke('getIssueContext');
    if (context?.issue) {
      issue = context.issue;
      related = context.related || [];
      document.querySelector('#mode-pill').textContent = 'LIVE JIRA';
      document.querySelector('#mode-pill').classList.add('live');
    }
  } catch { /* Outside Forge, keep the sample demonstration available. */ }
  render();
}

function render() {
  const matches = related.map((item) => ({ ...item, score: similarity(issue.summary, item.summary) }))
    .sort((a, b) => b.score - a.score).slice(0, 4);
  document.querySelector('#app').innerHTML = `
    <main class="shell">
      <header class="topbar"><a class="brand" href="#"><span class="brand-mark">↗</span> fixloop</a><span id="mode-pill" class="mode-pill">SAMPLE MODE</span><span class="avatar">G</span></header>
      <section class="hero"><div><p class="eyebrow">SUPPORT → ENGINEERING → CUSTOMER</p><h1>Close the loop.<br><span>Keep people in it.</span></h1><p class="lede">Find related reports, give engineering the context they need, and keep support ready with a clear update.</p><div class="hero-actions"><button id="find-matches" class="button primary">✦ &nbsp; Find related work</button><button id="ai-toggle" class="button secondary">${aiEnabled ? 'AI assist: on' : 'AI assist: off'}</button></div></div><div class="loop-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="node node-support">SUPPORT</div><div class="node node-eng">ENGINEERING</div><div class="node node-customer">CUSTOMER</div><div class="loop-center">↗</div><span class="spark s1">✳</span><span class="spark s2">✦</span></div></section>
      <section class="content-grid"><article class="panel issue-panel"><div class="panel-head"><div><p class="eyebrow">CURRENT REPORT</p><h2>${escapeHtml(issue.key)} <span class="status">${escapeHtml(issue.status)}</span></h2></div><span class="dots">•••</span></div><p class="issue-title">${escapeHtml(issue.summary)}</p><div class="issue-meta"><span>◉ ${escapeHtml(issue.project)}</span><span>◷ Updated just now</span><span>◌ Customer report</span></div><div class="divider"></div><div class="panel-head compact"><div><p class="eyebrow">POSSIBLE CONNECTIONS</p><h3>Related issues & knowledge</h3></div><span class="count">${matches.length} found</span></div><div class="match-list">${matches.map((item, i) => `<div class="match-row"><div class="match-icon ${item.key.startsWith('KB') ? 'kb' : ''}">${item.key.startsWith('KB') ? '▤' : '⌁'}</div><div class="match-copy"><div class="match-title"><strong>${escapeHtml(item.key)}</strong><span>${escapeHtml(item.status)}</span></div><p>${escapeHtml(item.summary)}</p><small>${i === 0 ? 'Strong wording overlap' : 'Similar terms in report'} · ${item.score}% match</small></div><button class="link-button ${saved.has(item.key) ? 'linked' : ''}" data-link="${escapeHtml(item.key)}">${saved.has(item.key) ? '✓ Linked' : '+ Link'}</button></div>`).join('')}</div><div class="note"><span>✦</span><p><strong>AI suggestions are a starting point.</strong> Review the ticket details before linking or sharing.</p></div></article>
      <aside class="side-column"><article class="panel impact-card"><p class="eyebrow">WHY THIS MATTERS</p><div class="impact-number">${saved.size || 3}<span> reports</span></div><p class="muted">may describe one underlying issue. Connecting them helps teams avoid duplicate investigation.</p><div class="mini-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><small>RELATED REPORTS THIS WEEK</small></article><article class="panel next-card"><p class="eyebrow">NEXT STEP</p><h3>Give engineering a useful handoff</h3><p class="muted">Create a draft with affected reports, key details, and a reproduction checklist for a teammate to review.</p><button id="draft-button" class="button dark">Prepare handoff draft <span>→</span></button><div id="draft-result" class="draft-result" hidden></div></article><p class="privacy">🔒 Ticket content stays in your workspace. AI assist is optional.</p></aside></section>
      <footer>FIXLOOP <span>•</span> Less duplicate digging. More complete fixes.</footer>
    </main>`;
  document.querySelector('#find-matches').addEventListener('click', () => { render(); const button = document.querySelector('#find-matches'); button.innerHTML = '✓ &nbsp; Matches refreshed'; setTimeout(() => { if (button.isConnected) button.innerHTML = '✦ &nbsp; Find related work'; }, 1500); });
  document.querySelector('#ai-toggle').addEventListener('click', async () => {
    aiEnabled = !aiEnabled;
    const button = document.querySelector('#ai-toggle'); button.textContent = aiEnabled ? 'AI assist: checking…' : 'AI assist: off';
    if (aiEnabled) {
      try {
        const response = await fetch('/api/triage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ issue, candidates: related }) });
        const data = await response.json();
        if (data.summary) document.querySelector('.note p').innerHTML = `<strong>AI summary:</strong> ${escapeHtml(data.summary)} <span class="demo-label">${escapeHtml(data.mode || 'demo')}</span>`;
      } catch { /* Local matching remains available when the API is not deployed. */ }
      button.textContent = 'AI assist: on';
    }
  });
  document.querySelectorAll('[data-link]').forEach((button) => button.addEventListener('click', async () => {
    const key = button.dataset.link;
    if (saved.has(key)) saved.delete(key);
    else {
      saved.add(key);
      try {
        await fetch('/api/triage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'link', issue, relatedKey: key }) });
      } catch { /* The link remains in the local demo session. */ }
    }
    render();
  }));
  document.querySelector('#draft-button').addEventListener('click', () => {
    const box = document.querySelector('#draft-result');
    box.hidden = false;
    box.innerHTML = `<strong>Engineering handoff draft</strong><p><b>Summary:</b> ${escapeHtml(issue.summary)}</p><p><b>Related:</b> ${[...saved].map(escapeHtml).join(', ') || 'Select one or more related reports above.'}</p><p><b>Repro checklist:</b> Confirm steps, expected result, actual result, and affected version.</p><small>Review and create this issue in Jira when ready.</small>`;
  });
}

render();
loadIssue();
