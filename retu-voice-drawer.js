/* retu-voice-drawer.js — Tap-to-Record < 40s Voice Comments drawer */
(function () {
  const MAX_SECONDS = 40;
  const CLOUDINARY_UPLOAD_URL = 'https://' + 'api' + '.' + 'cloudinary' + '.com/v1_1/ofdzxqbj/video/upload';
  const CLOUDINARY_UPLOAD_PRESET = 'retu_unsigned';
  const WAVE_HEIGHTS = [18, 24, 30, 16, 26, 34, 20, 28, 14, 22, 32, 18, 25, 12, 21, 30];

  let mediaRecorder = null;
  let audioChunks = [];
  let recordTimer = null;
  let secondsElapsed = 0;
  let activeSimTimer = null;
  let activeAudio = null;
  let playingId = null;

  const AVATARS = {
    blue: `<svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="22" fill="#0284c7"/><circle cx="22" cy="17" r="7" fill="#081226"/><path d="M10 38c1-7 6-11 12-11s11 4 12 11" fill="#081226"/></svg>`,
    pink: `<svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="22" fill="#db2777"/><circle cx="22" cy="17" r="7" fill="#081226"/><path d="M10 38c1-7 6-11 12-11s11 4 12 11" fill="#081226"/></svg>`,
    guyana: `<svg viewBox="0 0 44 44" width="44" height="44"><circle cx="22" cy="22" r="22" fill="#16a34a"/><polygon points="0,0 42,22 0,44" fill="#facc15"/><polygon points="0,4 35,22 0,40" fill="#ffffff"/><polygon points="0,6 22,22 0,38" fill="#dc2626"/><polygon points="0,9 18,22 0,35" fill="#090d16"/></svg>`
  };

  const MIC_SVG = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <rect x="9" y="2" width="6" height="11" rx="3"/>
      <path d="M5 10a7 7 0 0 0 14 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="12" y1="17" x2="12" y2="21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="8" y1="21" x2="16" y2="21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    </svg>
  `;

  const STOP_SVG = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="#ef4444">
      <rect x="5" y="5" width="14" height="14" rx="3"/>
    </svg>
  `;

  const voiceItems = [
    { id: 1, username: 'king_joel', durationSec: 9, avatar: AVATARS.blue, audioUrl: null },
    { id: 2, username: 'pretty_girl', durationSec: 7, avatar: AVATARS.pink, audioUrl: null },
    { id: 3, username: 'guyana_boy', durationSec: 12, avatar: AVATARS.guyana, audioUrl: null }
  ];

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `0:${s < 10 ? '0' : ''}${s}`;
  }

  function updateIconBadge() {
    const badge = document.getElementById('retuVoiceIconCount');
    if (badge) badge.textContent = voiceItems.length;
  }

  function buildDrawer() {
    if (document.getElementById('retuVdBackdrop')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'retuVdBackdrop';
    backdrop.className = 'retu-vd-backdrop';

    backdrop.innerHTML = `
      <div class="retu-vd-sheet" role="dialog" aria-label="Voice Comments">
        <div class="retu-vd-handle"></div>

        <div class="retu-vd-header">
          <div class="retu-vd-title-group">
            <svg width="26" height="24" viewBox="0 0 28 26" fill="none">
              <path d="M5 4h16a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H11l-5 4v-4H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" stroke="#f8fafc" stroke-width="2" stroke-linejoin="round"/>
              <path d="M8 11.5h2l1.5-3.5 2 7 1.5-3.5h3" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <h3 class="retu-vd-title">Voice Comments</h3>
          </div>
          <button type="button" class="retu-vd-close" id="retuVdCloseBtn" aria-label="Close">✕</button>
        </div>

        <div class="retu-vd-approved-row">
          <span class="retu-vd-check-circle">✓</span>
          <span>Approved by creator</span>
        </div>

        <div class="retu-vd-list" id="retuVdList"></div>

        <div class="retu-vd-hold-wrap">
          <button type="button" class="retu-vd-hold-btn" id="retuVdHoldBtn" aria-label="Tap to Record">
            ${MIC_SVG}
          </button>
          <span class="retu-vd-hold-label" id="retuVdHoldLabel">Tap to Record</span>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    document.getElementById('retuVdCloseBtn').addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeDrawer();
    });

    // Clean single-tap toggle to start / stop recording
    document.getElementById('retuVdHoldBtn').addEventListener('click', toggleTapRecording);

    document.addEventListener('click', (e) => {
      if (e.target.closest('#retuVoiceFeatureBtn')) {
        openDrawer();
      }
    });

    updateIconBadge();
    renderList();
  }

  function openDrawer() {
    const backdrop = document.getElementById('retuVdBackdrop');
    if (backdrop) {
      backdrop.classList.add('open');
      renderList();
    }
  }

  function closeDrawer() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
    }
    stopPlayback();
    const backdrop = document.getElementById('retuVdBackdrop');
    if (backdrop) backdrop.classList.remove('open');
  }

  function stopPlayback() {
    if (activeSimTimer) {
      clearInterval(activeSimTimer);
      activeSimTimer = null;
    }
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
    playingId = null;
    renderList();
  }

  function togglePlay(id) {
    if (playingId === id) {
      stopPlayback();
      return;
    }

    stopPlayback();
    const item = voiceItems.find((v) => v.id === id);
    if (!item) return;

    playingId = id;
    renderList();

    const timerEl = document.getElementById(`vd-timer-${id}`);
    const totalFmt = fmt(item.durationSec);

    if (!item.audioUrl) {
      let elapsed = 0;
      if (timerEl) timerEl.textContent = `0:00 / ${totalFmt}`;
      activeSimTimer = setInterval(() => {
        elapsed += 1;
        if (timerEl) timerEl.textContent = `${fmt(elapsed)} / ${totalFmt}`;
        if (elapsed >= item.durationSec) {
          stopPlayback();
        }
      }, 1000);
      return;
    }

    const audio = new Audio(item.audioUrl);
    activeAudio = audio;
    audio.addEventListener('timeupdate', () => {
      if (timerEl) timerEl.textContent = `${fmt(audio.currentTime)} / ${totalFmt}`;
    });
    audio.addEventListener('ended', stopPlayback);
    audio.play().catch(stopPlayback);
  }

  function renderList() {
    const list = document.getElementById('retuVdList');
    if (!list) return;

    list.innerHTML = voiceItems.map((item) => {
      const isPlaying = playingId === item.id;
      const barsHtml = WAVE_HEIGHTS.map((h) => `<span class="retu-vd-bar" style="height:${h}px"></span>`).join('');

      return `
        <div class="retu-vd-row ${isPlaying ? 'playing' : ''}" data-row="${item.id}">
          <div class="retu-vd-user-col">
            <div class="retu-vd-avatar">${item.avatar}</div>
            <span class="retu-vd-username">${item.username}</span>
          </div>

          <div class="retu-vd-audio-col">
            <div class="retu-vd-play-wrap">
              <span class="retu-vd-timer" id="vd-timer-${item.id}">0:00 / ${fmt(item.durationSec)}</span>
              <button type="button" class="retu-vd-play-btn" data-play-id="${item.id}">
                ${isPlaying ? '❚❚' : '▶'}
              </button>
            </div>
            <div class="retu-vd-waveform">${barsHtml}</div>
          </div>

          <button type="button" class="retu-vd-more-btn" aria-label="Options">•••</button>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-play-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        togglePlay(Number(btn.getAttribute('data-play-id')));
      });
    });
  }

  async function toggleTapRecording() {
    const holdBtn = document.getElementById('retuVdHoldBtn');
    const holdLabel = document.getElementById('retuVdHoldLabel');

    // Second tap stops & saves recording
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      return;
    }

    // First tap starts recording
    stopPlayback();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      secondsElapsed = 0;
      mediaRecorder = new MediaRecorder(stream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        clearInterval(recordTimer);
        stream.getTracks().forEach((t) => t.stop());
        holdBtn.classList.remove('recording');
        holdBtn.innerHTML = MIC_SVG;
        holdLabel.textContent = 'Saving...';

        const recordedSec = Math.max(1, secondsElapsed);
        const blob = new Blob(audioChunks, { type: 'audio/webm' });
        let finalUrl = URL.createObjectURL(blob);

        try {
          const fd = new FormData();
          fd.append('file', blob, `voice_${Date.now()}.webm`);
          fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
          const res = await fetch(CLOUDINARY_UPLOAD_URL, { method: 'POST', body: fd });
          if (res.ok) {
            const data = await res.json();
            finalUrl = data.secure_url;
          }
        } catch (_) {}

        voiceItems.unshift({
          id: Date.now(),
          username: 'you',
          durationSec: recordedSec,
          avatar: AVATARS.blue,
          audioUrl: finalUrl
        });

        updateIconBadge();
        renderList();
        holdLabel.textContent = 'Tap to Record';
      };

      mediaRecorder.start();
      holdBtn.classList.add('recording');
      holdBtn.innerHTML = STOP_SVG;
      holdLabel.textContent = '0:00 / 0:40';

      recordTimer = setInterval(() => {
        secondsElapsed += 1;
        holdLabel.textContent = `${fmt(secondsElapsed)} / 0:40`;
        if (secondsElapsed >= MAX_SECONDS && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
      }, 1000);
    } catch (_) {
      holdLabel.textContent = 'Tap to Record';
    }
  }
})();