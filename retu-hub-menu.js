/* retu-hub-menu.js — Top-right "Hub" pill & interactive dropdown menu */
(function () {
  function coinStackSvg() {
    return `
      <svg width="24" height="22" viewBox="0 0 28 26" fill="none">
        <ellipse cx="13" cy="20" rx="8.5" ry="3.2" fill="#d97706" stroke="#92400e" stroke-width="1"/>
        <ellipse cx="13" cy="18.2" rx="8.5" ry="3.2" fill="#facc15" stroke="#b45309" stroke-width="1"/>
        <ellipse cx="15" cy="14.5" rx="8.5" ry="3.2" fill="#d97706" stroke="#92400e" stroke-width="1"/>
        <ellipse cx="15" cy="12.7" rx="8.5" ry="3.2" fill="#fde047" stroke="#b45309" stroke-width="1"/>
        <ellipse cx="13.5" cy="9" rx="8.5" ry="3.2" fill="#d97706" stroke="#92400e" stroke-width="1"/>
        <ellipse cx="13.5" cy="7.2" rx="8.5" ry="3.2" fill="#fef08a" stroke="#b45309" stroke-width="1"/>
      </svg>
    `;
  }

  function initHubMenu() {
    if (document.getElementById('retuHubAnchor')) return;

    const anchor = document.createElement('div');
    anchor.id = 'retuHubAnchor';
    anchor.className = 'retu-hub-anchor';

    anchor.innerHTML = `
      <button type="button" class="retu-hub-pill-btn" id="retuHubPillBtn" aria-expanded="false">
        <span id="retuHubPillText">Hub</span>
        <span class="retu-hub-caret">▼</span>
      </button>

      <div class="retu-hub-dropdown" id="retuHubDropdown" role="menu">
        <button type="button" class="retu-hub-row" data-hub-action="hub">
          <span class="retu-hub-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2.2" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5"/>
              <rect x="14" y="3" width="7" height="7" rx="1.5"/>
              <rect x="3" y="14" width="7" height="7" rx="1.5"/>
              <rect x="14" y="14" width="7" height="7" rx="1.5"/>
            </svg>
          </span>
          <span class="retu-hub-label">Subscriptions</span>
        </button>

        <button type="button" class="retu-hub-row" data-hub-action="following">
          <span class="retu-hub-icon">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" fill="#cbd5e1"/>
              <path d="M4.5 20c0-3.8 3.4-6.5 7.5-6.5s7.5 2.7 7.5 6.5" fill="#94a3b8"/>
            </svg>
          </span>
          <span class="retu-hub-label">Following</span>
        </button>

        <div class="retu-hub-divider"></div>

        <div class="retu-hub-mood-row" data-hub-action="mood" role="menuitem">
          <span class="retu-hub-mood-badge">
            😎<span class="retu-hub-mood-count" id="retuHubMoodCount">2</span>
          </span>
        </div>

        <div class="retu-hub-divider"></div>

        <button type="button" class="retu-hub-row" data-hub-action="voice_coins">
          <span class="retu-hub-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect x="9" y="2" width="6" height="11" rx="3" fill="#3b82f6"/>
              <path d="M5 10a7 7 0 0 0 14 0" stroke="#3b82f6" stroke-width="2.2" stroke-linecap="round"/>
              <line x1="12" y1="17" x2="12" y2="21" stroke="#3b82f6" stroke-width="2.2" stroke-linecap="round"/>
              <line x1="8" y1="21" x2="16" y2="21" stroke="#3b82f6" stroke-width="2.2" stroke-linecap="round"/>
            </svg>
          </span>
          <span class="retu-hub-label">Send Voice comments for coins</span>
          <span class="retu-hub-coins">${coinStackSvg()}</span>
        </button>

        <div class="retu-hub-divider"></div>

        <button type="button" class="retu-hub-row" data-hub-action="post_coins">
          <span class="retu-hub-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M6 4.5L19.5 12L6 19.5V4.5Z" stroke="#a855f7" stroke-width="2.5" stroke-linejoin="round"/>
            </svg>
          </span>
          <span class="retu-hub-label">Post for coins</span>
          <span class="retu-hub-coins">${coinStackSvg()}</span>
        </button>

        <div class="retu-hub-divider"></div>

        <button type="button" class="retu-hub-row" data-hub-action="approve_coins">
          <span class="retu-hub-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L4 5.5V11.5C4 16.8 7.4 21.6 12 23C16.6 21.6 20 16.8 20 11.5V5.5L12 2Z" fill="#22c55e"/>
              <polyline points="8.5 12.2 11 14.7 15.8 9.8" stroke="#0b0f17" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
          <span class="retu-hub-label">Approve voice comments for coins</span>
          <span class="retu-hub-coins">${coinStackSvg()}</span>
        </button>
      </div>
    `;

    document.body.appendChild(anchor);

    const pillBtn = document.getElementById('retuHubPillBtn');
    const pillText = document.getElementById('retuHubPillText');
    const dropdown = document.getElementById('retuHubDropdown');

    function closeHub() {
      pillBtn.classList.remove('open');
      dropdown.classList.remove('open');
      pillBtn.setAttribute('aria-expanded', 'false');
    }

    pillBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !dropdown.classList.contains('open');
      if (willOpen) {
        pillBtn.classList.add('open');
        dropdown.classList.add('open');
        pillBtn.setAttribute('aria-expanded', 'true');
      } else {
        closeHub();
      }
    });

    dropdown.querySelectorAll('[data-hub-action]').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = item.getAttribute('data-hub-action');

        // Update pill text if switching between Hub & Following
        if (action === 'hub') pillText.textContent = 'Hub';
        if (action === 'following') pillText.textContent = 'Following';

        window.dispatchEvent(
          new CustomEvent('retu:hubAction', {
            detail: { action }
          })
        );
        closeHub();
      });
    });

    document.addEventListener('click', (e) => {
      if (!anchor.contains(e.target)) {
        closeHub();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHubMenu);
  } else {
    initHubMenu();
  }
})();