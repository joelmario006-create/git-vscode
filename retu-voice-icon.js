/* retu-voice-icon.js — Renders Retu's custom Voice Comments icon on the feed */
(function () {
  function injectVoiceFeatureIcon() {
    if (document.getElementById('retuVoiceFeatureBtn')) return;

    const btn = document.createElement('button');
    btn.id = 'retuVoiceFeatureBtn';
    btn.className = 'retu-voice-icon-wrap';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Voice Comments');

    btn.innerHTML = `
      <svg class="retu-voice-icon-svg" viewBox="0 0 120 120" fill="none" xmlns="http://w3.org">
        <defs>
          <!-- 3D metallic silver shading matching your reference icon -->
          <linearGradient id="retuSilverCurve" x1="20" y1="15" x2="100" y2="105" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f1f5f9"/>
            <stop offset="45%" stop-color="#94a3b8"/>
            <stop offset="75%" stop-color="#475569"/>
            <stop offset="100%" stop-color="#cbd5e1"/>
          </linearGradient>
          <linearGradient id="retuSilverBar" x1="60" y1="40" x2="60" y2="76" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#64748b"/>
          </linearGradient>
        </defs>

        <!-- S-Curve Body (Top sweeps right, curves left in middle, bottom sweeps left) -->
        <path
          d="M 84 26 L 56 26 C 34 26 28 56 54 58 L 66 58 C 92 60 86 92 64 92 L 36 92"
          stroke="url(#retuSilverCurve)"
          stroke-width="13"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Top-Right Arrowhead -->
        <path
          d="M 73 14 L 91 26 L 73 38"
          stroke="url(#retuSilverCurve)"
          stroke-width="13"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Bottom-Left Arrowhead -->
        <path
          d="M 47 80 L 29 92 L 47 104"
          stroke="url(#retuSilverCurve)"
          stroke-width="13"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- 3 Rounded Soundwave Bars Inside the Curve -->
        <rect x="44" y="45" width="7.5" height="17" rx="3.75" fill="url(#retuSilverBar)"/>
        <rect x="56.25" y="39" width="7.5" height="27" rx="3.75" fill="url(#retuSilverBar)"/>
        <rect x="68.5" y="45" width="7.5" height="17" rx="3.75" fill="url(#retuSilverBar)"/>
      </svg>
      <span class="retu-voice-icon-count" id="retuVoiceIconCount">0</span>
    `;

    document.body.appendChild(btn);
  }

  window.addEventListener('DOMContentLoaded', injectVoiceFeatureIcon);
})();