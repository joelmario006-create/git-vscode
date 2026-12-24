/* feed-boot-lock.js — Stops JS from overwriting the active <video> src 4 times on open */
(function () {
  let userInteracted = false;
  let lockedSrc = null;
  const bootStart = Date.now();
  const BOOT_LOCK_MS = 2500;

  // Unlock immediately the moment your finger touches, swipes, or clicks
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

  // Intercept HTMLMediaElement.prototype.src to block duplicate overwrites during boot
  const desc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  if (desc && desc.set) {
    Object.defineProperty(HTMLMediaElement.prototype, 'src', {
      get: desc.get,
      set: function (newUrl) {
        const inBootWindow = !userInteracted && Date.now() - bootStart < BOOT_LOCK_MS;

        if (inBootWindow && newUrl) {
          if (!lockedSrc) {
            lockedSrc = newUrl; // Accept the 1st video cleanly
          } else if (newUrl !== lockedSrc) {
            return; // Block the 2nd, 3rd, and 4th overwrite attempts
          }
        }
        return desc.set.call(this, newUrl);
      },
      configurable: true
    });
  }
})();