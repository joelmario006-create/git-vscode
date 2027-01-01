/* retu-hub-subscriptions.js — Sideways-scroll Subscription carousel (opens reliably on any "Hub" menu tap) */
(function () {
  const SLIDES = [
    {
      id: 'stickers',
      themeClass: '',
      centerEmblem: '⭐',
      orbitLeft: '😂',
      orbitRightTop: '👀',
      orbitRightBot: '⭐',
      priceNumber: '600',
      periodText: 'GYD / Monthly',
      sixMonthText: 'Or <strong>3,600 GYD</strong> / Every 6 Months',
      ctaText: 'Subscribe Now',
      features: [
        {
          icon: '⭐',
          titleHtml: 'Make your voice comments look <em>modern.</em>',
          desc: 'Pick up familiar topics with a sticker that visualizes the topic instantly.'
        },
        {
          icon: '📈',
          titleHtml: 'Potential <em>views boost</em>',
          desc: 'If users linger because of the look.'
        }
      ]
    },
    {
      id: 'pro_crown',
      themeClass: 'gold-theme',
      centerEmblem: '👑',
      orbitLeft: '✨',
      orbitRightTop: '🤖',
      orbitRightBot: '✨',
      priceNumber: '1,500',
      periodText: 'GYD / Monthly',
      sixMonthText: 'Or <strong>9,000 GYD</strong> / Every 6 Months',
      ctaText: 'Subscribe Now',
      features: [
        {
          icon: '🤖',
          titleHtml: 'AI will try to approve the <em>best voice comment</em>',
          desc: 'It can find and approve it without you having to.'
        },
        {
          icon: '👑',
          titleHtml: 'Gold Crown <em>Creator Priority</em>',
          desc: 'Keep busy voice threads clean automatically.'
        }
      ]
    },
    {
      id: 'verified_partner',
      themeClass: '',
      centerEmblem: '☑️',
      orbitLeft: '🛡️',
      orbitRightTop: '✨',
      orbitRightBot: '🌟',
      priceNumber: '4,500',
      periodText: 'GYD / Every 6 Months',
      sixMonthText: 'Separated from everyday users • <strong>6-Month Partner Pass</strong>',
      ctaText: 'Subscribe Now',
      features: [
        {
          icon: '🛡️',
          titleHtml: 'First to <em>Monetize</em> & Early Updates',
          desc: 'Unlock creator payouts and new Retu features before anyone else.'
        },
        {
          icon: '🌟',
          titleHtml: 'Channel <em>Spotlight</em> & Retu Team Access',
          desc: 'Get insider strategies from Retu’s team and full channel spotlight across the feed.'
        }
      ]
    },
    {
      id: 'boost',
      themeClass: 'boost-theme',
      centerEmblem: '🚀',
      orbitLeft: '🔥',
      orbitRightTop: '⚡',
      orbitRightBot: '✨',
      priceNumber: '900 - 1,500',
      periodText: 'GYD / One-Time Upfront',
      sixMonthText: 'Instant Feed Promotion • <strong>No Auto-Renewal</strong>',
      ctaText: 'Promote Now',
      features: [
        {
          icon: '⚡',
          titleHtml: 'Priority <em>Feed Spotlight</em>',
          desc: 'Push your song, video, or brand straight to the top of Retu’s short feed.'
        },
        {
          icon: '🎯',
          titleHtml: 'Pay-As-You-Go <em>Reach</em>',
          desc: 'Flexible upfront boost options whenever you want extra views.'
        }
      ]
    }
  ];

  function closeSubscriptionsModal() {
    const existing = document.getElementById('retuSubOverlay');
    if (existing) existing.remove();
  }

  function openSubscriptionsModal() {
    closeSubscriptionsModal();

    const total = SLIDES.length;
    const overlay = document.createElement('div');
    overlay.id = 'retuSubOverlay';
    overlay.className = 'retu-sub-overlay';

    const slidesHtml = SLIDES.map(
      (s, idx) => `
      <div class="retu-sub-slide ${s.themeClass}" data-slide-index="${idx}">
        <div>
          <div class="retu-sub-orbital-wrap">
            <div class="retu-sub-orbital-ring"></div>
            <span class="retu-sub-orbit-left">${s.orbitLeft}</span>
            <div class="retu-sub-center-emblem">${s.centerEmblem}</div>
            <span class="retu-sub-orbit-right-top">${s.orbitRightTop}</span>
            <span class="retu-sub-orbit-right-bot">${s.orbitRightBot}</span>
          </div>

          <div class="retu-sub-price">${s.priceNumber} <span>${s.periodText}</span></div>
          <div class="retu-sub-or-six">${s.sixMonthText}</div>

          <button type="button" class="retu-sub-cta-btn" data-cta-idx="${idx}">${s.ctaText}</button>
        </div>

        <div>
          <div class="retu-sub-features-box">
            ${s.features
              .map(
                (f) => `
              <div class="retu-sub-feature-row">
                <div class="retu-sub-feature-icon">${f.icon}</div>
                <div class="retu-sub-feature-copy">
                  <strong>${f.titleHtml}</strong>
                  <p>${f.desc}</p>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="retu-sub-notice-slot" id="retuSubNotice_${idx}"></div>
        </div>
      </div>
    `
    ).join('');

    overlay.innerHTML = `
      <div class="retu-sub-topbar">
        <div class="retu-sub-title">Subscription</div>
        <div class="retu-sub-counter" id="retuSubCounter">1/${total}</div>
        <button type="button" class="retu-sub-close" id="retuSubCloseBtn" aria-label="Close">✕</button>
      </div>
      <div class="retu-sub-track" id="retuSubTrack">
        ${slidesHtml}
      </div>
    `;

    document.body.appendChild(overlay);

    const track = document.getElementById('retuSubTrack');
    const counter = document.getElementById('retuSubCounter');
    track.scrollLeft = 0;

    track.addEventListener('scroll', () => {
      const slideWidth = track.clientWidth || 1;
      const currentIdx = Math.min(total - 1, Math.max(0, Math.round(track.scrollLeft / slideWidth)));
      counter.textContent = `${currentIdx + 1}/${total}`;
    });

    overlay.querySelectorAll('.retu-sub-cta-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-cta-idx'));
        const slide = SLIDES[idx];
        const slot = document.getElementById(`retuSubNotice_${idx}`);
        if (slot) {
          slot.innerHTML = `
            <div class="retu-sub-pay-notice">
              <strong>MMG & Local Checkout Unlocks Jan 7:</strong><br>
              Live payment activation for <strong>${slide.priceNumber} ${slide.periodText}</strong> goes live as soon as Retu's database resets on <strong>January 7</strong>.
            </div>
          `;
        }
      });
    });

    document.getElementById('retuSubCloseBtn').addEventListener('click', closeSubscriptionsModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSubscriptionsModal();
    });
  }

  // 1. Direct capture-phase click listener (catches the tap BEFORE the dropdown closes)
  document.addEventListener(
    'click',
    (e) => {
      const hubItem = e.target.closest('[data-hub-action="hub"]');
      if (hubItem) {
        setTimeout(openSubscriptionsModal, 10);
      }
    },
    true
  );

  // 2. Also listen for custom event from retu-hub-menu.js
  window.addEventListener('retu:hubAction', (e) => {
    const detail = e.detail || {};
    if (detail.action === 'hub') {
      openSubscriptionsModal();
    }
  });

  window.openRetuSubscriptions = openSubscriptionsModal;
})();