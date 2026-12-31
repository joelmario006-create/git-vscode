/* retu-voice-top-react.js — Tallies reaction votes & shows the top-voted reaction below ••• on 1 in every 3 comments */
(function () {
  // Stores vote counts per rowId: { "1": { "I'm crying 😭😂": 5, "salute 🫡": 8 }, ... }
  const phraseVotesByRow = {};
  let activeReactRowId = null;
  let isUpdating = false;

  // Capture which comment row opened the React menu
  window.addEventListener('retu:voiceDotsAction', (e) => {
    const detail = e.detail || {};
    if (detail.action === 'react' && detail.rowId != null) {
      activeReactRowId = String(detail.rowId);
    }
  });

  // Listen in capture phase when a user taps any reaction phrase inside .retu-react-popover
  document.addEventListener(
    'click',
    (e) => {
      const optionBtn = e.target.closest('.retu-react-option');
      if (!optionBtn || !activeReactRowId) return;

      const label = optionBtn.textContent.trim();
      if (!label || label.startsWith('Already reacted')) return;

      recordPhraseVote(activeReactRowId, label);
      renderTopBadges();
    },
    true
  );

  function recordPhraseVote(rowId, phrase) {
    const key = String(rowId);
    if (!phraseVotesByRow[key]) {
      phraseVotesByRow[key] = {};
    }
    phraseVotesByRow[key][phrase] = (phraseVotesByRow[key][phrase] || 0) + 1;
  }

  function getWinningPhrase(rowId) {
    const tally = phraseVotesByRow[String(rowId)];
    if (!tally) return null;

    let winner = null;
    let highestVotes = 0;

    Object.entries(tally).forEach(([phrase, count]) => {
      if (count > highestVotes) {
        highestVotes = count;
        winner = phrase;
      }
    });

    return winner;
  }

  function renderTopBadges() {
    if (isUpdating) return;
    isUpdating = true;

    const rows = Array.from(document.querySelectorAll('.retu-vd-row'));

    rows.forEach((row, index) => {
      const rowId = String(row.getAttribute('data-row') || index);
      const moreBtn = row.querySelector('.retu-vd-more-btn');
      if (!moreBtn) return;

      // Wrap ••• cleanly once so the winning pill sits directly beneath it
      let wrap = moreBtn.closest('.retu-vd-more-wrap');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'retu-vd-more-wrap';
        moreBtn.parentNode.insertBefore(wrap, moreBtn);
        wrap.appendChild(moreBtn);
      }

      let badge = wrap.querySelector('.retu-top-react-pill');

      // Show only on 1 in every 3 voice comments (index 0, 3, 6, 9...)
      const isSpotlightSlot = index % 3 === 0;
      const winningPhrase = isSpotlightSlot ? getWinningPhrase(rowId) : null;

      if (!winningPhrase) {
        if (badge) badge.remove();
        return;
      }

      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'retu-top-react-pill';
        wrap.appendChild(badge);
      }

      if (badge.textContent !== winningPhrase) {
        badge.textContent = winningPhrase;
      }
    });

    isUpdating = false;
  }

  // Safely observe #retuVdList so badges stay synced when new comments render
  function initTopReactObserver() {
    const list = document.getElementById('retuVdList');
    if (!list) {
      setTimeout(initTopReactObserver, 200);
      return;
    }
    renderTopBadges();
    const obs = new MutationObserver(() => {
      if (!isUpdating) renderTopBadges();
    });
    obs.observe(list, { childList: true });
  }

  initTopReactObserver();
})();