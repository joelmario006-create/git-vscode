/* retu-scroll-lock.js — Prevents fast flicks or wheel bursts from skipping multiple videos */
(function () {
  let touchStartY = 0;
  let isLocked = false;
  const SWIPE_THRESHOLD = 45; // Minimum pixels to count as an intentional swipe
  const COOLDOWN_MS = 450;    // Blocks double-jumps while snapping to the next video

  function getFeed() {
    return document.querySelector('#video-feed, .feed-container') || document.scrollingElement;
  }

  function stepOneVideo(direction) {
    if (isLocked) return;
    const feed = getFeed();
    if (!feed) return;

    const slideHeight = feed.clientHeight || window.innerHeight;
    const currentIndex = Math.round(feed.scrollTop / slideHeight);
    const nextIndex = Math.max(0, currentIndex + direction);

    isLocked = true;
    feed.scrollTo({
      top: nextIndex * slideHeight,
      behavior: 'smooth'
    });

    setTimeout(() => {
      isLocked = false;
    }, COOLDOWN_MS);
  }

  // 1. Touch swipe guard (mobile fast flick protection)
  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      // Prevent native momentum from flinging past multiple videos during a fast drag
      if (isLocked && e.cancelable) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  window.addEventListener(
    'touchend',
    (e) => {
      if (!e.changedTouches.length) return;
      const deltaY = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(deltaY) >= SWIPE_THRESHOLD) {
        stepOneVideo(deltaY > 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  // 2. Desktop trackpad / mouse-wheel guard
  window.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) < 15) return;
      if (e.cancelable) e.preventDefault();
      stepOneVideo(e.deltaY > 0 ? 1 : -1);
    },
    { passive: false }
  );
})();