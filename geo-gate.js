(async function checkRegionAccess() {
    const ALLOWED_COUNTRIES = ["GY", "TT"]; // Guyana & Trinidad and Tobago
    try {
        const res = await fetch("https://ipapi.co/json/", { cache: "no-store" });
        const data = await res.json();
        const country = ((data && data.country_code) || "").toUpperCase();

        if (country && !ALLOWED_COUNTRIES.includes(country)) {
            document.documentElement.innerHTML = `
                <body style="margin:0;height:100vh;background:#04102b;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font-family:Arial,sans-serif;padding:24px;">
                    <div style="max-width:360px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.18);border-radius:20px;padding:28px 22px;">
                        <h2 style="margin:0 0 12px;font-size:22px;">Retu Early Access</h2>
                        <p style="margin:0;font-size:15px;line-height:1.5;color:rgba(255,255,255,0.85);">
                            Retu Early Access is currently open exclusively to <strong>Guyana 🇬🇾</strong> and <strong>Trinidad & Tobago 🇹🇹</strong>. More Caribbean countries unlocking soon!
                        </p>
                    </div>
                </body>
            `;
        }
    } catch (_) {
        // Allow access if network check fails so local Guyana/Trinidad users are never blocked
    }
})();