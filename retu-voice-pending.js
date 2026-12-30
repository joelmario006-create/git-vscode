/* retu-voice-pending.js — Docks newly recorded voice comments into the pending bar until creator approval */
(function () {
  const PENDING_KEY = 'retu_pending_voice_comment_v1';
  const BARS = [8, 12, 16, 10, 18, 22, 14, 20, 26, 18, 12, 16, 24, 20, 14, 10, 18, 22, 16, 12, 8];

  let pendingAudio = null;
  let isPlayingPending = false;
  let pendingData = null;

  try {
    pendingData = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null');
  } catch (_) {}

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `0:${s < 10 ? '0' : ''}${s}`;
  }

  function injectPendingUI() {
    const sheet = document.querySelector('.retu-vd-sheet');
    if (!sheet || document.getElementById('retuVpContainer')) return;

    const box = document.createElement('div');
    box.id = 'retuVpContainer';
    box.className = 'retu-vp-container';
    box.innerHTML = `
      <div class="retu-vp-status">
        <span class="retu-vp-info-icon">i</span>
        <span>Creator haven't approved your voice comment as yet <span class="retu-vp-dot"></span></span>
      </div>
      <div class="retu-vp-pill">
        <button type="button" class="retu-vp-play" id="retuVpPlayBtn" aria-label="Play pending voice note">▶</button>
        <div class="retu-vp-wave" id="retuVpWave">
          ${BARS.map((h, i) => `<span class="retu-vp-bar ${i < 11 ? 'active' : ''}" style="height:${h}px"></span>`).join('')}
        </div>
        <span class="retu-vp-time" id="retuVpTime">0:00</span>
        <span class="retu-vp-divider"></span>
        <button type="button" class="retu-vp-delete" id="retuVpDeleteBtn" aria-label="Delete voice comment">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/>
            <path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>
    `;

    sheet.appendChild(box);

    document.getElementById('retuVpPlayBtn').addEventListener('click', togglePendingPlayback);
    document.getElementById('retuVpDeleteBtn').addEventListener('click', deletePendingVoice);

    if (pendingData) {
      renderPendingBar();
    }
  }

  function renderPendingBar() {
    const sheet = document.querySelector('.retu-vd-sheet');
    const box = document.getElementById('retuVpContainer');
    const timeEl = document.getElementById('retuVpTime');
    const playBtn = document.getElementById('retuVpPlayBtn');
    if (!sheet || !box) return;

    if (!pendingData) {
      box.classList.remove('visible');
      sheet.classList.remove('has-pending');
      return;
    }

    box.classList.add('visible');
    sheet.classList.add('has-pending');
    if (timeEl) timeEl.textContent = fmt(pendingData.durationSec || 1);
    if (playBtn) playBtn.textContent = isPlayingPending ? '❚❚' : '▶';
  }

  function togglePendingPlayback() {
    if (!pendingData) return;

    if (isPlayingPending) {
      if (pendingAudio) {
        pendingAudio.pause();
        pendingAudio = null;
      }
      isPlayingPending = false;
      renderPendingBar();
      return;
    }

    if (!pendingData.audioUrl) return;

    const audio = new Audio(pendingData.audioUrl);
    pendingAudio = audio;
    isPlayingPending = true;
    renderPendingBar();

    const bars = Array.from(document.querySelectorAll('#retuVpWave .retu-vp-bar'));
    const timeEl = document.getElementById('retuVpTime');

    audio.addEventListener('timeupdate', () => {
      if (timeEl) timeEl.textContent = fmt(audio.currentTime);
      if (audio.duration && bars.length) {
        const activeCount = Math.ceil((audio.currentTime / audio.duration) * bars.length);
        bars.forEach((b, idx) => b.classList.toggle('active', idx < activeCount));
      }
    });

    audio.addEventListener('ended', () => {
      isPlayingPending = false;
      pendingAudio = null;
      bars.forEach((b, idx) => b.classList.toggle('active', idx < 11));
      renderPendingBar();
    });

    audio.play().catch(() => {
      isPlayingPending = false;
      renderPendingBar();
    });
  }

  function deletePendingVoice() {
    if (pendingAudio) {
      pendingAudio.pause();
      pendingAudio = null;
    }
    isPlayingPending = false;
    pendingData = null;
    try {
      localStorage.removeItem(PENDING_KEY);
    } catch (_) {}
    renderPendingBar();
  }

  // Watch for newly recorded "you" items added to #retuVdList and move them into the pending bar
  const observer = new MutationObserver(() => {
    injectPendingUI();
    const list = document.getElementById('retuVdList');
    if (!list) return;

    const firstRow = list.querySelector('.retu-vd-row');
    if (firstRow) {
      const userEl = firstRow.querySelector('.retu-vd-username');
      if (userEl && userEl.textContent.trim() === 'you') {
        const timerEl = firstRow.querySelector('.retu-vd-timer');
        const totalStr = timerEl ? timerEl.textContent.split('/')[1] || '0:05' : '0:05';
        const parts = totalStr.trim().split(':');
        const durationSec = parts.length === 2 ? Number(parts[0]) * 60 + Number(parts[1]) : 5;

        // Capture audio URL from the row if present or create silent fallback
        pendingData = {
          durationSec: Math.max(1, durationSec),
          audioUrl: window._retuLastRecordedAudioUrl || null
        };

        firstRow.remove();

        // Restore badge count to approved-only comments
        const badge = document.getElementById('retuVoiceIconCount');
        const remaining = list.querySelectorAll('.retu-vd-row').length;
        if (badge) badge.textContent = remaining;

        try {
          localStorage.setItem(PENDING_KEY, JSON.stringify(pendingData));
        } catch (_) {}

        renderPendingBar();
      }
    }
  });

  // Intercept URL.createObjectURL & Cloudinary responses so pending bar gets the exact playable audio URL
  const origCreateObjectURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (obj) {
    const url = origCreateObjectURL(obj);
    if (obj && obj.type && obj.type.startsWith('audio/')) {
      window._retuLastRecordedAudioUrl = url;
    }
    return url;
  };

  observer.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(injectPendingUI, 300);
})();