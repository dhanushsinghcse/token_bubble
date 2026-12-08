const $ = (id) => document.getElementById(id);
let session = Number(localStorage.getItem('session') || 0);
let timer;

async function update() {
  const { tokens, chars, words } = await window.api.count($('text').value);
  $('tokens').textContent = tokens.toLocaleString();
  $('meta').textContent = `${chars.toLocaleString()} characters · ${words.toLocaleString()} words`;
  renderSession(tokens);
}

function renderSession(currentTokens = 0) {
  const budget = Number($('budget').value) || 1;
  const total = session + currentTokens;
  $('session').textContent = session.toLocaleString();
  const pct = Math.min(100, (total / budget) * 100);
  const fill = $('fill');
  fill.style.width = pct + '%';
  fill.style.background = pct < 60 ? '#5aa469' : pct < 85 ? '#e0a53a' : '#d9534f';
  $('pct').textContent = `${pct.toFixed(0)}% of budget (with current text)`;
}

$('text').addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(update, 80);
});

$('add').addEventListener('click', async () => {
  const { tokens } = await window.api.count($('text').value);
  session += tokens;
  localStorage.setItem('session', session);
  $('text').value = '';
  update();
});

$('reset').addEventListener('click', () => {
  session = 0;
  localStorage.setItem('session', 0);
  update();
});

$('budget').value = localStorage.getItem('budget') || 20000;
$('budget').addEventListener('input', () => {
  localStorage.setItem('budget', $('budget').value);
  update();
});

$('reload').addEventListener('click', async () => {
  $('text').value = await window.api.readClipboard();
  update();
});
$('close').addEventListener('click', () => window.api.hidePanel());
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.api.hidePanel(); });

// Called every time the panel opens: fill with whatever is on the clipboard
window.api.onPanelOpen((clipText) => {
  $('text').value = clipText || '';
  update();
  $('text').focus();
});

update();
