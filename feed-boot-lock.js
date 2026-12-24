/* feed-boot-lock.js — Stops JS from auto-scrolling/consuming 4 videos on open */
(function () {
  let userTouched = false;
  const bootStart = Date.now();
  const BOOT_LOCK_MS = 2500; // Lock feed to index 0 for first 2.5s unless user touches screen

  // Detect genuine user touch, wheel, or key scroll
  ['touchstart', 'wheel', 'pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        userTouched = true;
      },
      { passive: true, once: true }
    );
  });

  // Keep feed pinned at scrollTop = 0 during initial boot unless user physically scrolls
  const pinToFirstVideo = () => {
    if (userTouched || Date.now() - bootStart > BOOT_LOCK_MS) return;

    const feed = document.querySelector('#video-feed, .feed-container, main');
    if (feed && feed.scrollTop > 0) {
      feed.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    requestAnimationFrame(pinToFirstVideo);
  };

  requestAnimationFrame(pinToFirstVideo);
})();