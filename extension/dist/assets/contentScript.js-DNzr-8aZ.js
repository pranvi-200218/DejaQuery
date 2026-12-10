import{r as v}from"./queryUtils-uDm5cv6h.js";const u="dejaquery-recall-host",b="dejaquery-nudge-host",y=`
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
    border-radius: 999px;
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
`;function C(){const t=["#search","#b_results",'[data-testid="mainline"]',"#links","#mainbar"];for(const e of t){const n=document.querySelector(e);if(n)return n}return document.body}function c(t){const e=document.getElementById(t);e&&e.remove()}function h(t){c(u);const e=document.createElement("div");e.id=u;const n=e.attachShadow({mode:"open"}),i=document.createElement("style");i.textContent=y;const d=document.createElement("div");d.className="dq-card",d.innerHTML=`
    <div class="dq-card-header">
      <span class="dq-badge">Your Cheat-Sheet</span>
      <button class="dq-btn dq-btn-secondary" type="button" id="dq-copy-btn">Copy</button>
    </div>
    <div class="dq-title" id="dq-card-title"></div>
    <div class="dq-body" id="dq-card-body"></div>
  `,n.appendChild(i),n.appendChild(d),n.getElementById("dq-card-title").textContent=t.title,n.getElementById("dq-card-body").innerHTML=v(t.bodyMd);const a=n.getElementById("dq-copy-btn");a.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(t.bodyMd),a.textContent="Copied!",setTimeout(()=>{a.textContent="Copy"},1500)}catch{a.textContent="Copy failed"}});const o=C();o&&o.parentNode&&o!==document.body?o.parentNode.insertBefore(e,o):document.body.prepend(e)}function w(t){c(b);const e=document.createElement("div");e.id=b;const n=e.attachShadow({mode:"open"}),i=document.createElement("style");i.textContent=y;const d=document.createElement("div");d.className="dq-toast",d.innerHTML=`
    <p class="dq-toast-heading" id="dq-nudge-heading"></p>
    <input class="dq-input" id="dq-title-input" type="text" placeholder="Cheat-sheet title" />
    <textarea class="dq-textarea" id="dq-body-input" placeholder="Write your own quick answer in Markdown..."></textarea>
    <div class="dq-hint">Press Enter to save (Shift+Enter for new line)</div>
    <div class="dq-actions">
      <button class="dq-btn dq-btn-secondary" type="button" id="dq-ignore-btn">Never for this topic</button>
      <button class="dq-btn dq-btn-secondary" type="button" id="dq-snooze-btn">Snooze 7 days</button>
      <button class="dq-btn" type="button" id="dq-save-btn">Save</button>
    </div>
  `,n.appendChild(i),n.appendChild(d);const a=n.getElementById("dq-nudge-heading");a.textContent=`You've searched this ${t.count} times. Make a cheat-sheet?`;const o=n.getElementById("dq-title-input");o.value=t.canonical||"";const p=n.getElementById("dq-body-input"),l=n.getElementById("dq-save-btn"),q=n.getElementById("dq-snooze-btn"),E=n.getElementById("dq-ignore-btn");async function x(){const r=o.value.trim()||t.canonical,m=p.value.trim();if(!m){p.focus();return}l.disabled=!0,l.textContent="Saving...";const s=await chrome.runtime.sendMessage({type:"SAVE_SHEET",payload:{clusterClientId:t.clientId,title:r,bodyMd:m}});e.remove(),s!=null&&s.sheet&&h(s.sheet)}l.addEventListener("click",x),p.addEventListener("keydown",r=>{r.key==="Enter"&&!r.shiftKey&&(r.preventDefault(),x())}),q.addEventListener("click",async()=>{await chrome.runtime.sendMessage({type:"SNOOZE_CLUSTER",payload:{clusterClientId:t.clientId,days:7}}),e.remove()}),E.addEventListener("click",async()=>{await chrome.runtime.sendMessage({type:"IGNORE_CLUSTER",payload:{clusterClientId:t.clientId}}),e.remove()}),document.body.appendChild(e)}let g="";async function f(){const t=window.location.href;if(t!==g){g=t,c(u),c(b);try{const e=await chrome.runtime.sendMessage({type:"PROCESS_SEARCH",payload:{url:t}});if(!e||e.skipped||!e.matched)return;e.sheet?h(e.sheet):e.shouldNudge&&e.cluster&&w(e.cluster)}catch{}}}f();window.addEventListener("popstate",f);
