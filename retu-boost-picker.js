/* retu-boost-picker.js — Standalone 24h (900 GYD) default-highlighted vs 48h (1,500 GYD) popup */
(function () {
  const BOOST_OPTIONS = [
    {
      id: '24h',
      duration: '24 Hours Spotlight',
      sub: 'Quick 1-day feed boost',
      price: '900 GYD'
    },
    {
      id: '48h',
      duration: '48 Hours Spotlight',
      sub: 'Extended 2-day feed boost',
      price: '1,500 GYD'
    }
  ];

  function closeBoostPicker() {
    const existing = document.getElementById('retuBoostModalOverlay');
    if (existing) existing.remove();
  }

  function openBoostPicker() {
    closeBoostPicker();

    // Always highlight the lowest-price option (24 Hours • 900 GYD) by default
    let selectedIdx = 0;

    const overlay = document.createElement('div');
    overlay.id = 'retuBoostModalOverlay';
    overlay.className = 'retu-boost-modal-overlay';

    overlay.innerHTML = `
      <div class="retu-boost-modal-card" role="dialog" aria-modal="true" aria-label="Choose Spotlight Duration">
        <div class="retu-boost-modal-head">
          <div class="retu-boost-modal-title">Choose Spotlight</div>
          <button type="button" class="retu-boost-modal-close" id="retuBoostCloseBtn" aria-label="Close">✕</button>
        </div>

        <div class="retu-boost-options" id="retuBoostOptionsList">
          ${BOOST_OPTIONS.map(
            (opt, idx) => `
            <button type="button" class="retu-boost-opt ${idx === 0 ? 'selected' : ''}" data-opt-idx="${idx}">
              <span class="retu-boost-opt-left">
                <span class="retu-boost-opt-duration">${opt.duration}</span>
                <span class="retu-boost-opt-sub">${opt.sub}</span>
              </span>
              <span class="retu-boost-opt-price">${opt.price}</span>
            </button>
          `
          ).join('')}
        </div>

        <button type="button" class="retu-boost-buy-btn" id="retuBoostBuyBtn">Buy</button>
        <div id="retuBoostStatusSlot"></div>
      </div>
    `;

    document.body.appendChild(overlay);

    const optButtons = overlay.querySelectorAll('.retu-boost-opt');
    optButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        optButtons.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedIdx = Number(btn.getAttribute('data-opt-idx'));
      });
    });

    document.getElementById('retuBoostBuyBtn').addEventListener('click', () => {
      const chosen = BOOST_OPTIONS[selectedIdx];
      const statusSlot = document.getElementById('retuBoostStatusSlot');
      if (statusSlot) {
        statusSlot.innerHTML = `
          <div class="retu-boost-status-msg">
            <strong>${chosen.duration} (${chosen.price}) Selected:</strong><br>
            Live MMG payment activation unlocks automatically when Retu's database resets on <strong>January 7</strong>.
          </div>
        `;
      }
    });

    document.getElementById('retuBoostCloseBtn').addEventListener('click', closeBoostPicker);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeBoostPicker();
    });
  }

  // Intercept "Promote Now" button on slide 4/4 (data-cta-idx="3") cleanly before default notice renders
  document.addEventListener(
    'click',
    (e) => {
      const ctaBtn = e.target.closest('.retu-sub-cta-btn[data-cta-idx="3"]');
      if (ctaBtn) {
        e.stopImmediatePropagation();
        e.preventDefault();
        openBoostPicker();
      }
    },
    true
  );
})();