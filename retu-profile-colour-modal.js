/* retu-profile-colour-modal.js — Replaces browser alert() on Edit Profile with Retu's dark-navy blurred modal */
(function () {
  const nativeAlert = window.alert.bind(window);

  function showRetuAlertModal(title, message) {
    const existing = document.getElementById('retuCustomAlertOverlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'retuCustomAlertOverlay';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:99999',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:24px',
      'background:rgba(4,10,24,0.68)',
      'backdrop-filter:blur(10px)',
      '-webkit-backdrop-filter:blur(10px)'
    ].join(';');

    overlay.innerHTML = `
      <div style="
        width:100%;
        max-width:340px;
        background:#111b2e;
        border:1px solid rgba(255,255,255,0.08);
        border-radius:20px;
        padding:24px 22px 18px 22px;
        box-shadow:0 18px 40px rgba(0,0,0,0.55);
        font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;
        color:#ffffff;
      ">
        <div style="font-size:19px;font-weight:700;letter-spacing:-0.2px;margin-bottom:10px;color:#f8fafc;">
          ${title}
        </div>
        <div style="font-size:14.5px;line-height:1.45;color:#cbd5e1;margin-bottom:22px;">
          ${message}
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button id="retuCustomAlertOkBtn" type="button" style="
            background:transparent;
            border:none;
            color:#38bdf8;
            font-size:15px;
            font-weight:600;
            padding:8px 14px;
            border-radius:10px;
            cursor:pointer;
          ">OK</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const closeModal = () => overlay.remove();
    document.getElementById('retuCustomAlertOkBtn').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
  }

  window.alert = function (msg) {
    const text = String(msg || '');
    if (text.toLowerCase().includes('profile colour') || text.toLowerCase().includes('profile color')) {
      showRetuAlertModal('Profile colour locked', text);
      return;
    }
    nativeAlert(msg);
  };
})();