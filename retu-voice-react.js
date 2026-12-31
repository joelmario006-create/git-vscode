/* retu-voice-react.js — Safe non-looping React bubble & .Reactions +1 counter */
(function () {
  const REACTION_PHRASES = [
    "I'm crying 😭😂",
    "The audacity 😭",
    "This cannot be real 😂"
  ];

  const reactionCounts = {
    '1': 4200,
    '2': 15700,
    '3': 8900
  };

  let lastMoreBtnRect = null;
  let isSyncing = false;

  function formatCount(num) {
    return num >= 1000 ? num.toLocaleString() : String(num);
  }

  function closeReactPopover() {
    document.querySelectorAll('.retu-react-popover').forEach((el) => el.remove());
  }

  function syncReactionCounters() {
    if (isSyncing) return;
    isSyncing = true;

    document.querySelectorAll('.retu-vd-row').forEach((row) => {
      const rowId = row.getAttribute('data-row') || '0';
      if (!(rowId in reactionCounts)) {
        reactionCounts[rowId] = 0;
      }

      const audioCol = row.querySelector('.retu-vd-audio-col');
      if (!audioCol) return;

      const expectedText = `.Reactions • ${formatCount(reactionCounts[rowId])}`;
      let stat = audioCol.querySelector('.retu-react-stat');

      if (!stat) {
        stat = document.createElement('span');
        stat.className = 'retu-react-stat';
        stat.textContent = expectedText;
        audioCol.appendChild(stat);
      } else if (stat.textContent !== expectedText) {
        stat.textContent = expectedText;
      }
    });

    isSyncing = false;
  }

  function openReactPopover(rowId) {
    closeReactPopover();

    const pop = document.createElement('div');
    pop.className = 'retu-react-popover';
    pop.setAttribute('role', 'menu');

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
        void stat.offsetWidth;
        stat.classList.add('bump');
        setTimeout(() => stat.classList.remove('bump'), 250);
      }
    }
  }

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

  window.addEventListener('retu:voiceDotsAction', (e) => {
    const detail = e.detail || {};
    if (detail.action === 'react') {
      openReactPopover(detail.rowId);
    }
  });

  // Attach observer strictly to #retuVdList once it exists (zero full-page looping)
  function attachSafeObserver() {
    const list = document.getElementById('retuVdList');
    if (!list) {
      setTimeout(attachSafeObserver, 200);
      return;
    }
    syncReactionCounters();
    const obs = new MutationObserver(() => {
      if (!isSyncing) syncReactionCounters();
    });
    obs.observe(list, { childList: true });
  }

  attachSafeObserver();
})();