/* retu-scroll-lock.js — Auto-detects your feed container & locks fast swipes to 1 video at a time */
(function () {
  let touchStartY = 0;
  let isLocked = false;
  const SWIPE_THRESHOLD = 45; // Minimum drag in px to count as an intentional swipe
  const COOLDOWN_MS = 450;    // Blocks double-jumps while snapping to the next video

  // Automatically finds the real scrollable container holding your <video> elements
  function findFeedScroller() {
    const firstVideo = document.querySelector('video');
    let el = firstVideo ? firstVideo.parentElement : null;
    while (el && el !== document.body) {
      const style = window.getComputedStyle(el);
      const canScroll = /(auto|scroll)/.test(style.overflowY);
      if (canScroll && el.scrollHeight > el.clientHeight + 20) {
        return el;
      }
      el = el.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  }

  // Measures the exact pixel step between Video #1 and Video #2 (including any card gaps)
  function getExactStepHeight(scroller) {
    const videos = Array.from(document.querySelectorAll('video'));
    if (videos.length >= 2) {
      const top1 = videos[0].getBoundingClientRect().top;
      const top2 = videos[1].getBoundingClientRect().top;
      const diff = Math.abs(top2 - top1);
      if (diff > 150) return diff;
    }
    return scroller.clientHeight || window.innerHeight;
  }

  function stepOneVideo(direction) {
    if (isLocked) return;
    const scroller = findFeedScroller();
    if (!scroller) return;

    const step = getExactStepHeight(scroller);
    const currentIndex = Math.round(scroller.scrollTop / step);
    const maxIndex = Math.max(0, document.querySelectorAll('video').length - 1);
    const nextIndex = Math.min(maxIndex, Math.max(0, currentIndex + direction));

    isLocked = true;
    scroller.scrollTo({
      top: nextIndex * step,
      behavior: 'smooth'
    });

    setTimeout(() => {
      isLocked = false;
    }, COOLDOWN_MS);
  }

  // 1. Mobile touch swipe guard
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
      // Stops native momentum from flinging past multiple videos during a fast flick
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