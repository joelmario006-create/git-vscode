/* retu-voice-react.js — Opens the 3-phrase React bubble & increments .Reactions by +1 */
(function () {
  const REACTION_PHRASES = [
    "I'm crying 😭😂",
    "The audacity 😭",
    "This cannot be real 😂"
  ];

  // Track exact integer counts per comment row so every tap adds +1 cleanly
  const reactionCounts = {
    '1': 4200,
    '2': 15700,
    '3': 8900
  };

  let lastMoreBtnRect = null;

  function formatCount(num) {
    if (num >= 1000) {
      // Show exact +1 increments clearly while keeping compact display
      return num.toLocaleString();
    }
    return String(num);
  }

  function closeReactPopover() {
    document.querySelectorAll('.retu-react-popover').forEach((el) => el.remove());
  }

  // Ensure every voice comment row displays ".Reactions • count" right beside its waveform
  function syncReactionCounters() {
    document.querySelectorAll('.retu-vd-row').forEach((row) => {
      const rowId = row.getAttribute('data-row') || '0';
      if (!(rowId in reactionCounts)) {
        reactionCounts[rowId] = 0;
      }

      const audioCol = row.querySelector('.retu-vd-audio-col');
      if (!audioCol) return;

      let stat = audioCol.querySelector('.retu-react-stat');
      if (!stat) {
        stat = document.createElement('span');
        stat.className = 'retu-react-stat';
        audioCol.appendChild(stat);
      }
      stat.textContent = `.Reactions • ${formatCount(reactionCounts[rowId])}`;
    });
  }

  function openReactPopover(rowId) {
    closeReactPopover();

    const pop = document.createElement('div');
    pop.className = 'retu-react-popover';
    pop.setAttribute('role', 'menu');

    // Position directly below the ••• / React menu location
    if (lastMoreBtnRect) {
      const rightOffset = Math.max(12, window.innerWidth - lastMoreBtnRect.right);
      const topOffset = Math.min(window.innerHeight - 150, lastMoreBtnRect.bottom + 10);
      pop.style.top = `${topOffset}px`;
      pop.style.right = `${rightOffset}px`;
    } else {
      pop.style.top = '52%';
      pop.style.right = '18px';
    }

    pop.innerHTML = REACTION_PHRASES.map(
      (phrase) => `<button type="button" class="retu-react-option">${phrase}</button>`
    ).join('');

    pop.querySelectorAll('.retu-react-option').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        incrementReaction(rowId);
        closeReactPopover();
      });
    });

    document.body.appendChild(pop);
  }

  function incrementReaction(rowId) {
    const key = String(rowId || '0');
    reactionCounts[key] = (reactionCounts[key] || 0) + 1;

    const row = document.querySelector(`.retu-vd-row[data-row="${key}"]`);
    if (row) {
      const stat = row.querySelector('.retu-react-stat');
      if (stat) {
        stat.textContent = `.Reactions • ${formatCount(reactionCounts[key])}`;
        stat.classList.remove('bump');
        void stat.offsetWidth; // Restart pulse animation
        stat.classList.add('bump');
        setTimeout(() => stat.classList.remove('bump'), 250);
      }
    }
  }

  // Remember where the ••• button was tapped so the React bubble opens right below it
  document.addEventListener(
    'click',
    (e) => {
      const moreBtn = e.target.closest('.retu-vd-more-btn');
      if (moreBtn) {
        lastMoreBtnRect = moreBtn.getBoundingClientRect();
      }
      if (!e.target.closest('.retu-react-popover') && !e.target.closest('.retu-dots-item')) {
        closeReactPopover();
      }
    },
    true
  );

  // Listen for "React" action from retu-voice-dots-menu.js
  window.addEventListener('retu:voiceDotsAction', (e) => {
    const detail = e.detail || {};
    if (detail.action === 'react') {
      openReactPopover(detail.rowId);
    }
  });

  // Automatically attach ".Reactions • count" whenever the drawer list renders or updates
  const observer = new MutationObserver(syncReactionCounters);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(syncReactionCounters, 250);
})();