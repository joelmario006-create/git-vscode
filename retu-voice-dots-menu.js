/* retu-voice-dots-menu.js — Opens the 3-option popover (Reply, Caption, React) when tapping ••• */
(function () {
  function closeAllPopovers() {
    document.querySelectorAll('.retu-dots-popover').forEach((el) => el.remove());
  }

  function buildPopover(rowId, username) {
    const pop = document.createElement('div');
    pop.className = 'retu-dots-popover';
    pop.setAttribute('role', 'menu');

    pop.innerHTML = `
      <button type="button" class="retu-dots-item" data-action="reply" role="menuitem">
        <span class="retu-dots-icon">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#1d9bf0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 14 4 9 9 4"/>
            <path d="M20 20v-7a4 4 0 0 0-4-4H4"/>
          </svg>
        </span>
        <span class="retu-dots-label">Reply</span>
      </button>

      <button type="button" class="retu-dots-item" data-action="caption" role="menuitem">
        <span class="retu-dots-icon" style="color:#f8fafc;font-size:16px;letter-spacing:-0.4px;">Aa</span>
        <span class="retu-dots-label">Caption</span>
      </button>

      <button type="button" class="retu-dots-item" data-action="react" role="menuitem">
        <span class="retu-dots-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f8fafc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="9.5"/>
            <path d="M8.5 14.5c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2"/>
            <circle cx="9" cy="10" r="1" fill="#f8fafc" stroke="none"/>
            <circle cx="15" cy="10" r="1" fill="#f8fafc" stroke="none"/>
          </svg>
        </span>
        <span class="retu-dots-label">React</span>
      </button>
    `;

    pop.querySelectorAll('.retu-dots-item').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.getAttribute('data-action');
        closeAllPopovers();
        window.dispatchEvent(
          new CustomEvent('retu:voiceDotsAction', {
            detail: { action, rowId, username }
          })
        );
      });
    });

    return pop;
  }

  document.addEventListener('click', (e) => {
    const moreBtn = e.target.closest('.retu-vd-more-btn');

    if (moreBtn) {
      e.stopPropagation();
      const row = moreBtn.closest('.retu-vd-row');
      if (!row) return;

      const existing = row.querySelector('.retu-dots-popover');
      closeAllPopovers();
      if (existing) return; // Tapping ••• again toggles it closed

      const rowId = row.getAttribute('data-row');
      const usernameEl = row.querySelector('.retu-vd-username');
      const username = usernameEl ? usernameEl.textContent.trim() : '';
      row.appendChild(buildPopover(rowId, username));
      return;
    }

    if (!e.target.closest('.retu-dots-popover')) {
      closeAllPopovers();
    }
  });
})();