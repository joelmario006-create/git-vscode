/* feed-boot-lock.js — Locks the 1st video permanently until your finger touches/swipes */
(function () {
  let userInteracted = false;
  let lockedSrc = null;

  ['touchstart', 'wheel', 'pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        userInteracted = true;
        lockedSrc = null;
      },
      { passive: true, once: true }
    );
  });

  const desc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  if (desc && desc.set) {
    Object.defineProperty(HTMLMediaElement.prototype, 'src', {
      get: desc.get,
      set: function (newUrl) {
        if (!userInteracted && newUrl) {
          if (!lockedSrc) {
            lockedSrc = newUrl;
          } else if (newUrl !== lockedSrc) {
            return; // Ignore all duplicate startup swaps until user physically swipes
          }
        }
        return desc.set.call(this, newUrl);
      },
      configurable: true
    });
  }
})();