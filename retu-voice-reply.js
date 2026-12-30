/* retu-voice-reply.js — Handles "Reply" from the ••• menu with inline Tap-to-Record reply bar */
(function () {
  const MAX_SECONDS = 40;
  let replyRecorder = null;
  let replyChunks = [];
  let replyTimer = null;
  let replySeconds = 0;
  let activeReplyAudio = null;

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `0:${s < 10 ? '0' : ''}${s}`;
  }

  function closeExistingReplyBar() {
    if (replyRecorder && replyRecorder.state === 'recording') {
      replyRecorder.stop();
    }
    document.querySelectorAll('.retu-reply-bar-wrap').forEach((el) => el.remove());
  }

  function openReplyBarForRow(rowId, username) {
    closeExistingReplyBar();

    const row = document.querySelector(`.retu-vd-row[data-row="${rowId}"]`);
    if (!row) return;

    const barWrap = document.createElement('div');
    barWrap.className = 'retu-reply-bar-wrap';
    barWrap.innerHTML = `
      <span class="retu-reply-mic-icon" id="retuReplyMicIcon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <rect x="9" y="2" width="6" height="11" rx="3"/>
          <path d="M5 10a7 7 0 0 0 14 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="12" y1="17" x2="12" y2="21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="8" y1="21" x2="16" y2="21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      </span>
      <div class="retu-reply-pill" id="retuReplyPill">
        <span class="retu-reply-text" id="retuReplyText">Tap to record a reply to ${username || 'creator'}...</span>
        <button type="button" class="retu-reply-send-btn" id="retuReplySendBtn" aria-label="Record or Send Reply">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="19" x2="12" y2="5"/>
            <polyline points="5 12 12 5 19 12"/>
          </svg>
        </button>
      </div>
    `;

    row.insertAdjacentElement('afterend', barWrap);

    const pill = document.getElementById('retuReplyPill');
    pill.addEventListener('click', () => toggleReplyRecording(row, username, barWrap));
  }

  async function toggleReplyRecording(parentRow, targetUser, barWrap) {
    const pill = document.getElementById('retuReplyPill');
    const textEl = document.getElementById('retuReplyText');
    const micIcon = document.getElementById('retuReplyMicIcon');

    // Second tap stops recording & posts the voice reply underneath the comment
    if (replyRecorder && replyRecorder.state === 'recording') {
      replyRecorder.stop();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      replyChunks = [];
      replySeconds = 0;
      replyRecorder = new MediaRecorder(stream);

      replyRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) replyChunks.push(e.data);
      };

      replyRecorder.onstop = () => {
        clearInterval(replyTimer);
        stream.getTracks().forEach((t) => t.stop());

        const duration = Math.max(1, replySeconds);
        const blob = new Blob(replyChunks, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(blob);

        barWrap.remove();
        appendReplyThreadItem(parentRow, targetUser, duration, audioUrl);
      };

      replyRecorder.start();
      pill.classList.add('recording');
      micIcon.classList.add('recording');
      textEl.textContent = 'Recording reply... 0:00 / 0:40 (Tap ↑ to send)';

      replyTimer = setInterval(() => {
        replySeconds += 1;
        textEl.textContent = `Recording reply... ${fmt(replySeconds)} / 0:40 (Tap ↑ to send)`;
        if (replySeconds >= MAX_SECONDS && replyRecorder.state === 'recording') {
          replyRecorder.stop();
        }
      }, 1000);
    } catch (_) {
      textEl.textContent = 'Allow microphone access to reply';
    }
  }

  function appendReplyThreadItem(parentRow, targetUser, durationSec, audioUrl) {
    const replyEl = document.createElement('div');
    replyEl.className = 'retu-reply-thread-item';
    replyEl.innerHTML = `
      <button type="button" class="retu-reply-play-btn" aria-label="Play voice reply">▶</button>
      <div class="retu-reply-meta">
        <span class="retu-reply-author">you ▸ ${targetUser || 'creator'}</span>
        <span class="retu-reply-status">Voice reply • ${fmt(durationSec)} (Pending approval)</span>
      </div>
      <button type="button" class="retu-reply-del-btn" aria-label="Delete reply">✕</button>
    `;

    const playBtn = replyEl.querySelector('.retu-reply-play-btn');
    const delBtn = replyEl.querySelector('.retu-reply-del-btn');

    playBtn.addEventListener('click', () => {
      if (activeReplyAudio) {
        activeReplyAudio.pause();
        activeReplyAudio = null;
        playBtn.textContent = '▶';
        return;
      }
      const audio = new Audio(audioUrl);
      activeReplyAudio = audio;
      playBtn.textContent = '❚❚';
      audio.addEventListener('ended', () => {
        activeReplyAudio = null;
        playBtn.textContent = '▶';
      });
      audio.play().catch(() => {
        playBtn.textContent = '▶';
      });
    });

    delBtn.addEventListener('click', () => {
      if (activeReplyAudio) {
        activeReplyAudio.pause();
        activeReplyAudio = null;
      }
      replyEl.remove();
    });

    parentRow.insertAdjacentElement('afterend', replyEl);
  }

  // Listen for "Reply" action dispatched by retu-voice-dots-menu.js
  window.addEventListener('retu:voiceDotsAction', (e) => {
    const detail = e.detail || {};
    if (detail.action === 'reply') {
      openReplyBarForRow(detail.rowId, detail.username);
    }
  });
})();