/* retu-sub-locks.js — Keeps slides 1 & 3 active; locks slides 2 & 4 due to fan base size */
(function () {
  const LOCKED_SLIDE_INDICES = ['1', '3']; // Slide 2/4 (Pro Crown) and Slide 4/4 (Promote Boost)

  function applyFanbaseLocks() {
    LOCKED_SLIDE_INDICES.forEach((idx) => {
      const slide = document.querySelector(`.retu-sub-slide[data-slide-index="${idx}"]`);
      if (!slide) return;

      slide.classList.add('retu-locked-slide');

      const ctaBtn = slide.querySelector('.retu-sub-cta-btn');
      if (ctaBtn) {
        ctaBtn.disabled = true;
        ctaBtn.setAttribute('aria-disabled', 'true');
      }

      const noticeSlot = slide.querySelector('.retu-sub-notice-slot');
      if (noticeSlot && !noticeSlot.querySelector('.retu-sub-fanbase-lock-box')) {
        noticeSlot.innerHTML = `
          <div class="retu-sub-fanbase-lock-box">
            <span class="retu-sub-lock-icon">🔒</span>
            <span class="retu-sub-lock-text">Not available yet due to fan base size</span>
          </div>
        `;
      }
    });
  }

  // Block any click on locked slide buttons (2/4 and 4/4) in capture phase
  document.addEventListener(
    'click',
    (e) => {
      const lockedSlide = e.target.closest('.retu-sub-slide.retu-locked-slide');
      if (lockedSlide && e.target.closest('.retu-sub-cta-btn')) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true
  );

  // Apply locks immediately whenever Subscription modal opens
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('[data-hub-action="hub"]')) {
        setTimeout(applyFanbaseLocks, 30);
      }
    },
    true
  );

  window.addEventListener('retu:hubAction', (e) => {
    if (e.detail && e.detail.action === 'hub') {
      setTimeout(applyFanbaseLocks, 30);
    }
  });
})();