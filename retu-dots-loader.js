/* retu-dots-loader.js — Freezes crisp video frame behind 3 dots without altering Tier slots */
(function () {
  document.documentElement.classList.add('retu-boot-freezing');

  const overlay = document.createElement('div');
  overlay.id = 'retu-dots-overlay';
  overlay.innerHTML = `
    <canvas id="retu-frozen-frame"></canvas>
    <div class="retu-dots-row">
      <span class="retu-dot red"></span>
      <span class="retu-dot yellow"></span>
      <span class="retu-dot green"></span>
    </div>
  `;
  document.documentElement.appendChild(overlay);

  const canvas = overlay.querySelector('#retu-frozen-frame');
  let lastPaintedUrl = null;
  let isReady = false;
  let settleTimer = null;

  // Hard-block video playback while booting
  const nativePlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (!isReady) {
      this.pause();
      return Promise.resolve();
    }
    return nativePlay.apply(this, arguments);
  };

  // Always keep the frozen canvas synced with the latest Tier-sorted video frame
  function paintLatestFrame() {
    const v = document.querySelector('video');
    const currentUrl = v ? (v.currentSrc || v.src) : '';

    if (v && currentUrl && v.readyState >= 2 && v.videoWidth > 0 && lastPaintedUrl !== currentUrl) {
      try {
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
        canvas.style.display = 'block';
        lastPaintedUrl = currentUrl;
      } catch (e) {
        // Fallback if CORS blocks canvas read: clean dark backdrop stays behind dots
      }
    }
  }

  function frameLoop() {
    if (isReady) return;
    paintLatestFrame();
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  const maxFallback = setTimeout(unlockAndPlay, 3500);

  function unlockAndPlay() {
    if (isReady) return;
    isReady = true;
    clearTimeout(maxFallback);

    // Paint the final landed Tier video frame one last time so frame & playback match 100%
    paintLatestFrame();

    HTMLMediaElement.prototype.play = nativePlay;
    document.documentElement.classList.remove('retu-boot-freezing');
    overlay.classList.add('hidden');

    const v = document.querySelector('video');
    if (v) {
      // Never overwrites v.src — plays your exact final Tier-sorted video from 0:00
      v.currentTime = 0;
      nativePlay.call(v).catch(() => {});
    }
    setTimeout(() => overlay.remove(), 300);
  }

  // Wait 600ms after your Tier sorter finishes before lifting the frozen frame & playing
  const observer = new MutationObserver(() => {
    if (isReady) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      observer.disconnect();
      unlockAndPlay();
    }, 600);
  });

  window.addEventListener('DOMContentLoaded', () => {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src']
    });
    settleTimer = setTimeout(unlockAndPlay, 1500);
  });
})();