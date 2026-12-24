/* retu-scroll-lock.js — Prevents fast flicks from skipping videos & aligns with 28px slide spacing */
(function () {
  let touchStartY = 0;
  let isLocked = false;
  const SLIDE_GAP = 28;       // Must match --retu-slide-gap in retu-modern-frame.css
  const SWIPE_THRESHOLD = 45;
  const COOLDOWN_MS = 450;

  function getFeed() {
    return document.querySelector('#video-feed, .feed-container, main, section') || document.scrollingElement;
  }

  function stepOneVideo(direction) {
    if (isLocked) return;
    const feed = getFeed();
    if (!feed) return;

    const stepHeight = (feed.clientHeight || window.innerHeight) + SLIDE_GAP;
    const currentIndex = Math.round(feed.scrollTop / stepHeight);
    const nextIndex = Math.max(0, currentIndex + direction);

    isLocked = true;
    feed.scrollTo({
      top: nextIndex * stepHeight,
      behavior: 'smooth'
    });

    setTimeout(() => {
      isLocked = false;
    }, COOLDOWN_MS);
  }

  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (isLocked && e.cancelable) e.preventDefault();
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