/* retu-dots-loader.js — Shows & locks the exact video it froze on until dots fade & play */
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
  let frozenVideoUrl = null;
  let lastPaintedUrl = null;
  let isReady = false;
  let settleTimer = null;

  // Hard-block video playback during boot
  const nativePlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (!isReady) {
      this.pause();
      return Promise.resolve();
    }
    return nativePlay.apply(this, arguments);
  };

  // Paint the exact video frame onto the frozen canvas and remember its URL
  function syncFrozenFrame() {
    if (isReady) return;
    const v = document.querySelector('video');
    const currentUrl = v ? (v.currentSrc || v.src) : '';

    if (v && currentUrl && v.readyState >= 2 && v.videoWidth > 0) {
      if (!frozenVideoUrl) {
        frozenVideoUrl = currentUrl; // Lock onto the exact video it froze on
      }
      if (lastPaintedUrl !== frozenVideoUrl && currentUrl === frozenVideoUrl) {
        try {
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
          canvas.style.display = 'block';
          lastPaintedUrl = frozenVideoUrl;
        } catch (e) {
          // If CORS blocks canvas pixel read, keep clean dark backdrop behind dots
        }
      }
    }

    if (!isReady) {
      requestAnimationFrame(syncFrozenFrame);
    }
  }
  requestAnimationFrame(syncFrozenFrame);

  const maxFallback = setTimeout(unlockAndPlay, 3500);

  function unlockAndPlay() {
    if (isReady) return;
    isReady = true;
    clearTimeout(maxFallback);

    HTMLMediaElement.prototype.play = nativePlay;
    document.documentElement.classList.remove('retu-boot-freezing');
    overlay.classList.add('hidden');

    const v = document.querySelector('video');
    if (v) {
      // Guarantee the video that plays is the exact same video shown frozen behind the dots
      if (frozenVideoUrl && (v.currentSrc || v.src) !== frozenVideoUrl) {
        v.src = frozenVideoUrl;
      }
      v.currentTime = 0;
      nativePlay.call(v).catch(() => {});
    }
    setTimeout(() => overlay.remove(), 300);
  }

  // Wait 600ms after the last startup swap before lifting the frozen frame & playing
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