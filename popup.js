const main = document.getElementById('main-content');

function fmt(s) {
  if (!s) return '0s';
  return s < 60 ? s + 's' : Math.floor(s/60) + 'm ' + (s%60) + 's';
}

function renderYouTube(isEnabled, stats) {
  main.innerHTML = `
    <div class="toggle-card">
      <div class="toggle-row">
        <div>
          <div class="toggle-label">Auto-pause detection</div>
          <div class="toggle-sub">${isEnabled ? 'Running — overlay on page' : 'Click to enable'}</div>
        </div>
        <label class="switch">
          <input type="checkbox" id="toggle" ${isEnabled ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>
    </div>

    <div class="status-bar">
      <div class="status-dot ${isEnabled ? 'on' : ''}"></div>
      <span class="status-msg">${isEnabled ? 'Face detection active on this tab' : 'Disabled — toggle to start'}</span>
    </div>

    ${isEnabled ? `
    <div class="tiles">
      <div class="tile"><div class="tile-val">${fmt(stats.watchSec)}</div><div class="tile-lbl">Watch time</div></div>
      <div class="tile"><div class="tile-val">${fmt(stats.awaySec)}</div><div class="tile-lbl">Note time</div></div>
      <div class="tile"><div class="tile-val">${stats.pauseCount}</div><div class="tile-lbl">Pauses</div></div>
      <div class="tile"><div class="tile-val">${stats.watchSec + stats.awaySec > 0 ? Math.round(stats.watchSec/(stats.watchSec+stats.awaySec)*100)+'%' : '-'}</div><div class="tile-lbl">Focus</div></div>
    </div>` : ''}

    <div class="how">
      <h3>How it works</h3>
      <div class="how-step"><span class="how-num">1</span><span>Camera watches your face via AI</span></div>
      <div class="how-step"><span class="how-num">2</span><span>Look away to take notes &rarr; video pauses</span></div>
      <div class="how-step"><span class="how-num">3</span><span>Look back at screen &rarr; video resumes</span></div>
    </div>
  `;

  document.getElementById('toggle').addEventListener('change', async function () {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const action = this.checked ? 'enable' : 'disable';
    chrome.tabs.sendMessage(tabs[0].id, { action });
    chrome.storage.local.set({ slpEnabled: this.checked });
    setTimeout(() => location.reload(), 300);
  });
}

function renderNotYT() {
  main.innerHTML = `
    <div class="not-yt">
      <span>&#128254;</span>
      Open a YouTube video<br/>then click this extension.
    </div>
    <div class="how">
      <h3>How it works</h3>
      <div class="how-step"><span class="how-num">1</span><span>Go to any YouTube lecture</span></div>
      <div class="how-step"><span class="how-num">2</span><span>Click this extension icon</span></div>
      <div class="how-step"><span class="how-num">3</span><span>Toggle ON &mdash; allow camera</span></div>
      <div class="how-step"><span class="how-num">4</span><span>Take notes freely, video auto-pauses!</span></div>
    </div>
  `;
}

async function init() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab.url || !tab.url.includes('youtube.com')) {
    renderNotYT(); return;
  }
  chrome.tabs.sendMessage(tab.id, { action: 'getStatus' }, (resp) => {
    if (chrome.runtime.lastError || !resp) {
      chrome.storage.local.get(['slpEnabled'], (d) => renderYouTube(!!d.slpEnabled, {}));
      return;
    }
    renderYouTube(resp.enabled, { watchSec: resp.watchSec, awaySec: resp.awaySec, pauseCount: resp.pauseCount });
  });
}

init();
