/* retu-dots-loader.js — Shows glowing dots directly on paused video until startup swaps finish */
(function () {
  // 1. Mount the transparent 3-dot overlay immediately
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

  // 2. Keep any <video> paused & muted during the 4-video startup shuffle so it never plays early
  const freezeInterval = setInterval(() => {
    if (isReady) return;
    document.querySelectorAll('video').forEach((v) => {
      if (!v.paused) v.pause();
    });
  }, 40);

  // Hard fallback: never stay locked longer than 3.5 seconds
  const maxFallback = setTimeout(unlockAndPlay, 3500);

  function unlockAndPlay() {
    if (isReady) return;
    isReady = true;
    clearInterval(freezeInterval);
    clearTimeout(maxFallback);

    // Fade out the 3 dots and start playing the final landed video
    overlay.classList.add('hidden');
    const activeVideo = document.querySelector('video');
    if (activeVideo) {
      activeVideo.currentTime = 0;
      activeVideo.play().catch(() => {});
    }
    setTimeout(() => overlay.remove(), 350);
  }

  // 3. Detect when your JS finishes swapping videos (waits 550ms after the last src/DOM swap)
  const observer = new MutationObserver(() => {
    if (isReady) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      observer.disconnect();
      unlockAndPlay();
    }, 550);
  });

  window.addEventListener('DOMContentLoaded', () => {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src']
    });
    settleTimer = setTimeout(unlockAndPlay, 1400);
  });
})();