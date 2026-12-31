/* retu-voice-react.js — Scrollable categorized React popover & single-vote .Reactions +1 counter */
(function () {
  const REACTION_GROUPS = [
    {
      title: null,
      items: [
        "I'm crying 😭😂",
        "The audacity 😭",
        "This cannot be real 😂"
      ]
    },
    {
      title: ".Respect",
      items: [
        "salute 🫡",
        "You ate that!"
      ]
    },
    {
      title: ".emotional",
      items: [
        "This hit different🥺",
        "stay strong❤️‍🩹"
      ]
    }
  ];

  const reactionCounts = {};
  const userReacted = {};

  let lastMoreBtnRect = null;
  let isSyncing = false;

  function closeReactPopover() {
    document.querySelectorAll('.retu-react-popover').forEach((el) => el.remove());
  }

  function syncReactionCounters() {
    if (isSyncing) return;
    isSyncing = true;

    document.querySelectorAll('.retu-vd-row').forEach((row) => {
      const rowId = String(row.getAttribute('data-row') || '0');
      if (!(rowId in reactionCounts)) {
        reactionCounts[rowId] = 0;
      }

      const audioCol = row.querySelector('.retu-vd-audio-col');
      if (!audioCol) return;

      const expectedText = `.Reactions • ${reactionCounts[rowId]}`;
      let stat = audioCol.querySelector('.retu-react-stat');

      if (!stat) {
        stat = document.createElement('span');
        stat.className = 'retu-react-stat';
        stat.textContent = expectedText;
        audioCol.appendChild(stat);
      } else if (stat.textContent !== expectedText) {
        stat.textContent = expectedText;
      }

      stat.classList.toggle('reacted', Boolean(userReacted[rowId]));
    });

    isSyncing = false;
  }

  function openReactPopover(rowId) {
    closeReactPopover();
    const key = String(rowId || '0');

    const pop = document.createElement('div');
    pop.className = 'retu-react-popover';
    pop.setAttribute('role', 'menu');

    if (lastMoreBtnRect) {
      const rightOffset = Math.max(12, window.innerWidth - lastMoreBtnRect.right);
      const topOffset = Math.min(window.innerHeight - 230, lastMoreBtnRect.bottom + 10);
      pop.style.top = `${topOffset}px`;
      pop.style.right = `${rightOffset}px`;
    } else {
      pop.style.top = '48%';
      pop.style.right = '18px';
    }

    const scrollBox = document.createElement('div');
    scrollBox.className = 'retu-react-scroll';

    if (userReacted[key]) {
      scrollBox.innerHTML = `<button type="button" class="retu-react-option" style="color:#38bdf8;">Already reacted ✓</button>`;
      scrollBox.querySelector('.retu-react-option').addEventListener('click', (e) => {
        e.stopPropagation();
        closeReactPopover();
      });
    } else {
      scrollBox.innerHTML = REACTION_GROUPS.map((group) => {
        const titleHtml = group.title ? `<div class="retu-react-cat-title">${group.title}</div>` : '';
        const optionsHtml = group.items
          .map((phrase) => `<button type="button" class="retu-react-option">${phrase}</button>`)
          .join('');
        return titleHtml + optionsHtml;
      }).join('');

      scrollBox.querySelectorAll('.retu-react-option').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          addSingleReaction(key);
          closeReactPopover();
        });
      });
    }

    pop.appendChild(scrollBox);
    document.body.appendChild(pop);
  }

  function addSingleReaction(key) {
    if (userReacted[key]) return;

    userReacted[key] = true;
    reactionCounts[key] = (reactionCounts[key] || 0) + 1;

    const row = document.querySelector(`.retu-vd-row[data-row="${key}"]`);
    if (row) {
      const stat = row.querySelector('.retu-react-stat');
      if (stat) {
        stat.textContent = `.Reactions • ${reactionCounts[key]}`;
        stat.classList.add('reacted', 'bump');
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