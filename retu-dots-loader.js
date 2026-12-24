/* retu-dots-loader.js — Freezes crisp 1st video frame behind glowing dots until final video lands */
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
  let frameCaptured = false;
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

  // Capture the crisp first frame of Video #1 as soon as its pixels load
  function tryCaptureFirstFrame() {
    if (frameCaptured || isReady) return;
    const v = document.querySelector('video');
    if (v && v.readyState >= 2 && v.videoWidth > 0) {
      try {
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
        canvas.style.display = 'block';
        frameCaptured = true;
      } catch (e) {
        // Fallback if CORS blocks canvas read: keep clean dark backdrop behind dots
      }
    }
    if (!frameCaptured && !isReady) {
      requestAnimationFrame(tryCaptureFirstFrame);
    }
  }
  requestAnimationFrame(tryCaptureFirstFrame);

  const maxFallback = setTimeout(unlockAndPlay, 3500);

  function unlockAndPlay() {
    if (isReady) return;
    isReady = true;
    clearTimeout(maxFallback);

    HTMLMediaElement.prototype.play = nativePlay;
    document.documentElement.classList.remove('retu-boot-freezing');
    overlay.classList.add('hidden');

    const videos = document.querySelectorAll('video');
    if (videos[0]) {
      videos[0].currentTime = 0;
      nativePlay.call(videos[0]).catch(() => {});
    }
    setTimeout(() => overlay.remove(), 300);
  }

  // Wait 600ms after the last background video swap before lifting the frozen frame & playing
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