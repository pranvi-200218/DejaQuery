import { renderMarkdown } from '../core/queryUtils.js';

const HOST_ID_CARD = 'dejaquery-recall-host';
const HOST_ID_TOAST = 'dejaquery-nudge-host';

const SHADOW_STYLES = `
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #22302A;
  }
  .dq-card {
    background: #F4F6F0;
    border: 1px solid #C8D3C5;
    border-left: 4px solid #3B5249;
    border-radius: 10px;
    padding: 14px 16px;
    margin: 12px 0 18px 0;
    box-shadow: 0 2px 8px rgba(34, 48, 42, 0.08);
    max-width: 720px;
    box-sizing: border-box;
  }
  .dq-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
  }
  .dq-badge {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #3B5249;
    background: #E2E9DF;
    padding: 2px 8px;
    border-radius: 4px;
  }
  .dq-title {
    font-size: 15px;
    font-weight: 700;
    color: #1E2C26;
    margin: 4px 0 8px 0;
  }
  .dq-body {
    font-size: 13.5px;
    line-height: 1.55;
    color: #2A3B34;
  }
  .dq-body p {
    margin: 0 0 6px 0;
  }
  .dq-body pre {
    background: #22302A;
    color: #F4F6F0;
    padding: 10px 12px;
    border-radius: 6px;
    overflow-x: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12.5px;
    margin: 8px 0;
  }
  .dq-body code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    background: #E5ECE2;
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 12.5px;
  }
  .dq-body pre code {
    background: transparent;
    padding: 0;
  }
  .dq-body ul {
    margin: 4px 0 8px 18px;
    padding: 0;
  }
  .dq-btn {
    background: #3B5249;
    color: #F4F6F0;
    border: none;
    border-radius: 6px;
    padding: 6px 12px;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease;
  }
  .dq-btn:hover {
    background: #2D4039;
  }
  .dq-btn-secondary {
    background: #E2E9DF;
    color: #2A3B34;
  }
  .dq-btn-secondary:hover {
    background: #D2DDD0;
  }
  .dq-toast {
    position: fixed;
    right: 20px;
    bottom: 20px;
    width: 360px;
    max-width: calc(100vw - 40px);
    background: #F4F6F0;
    border: 1px solid #B7C6B3;
    border-top: 4px solid #3B5249;
    border-radius: 12px;
    padding: 14px 16px;
    box-shadow: 0 10px 28px rgba(30, 44, 38, 0.18);
    z-index: 2147483647;
    box-sizing: border-box;
  }
  .dq-toast-heading {
    font-size: 13.5px;
    font-weight: 700;
    color: #1E2C26;
    margin: 0 0 10px 0;
  }
  .dq-input, .dq-textarea {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #C2CFC0;
    border-radius: 6px;
    background: #FFFFFF;
    color: #1E2C26;
    font-family: inherit;
    font-size: 13px;
    padding: 7px 9px;
    margin-bottom: 8px;
  }
  .dq-textarea {
    min-height: 86px;
    resize: vertical;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12.5px;
  }
  .dq-input:focus, .dq-textarea:focus {
    outline: 2px solid #52796F;
    border-color: #52796F;
  }
  .dq-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: flex-end;
  }
  .dq-hint {
    font-size: 11px;
    color: #566860;
    margin-bottom: 8px;
  }
`;

function getResultsContainer() {
  const selectors = [
    '#search', // Google
    '#b_results', // Bing
    '[data-testid="mainline"]', // DuckDuckGo modern
    '#links', // DuckDuckGo classic
    '#mainbar', // Stack Overflow
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) return el;
  }
  return document.body;
}

function removeExisting(id) {
  const existing = document.getElementById(id);
  if (existing) existing.remove();
}

function injectRecallCard(sheet) {
  removeExisting(HOST_ID_CARD);

  const host = document.createElement('div');
  host.id = HOST_ID_CARD;
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = SHADOW_STYLES;

  const card = document.createElement('div');
  card.className = 'dq-card';
  card.innerHTML = `
    <div class="dq-card-header">
      <span class="dq-badge">Your Cheat-Sheet</span>
      <button class="dq-btn dq-btn-secondary" type="button" id="dq-copy-btn">Copy</button>
    </div>
    <div class="dq-title" id="dq-card-title"></div>
    <div class="dq-body" id="dq-card-body"></div>
  `;

  shadow.appendChild(style);
  shadow.appendChild(card);

  shadow.getElementById('dq-card-title').textContent = sheet.title;
  shadow.getElementById('dq-card-body').innerHTML = renderMarkdown(sheet.bodyMd);

  const copyBtn = shadow.getElementById('dq-copy-btn');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(sheet.bodyMd);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1500);
    } catch {
      copyBtn.textContent = 'Copy failed';
    }
  });

  const container = getResultsContainer();
  if (container && container.parentNode && container !== document.body) {
    container.parentNode.insertBefore(host, container);
  } else {
    document.body.prepend(host);
  }
}

function injectNudgeToast(cluster) {
  removeExisting(HOST_ID_TOAST);

  const host = document.createElement('div');
  host.id = HOST_ID_TOAST;
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = SHADOW_STYLES;

  const toast = document.createElement('div');
  toast.className = 'dq-toast';
  toast.innerHTML = `
    <p class="dq-toast-heading" id="dq-nudge-heading"></p>
    <input class="dq-input" id="dq-title-input" type="text" placeholder="Cheat-sheet title" />
    <textarea class="dq-textarea" id="dq-body-input" placeholder="Write your own quick answer in Markdown..."></textarea>
    <div class="dq-hint" id="dq-hint">Press Enter to save (Shift+Enter for new line)</div>
    <div class="dq-actions">
      <button class="dq-btn dq-btn-secondary" type="button" id="dq-ignore-btn">Never for this topic</button>
      <button class="dq-btn dq-btn-secondary" type="button" id="dq-snooze-btn">Snooze 7 days</button>
      <button class="dq-btn" type="button" id="dq-save-btn">Save</button>
    </div>
  `;

  shadow.appendChild(style);
  shadow.appendChild(toast);

  const heading = shadow.getElementById('dq-nudge-heading');
  heading.textContent = `You've searched this ${cluster.count} times. Make a cheat-sheet?`;

  const titleInput = shadow.getElementById('dq-title-input');
  titleInput.value = cluster.canonical || '';

  const bodyInput = shadow.getElementById('dq-body-input');
  const hintEl = shadow.getElementById('dq-hint');
  const saveBtn = shadow.getElementById('dq-save-btn');
  const snoozeBtn = shadow.getElementById('dq-snooze-btn');
  const ignoreBtn = shadow.getElementById('dq-ignore-btn');

  async function saveSheet() {
    const title = titleInput.value.trim() || cluster.canonical;
    const bodyMd = bodyInput.value.trim();
    if (!bodyMd) {
      bodyInput.focus();
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'SAVE_SHEET',
        payload: {
          clusterClientId: cluster.clientId,
          title,
          bodyMd,
        },
      });
      if (!res || res.error) {
        throw new Error(res?.error || 'Could not save cheat-sheet.');
      }
      host.remove();
      if (res.sheet) {
        injectRecallCard(res.sheet);
      }
    } catch (err) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save';
      hintEl.textContent = err?.message || 'Save failed. Please try again.';
      hintEl.style.color = '#8B2E24';
    }
  }

  saveBtn.addEventListener('click', saveSheet);

  bodyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      saveSheet();
    }
  });

  snoozeBtn.addEventListener('click', async () => {
    try {
      await chrome.runtime.sendMessage({
        type: 'SNOOZE_CLUSTER',
        payload: { clusterClientId: cluster.clientId, days: 7 },
      });
    } catch {
      // Ignore if extension context invalidated
    }
    host.remove();
  });

  ignoreBtn.addEventListener('click', async () => {
    try {
      await chrome.runtime.sendMessage({
        type: 'IGNORE_CLUSTER',
        payload: { clusterClientId: cluster.clientId },
      });
    } catch {
      // Ignore if extension context invalidated
    }
    host.remove();
  });

  document.body.appendChild(host);
}

let lastProcessedUrl = '';
let urlObserverTimer = null;
let urlObserver = null;

async function runForCurrentUrl() {
  const currentUrl = window.location.href;
  if (currentUrl === lastProcessedUrl) return;
  lastProcessedUrl = currentUrl;

  removeExisting(HOST_ID_CARD);
  removeExisting(HOST_ID_TOAST);

  try {
    const res = await chrome.runtime.sendMessage({
      type: 'PROCESS_SEARCH',
      payload: { url: currentUrl },
    });

    if (!res || res.skipped || !res.matched) return;

    if (res.sheet) {
      injectRecallCard(res.sheet);
    } else if (res.shouldNudge && res.cluster) {
      injectNudgeToast(res.cluster);
    }
  } catch (err) {
    if (err?.message?.includes('Extension context invalidated') && urlObserver) {
      urlObserver.disconnect();
    }
  }
}

runForCurrentUrl();
window.addEventListener('popstate', runForCurrentUrl);

// Detect SPA search updates (e.g. Google/DuckDuckGo pushState/replaceState)
urlObserver = new MutationObserver(() => {
  if (window.location.href !== lastProcessedUrl) {
    clearTimeout(urlObserverTimer);
    urlObserverTimer = setTimeout(runForCurrentUrl, 150);
  }
});
if (document.body) {
  urlObserver.observe(document.body, { childList: true, subtree: true });
}
