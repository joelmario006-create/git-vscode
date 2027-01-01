/* retu-verified-badge.js — Standalone real scalloped blue Verified Badge injector */
(function () {
  const VERIFIED_SVG = `
    <span class="retu-verified-seal-hero" aria-label="Verified Badge">
      <svg width="72" height="72" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org">
        <defs>
          <linearGradient id="retuSealGrad" x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="55%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>
        </defs>
        <path d="M32 4L38.4 9.6L46.8 8.2L49.7 16.2L57.4 20.1L55.6 28.4L60 35.8L53.8 41.8L53.4 50.4L44.9 52.3L40.1 59.6L32 56.4L23.9 59.6L19.1 52.3L10.6 50.4L10.2 41.8L4 35.8L8.4 28.4L6.6 20.1L14.3 16.2L17.2 8.2L25.6 9.6L32 4Z"
              fill="url(#retuSealGrad)"
              stroke="#bae6fd"
              stroke-width="2.4"
              stroke-linejoin="round"/>
        <path d="M22.5 32.5L29 39L42.5 25"
              stroke="#ffffff"
              stroke-width="5.2"
              stroke-linecap="round"
              stroke-linejoin="round"/>
      </svg>
    </span>
  `;

  function upgradeVerifiedSlide() {
    const slide = document.querySelector('.retu-sub-slide[data-slide-index="2"]');
    if (!slide) return;

    const emblem = slide.querySelector('.retu-sub-center-emblem');
    if (emblem && !emblem.querySelector('.retu-verified-seal-hero')) {
      emblem.innerHTML = VERIFIED_SVG;
    }
  }

  // Run whenever "Hub" opens the Subscription modal
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('[data-hub-action="hub"]')) {
        setTimeout(upgradeVerifiedSlide, 40);
      }
    },
    true
  );

  window.addEventListener('retu:hubAction', (e) => {
    if (e.detail && e.detail.action === 'hub') {
      setTimeout(upgradeVerifiedSlide, 40);
    }
  });
})();