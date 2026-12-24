/* retu-dots-loader.js — Hard-freezes video playback until startup swaps finish */
(function () {
  const overlay = document.createElement('div');
  overlay.id = 'retu-dots-overlay';
  overlay.innerHTML = `
    <div class="retu-dots-row">
      <span class="retu-dot red"></span>
      <span class="retu-dot yellow"></span>
      <span class="retu-dot green"></span>
    </div>
  `;
  document.documentElement.appendChild(overlay);

  let isReady = false;
  let settleTimer = null;

  // Hard-block HTMLMediaElement.prototype.play() while loading overlay is active
  const nativePlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (!isReady) {
      this.pause();
      return Promise.resolve();
    }
    return nativePlay.apply(this, arguments);
  };

  // Hard fallback: never lock longer than 3.5 seconds
  const maxFallback = setTimeout(unlockAndPlay, 3500);

  function unlockAndPlay() {
    if (isReady) return;
    isReady = true;
    clearTimeout(maxFallback);

    // Restore native .play() and start the final landed video cleanly from 0:00
    HTMLMediaElement.prototype.play = nativePlay;
    overlay.classList.add('hidden');

    const videos = document.querySelectorAll('video');
    if (videos[0]) {
      videos[0].currentTime = 0;
      nativePlay.call(videos[0]).catch(() => {});
    }
    setTimeout(() => overlay.remove(), 350);
  }

  // Wait 600ms after the last startup swap before lifting the frosted overlay & playing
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