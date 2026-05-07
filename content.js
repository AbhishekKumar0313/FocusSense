/*
  Smart Lecture Pause v1.1 - content.js
  Fully bundled - no CDN required.
*/
(function () {
  'use strict';

  let enabled       = false;
  let modelsLoaded  = false;
  let stream        = null;
  let camEl         = null;
  let detectLoop    = null;
  let awayTimer     = null;
  let currentlyAway = false;
  let pauseDelay    = 2000;
  let pauseCount    = 0;
  let watchSec      = 0;
  let awaySec       = 0;
  let statsTimer    = null;
  let overlayEl     = null;

  // ── YouTube helpers ──────────────────────────────────────────
  function getYTPlayer() {
    return document.querySelector('video.html5-main-video') || document.querySelector('video');
  }
  function pauseVideo() { const p = getYTPlayer(); if (p && !p.paused) { p.pause(); return true; } return false; }
  function playVideo()  { const p = getYTPlayer(); if (p && p.paused)  { p.play();  return true; } return false; }

  // ── Overlay UI ───────────────────────────────────────────────
  function createOverlay() {
    if (document.getElementById('slp-overlay')) {
      overlayEl = document.getElementById('slp-overlay');
      camEl = document.getElementById('slp-cam');
      return;
    }
    overlayEl = document.createElement('div');
    overlayEl.id = 'slp-overlay';
    overlayEl.innerHTML = `
      <style>
        #slp-overlay { position:fixed; bottom:80px; right:20px; z-index:2147483647; font-family:'Google Sans',Arial,sans-serif; user-select:none; }
        #slp-panel { background:rgba(12,12,12,0.95); border:1px solid rgba(255,255,255,0.15); border-radius:14px; padding:14px 16px 14px; width:238px; color:#fff; box-shadow:0 8px 40px rgba(0,0,0,0.7); position:relative; }
        #slp-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
        #slp-ttl { font-size:13px; font-weight:600; display:flex; align-items:center; gap:6px; }
        #slp-badge { font-size:9px; background:#1DB954; color:#000; font-weight:700; padding:2px 6px; border-radius:20px; letter-spacing:.04em; }
        #slp-dot { width:9px; height:9px; border-radius:50%; background:#444; transition:background .3s; flex-shrink:0; }
        #slp-dot.watching { background:#1DB954; box-shadow:0 0 0 3px rgba(29,185,84,.3); animation:slp-pulse 2s infinite; }
        #slp-dot.away { background:#FF4444; box-shadow:0 0 0 3px rgba(255,68,68,.3); }
        #slp-dot.loading { background:#FFA500; }
        @keyframes slp-pulse { 0%,100%{box-shadow:0 0 0 3px rgba(29,185,84,.3)} 50%{box-shadow:0 0 0 5px rgba(29,185,84,.1)} }
        #slp-cwrap { position:relative; border-radius:9px; overflow:hidden; background:#0a0a0a; margin-bottom:10px; aspect-ratio:4/3; border:1px solid rgba(255,255,255,.07); }
        #slp-cam { width:100%; display:block; transform:scaleX(-1); }
        #slp-fb { position:absolute; border:2px solid #1DB954; border-radius:5px; pointer-events:none; display:none; box-shadow:0 0 8px rgba(29,185,84,.4); }
        #slp-st { font-size:11.5px; color:rgba(255,255,255,.55); margin-bottom:10px; min-height:16px; display:flex; align-items:center; gap:6px; }
        #slp-st-icon { font-size:14px; }
        #slp-sg { display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-bottom:12px; }
        .slp-s { background:rgba(255,255,255,.06); border-radius:9px; padding:8px 10px; border:1px solid rgba(255,255,255,.05); }
        .slp-sv { font-size:15px; font-weight:600; color:#fff; }
        .slp-sl { font-size:10px; color:rgba(255,255,255,.38); margin-top:2px; }
        #slp-dr { display:flex; align-items:center; gap:8px; padding-top:4px; border-top:1px solid rgba(255,255,255,.07); padding-top:10px; }
        #slp-dr label { font-size:11px; color:rgba(255,255,255,.4); flex-shrink:0; }
        #slp-ds { flex:1; accent-color:#1DB954; cursor:pointer; }
        #slp-dv { font-size:11px; color:rgba(255,255,255,.6); min-width:24px; text-align:right; }
        #slp-x { position:absolute; top:9px; right:11px; background:rgba(255,255,255,.08); border:none; color:rgba(255,255,255,.5); font-size:14px; cursor:pointer; padding:2px 6px; border-radius:6px; line-height:1.3; }
        #slp-x:hover { background:rgba(255,255,255,.15); color:#fff; }
        #slp-cam-placeholder { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; color:rgba(255,255,255,.3); font-size:11px; }
        #slp-cam-placeholder span { font-size:28px; }
      </style>
      <div id="slp-panel">
        <button id="slp-x" title="Close">&times;</button>
        <div id="slp-hdr">
          <div id="slp-ttl">&#127891; Smart Pause <span id="slp-badge">LIVE</span></div>
          <div id="slp-dot"></div>
        </div>
        <div id="slp-cwrap">
          <div id="slp-cam-placeholder"><span>&#128247;</span>Starting camera…</div>
          <video id="slp-cam" autoplay muted playsinline style="display:none;"></video>
          <div id="slp-fb"></div>
        </div>
        <div id="slp-st"><span id="slp-st-icon">&#9898;</span><span id="slp-st-txt">Initializing…</span></div>
        <div id="slp-sg">
          <div class="slp-s"><div class="slp-sv" id="slp-wt">0s</div><div class="slp-sl">Watch time</div></div>
          <div class="slp-s"><div class="slp-sv" id="slp-at">0s</div><div class="slp-sl">Note time</div></div>
          <div class="slp-s"><div class="slp-sv" id="slp-pc">0</div><div class="slp-sl">Pauses</div></div>
          <div class="slp-s"><div class="slp-sv" id="slp-fp">-</div><div class="slp-sl">Focus %</div></div>
        </div>
        <div id="slp-dr">
          <label>Pause delay</label>
          <input type="range" id="slp-ds" min="1" max="5" step="1" value="2" />
          <span id="slp-dv">2s</span>
        </div>
      </div>
    `;
    document.body.appendChild(overlayEl);
    camEl = overlayEl.querySelector('#slp-cam');

    overlayEl.querySelector('#slp-x').addEventListener('click', () => {
      disable(); overlayEl.remove(); overlayEl = null;
      chrome.storage.local.set({ slpEnabled: false });
    });
    overlayEl.querySelector('#slp-ds').addEventListener('input', function () {
      pauseDelay = parseInt(this.value) * 1000;
      overlayEl.querySelector('#slp-dv').textContent = this.value + 's';
      chrome.storage.local.set({ slpDelay: parseInt(this.value) });
    });
  }

  function setStatus(icon, txt, dotCls) {
    if (!overlayEl) return;
    overlayEl.querySelector('#slp-st-icon').textContent = icon;
    overlayEl.querySelector('#slp-st-txt').textContent  = txt;
    const d = overlayEl.querySelector('#slp-dot'); d.className = dotCls || '';
  }

  function updateStats() {
    if (!overlayEl || !enabled) return;
    if (!currentlyAway) watchSec++; else awaySec++;
    const fmt = s => s < 60 ? s + 's' : Math.floor(s/60) + 'm ' + (s%60) + 's';
    overlayEl.querySelector('#slp-wt').textContent = fmt(watchSec);
    overlayEl.querySelector('#slp-at').textContent = fmt(awaySec);
    overlayEl.querySelector('#slp-pc').textContent = pauseCount;
    const t = watchSec + awaySec;
    overlayEl.querySelector('#slp-fp').textContent = t > 0 ? Math.round(watchSec/t*100) + '%' : '-';
  }

  // ── Face detection ───────────────────────────────────────────
  async function loadModels() {
    if (modelsLoaded) return true;
    setStatus('⏳', 'Loading face detection model…', 'loading');
    try {
      // Load model from bundled extension files
      const modelUrl = chrome.runtime.getURL('models');
      await faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl);
      modelsLoaded = true;
      console.log('[SmartPause] Models loaded from extension bundle ✓');
      return true;
    } catch (e) {
      setStatus('❌', 'Model load failed: ' + e.message, '');
      console.error('[SmartPause] Model load error:', e);
      return false;
    }
  }

  function startDetection() {
    if (detectLoop) return;
    const opts = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 });
    detectLoop = setInterval(async () => {
      if (!camEl || camEl.readyState < 2 || !overlayEl) return;
      try {
        const det = await faceapi.detectSingleFace(camEl, opts);
        const fb  = overlayEl.querySelector('#slp-fb');
        if (det) {
          const { box } = det;
          const sx = camEl.offsetWidth  / camEl.videoWidth;
          const sy = camEl.offsetHeight / camEl.videoHeight;
          // Mirror X because video is CSS-flipped
          const mx = camEl.offsetWidth  - (box.x + box.width) * sx;
          fb.style.cssText = `display:block;left:${mx}px;top:${box.y*sy}px;width:${box.width*sx}px;height:${box.height*sy}px;`;
          onFacePresent();
        } else {
          fb.style.display = 'none';
          onFaceAbsent();
        }
      } catch (err) {
        console.warn('[SmartPause] Detection error:', err);
      }
    }, 400);
  }

  function onFacePresent() {
    setStatus('👀', 'Watching — video playing', 'watching');
    if (awayTimer) { clearTimeout(awayTimer); awayTimer = null; }
    if (currentlyAway) { currentlyAway = false; playVideo(); }
  }

  function onFaceAbsent() {
    setStatus('✍️', 'Looking away — waiting…', 'away');
    if (!awayTimer && !currentlyAway) {
      awayTimer = setTimeout(() => {
        currentlyAway = true; awayTimer = null;
        if (pauseVideo()) {
          pauseCount++;
          setStatus('⏸️', 'Paused — look back to resume', 'away');
        }
      }, pauseDelay);
    }
  }

  // ── Enable / Disable ─────────────────────────────────────────
  async function enable() {
    if (enabled) return;
    enabled = true;
    createOverlay();
    setStatus('📷', 'Requesting camera…', 'loading');

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' }
      });
      // Hide placeholder, show video
      const ph = overlayEl.querySelector('#slp-cam-placeholder');
      if (ph) ph.style.display = 'none';
      camEl.style.display = 'block';
      camEl.srcObject = stream;
      await new Promise(res => camEl.onloadedmetadata = res);
    } catch (e) {
      setStatus('❌', 'Camera denied. Allow camera in Chrome.', '');
      enabled = false; return;
    }

    const ok = await loadModels();
    if (!ok) { enabled = false; return; }

    startDetection();
    statsTimer = setInterval(updateStats, 1000);
    setStatus('👀', 'Watching — video playing', 'watching');
  }

  function disable() {
    enabled = false;
    if (detectLoop) { clearInterval(detectLoop); detectLoop = null; }
    if (awayTimer)  { clearTimeout(awayTimer);   awayTimer  = null; }
    if (statsTimer) { clearInterval(statsTimer);  statsTimer = null; }
    if (stream)     { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (currentlyAway) { playVideo(); currentlyAway = false; }
    pauseCount = 0; watchSec = 0; awaySec = 0;
  }

  // ── Messages from popup ──────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'enable')    { enable(); sendResponse({ ok: true }); }
    if (msg.action === 'disable')   { disable(); if (overlayEl) { overlayEl.remove(); overlayEl = null; } sendResponse({ ok: true }); }
    if (msg.action === 'getStatus') sendResponse({ enabled, pauseCount, watchSec, awaySec });
    return true;
  });

  // ── Auto-restore on page load ────────────────────────────────
  chrome.storage.local.get(['slpEnabled', 'slpDelay'], (data) => {
    if (data.slpDelay) {
      pauseDelay = data.slpDelay * 1000;
    }
    if (data.slpEnabled) {
      setTimeout(enable, 1000); // slight delay to let page settle
    }
  });

})();
