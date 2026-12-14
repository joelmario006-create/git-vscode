import { supabaseClient } from "./script.js";

async function initActiveToday() {
    // 1. Update current signed-in user's last_active_at timestamp
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (user) {
        await supabaseClient
            .from("profiles")
            .update({ last_active_at: new Date().toISOString() })
            .eq("id", user.id);
    }

    // 2. Fetch ONLY profiles active within the last 6 hours (6h 1m ago drops off)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
    const { data: activeUsers, error } = await supabaseClient
        .from("profiles")
        .select("id, username, display_name, profile_color, avatar_url, last_active_at")
        .gte("last_active_at", sixHoursAgo)
        .order("last_active_at", { ascending: false })
        .limit(20);

    if (error) return;
    const users = activeUsers || [];

    // 3. Build top-right "Active today" pill & dropdown card
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "position: fixed; top: 14px; right: 14px; z-index: 999; font-family: Arial, sans-serif;";

    const pillBtn = document.createElement("button");
    pillBtn.type = "button";
    pillBtn.style.cssText = [
        "display: inline-flex",
        "align-items: center",
        "gap: 7px",
        "background: rgba(8, 15, 35, 0.88)",
        "border: 1px solid rgba(255, 255, 255, 0.18)",
        "color: #ffffff",
        "padding: 7px 12px",
        "border-radius: 999px",
        "font-size: 13px",
        "font-weight: 700",
        "cursor: pointer",
        "backdrop-filter: blur(8px)",
        "box-shadow: 0 4px 16px rgba(0,0,0,0.55)"
    ].join("; ");

    pillBtn.innerHTML = `
        <span style="width: 8px; height: 8px; border-radius: 50%; background: #22c55e; display: inline-block;"></span>
        <span>Active today</span>
        <span class="active-chevron" style="font-size: 10px; opacity: 0.85; display: none;">▲</span>
    `;

    const dropdown = document.createElement("div");
    dropdown.style.cssText = [
        "display: none",
        "margin-top: 8px",
        "width: 225px",
        "background: rgba(8, 15, 35, 0.94)",
        "border: 1px solid rgba(255, 255, 255, 0.16)",
        "border-radius: 14px",
        "padding: 12px",
        "color: #ffffff",
        "backdrop-filter: blur(10px)",
        "box-shadow: 0 10px 28px rgba(0,0,0,0.75)"
    ].join("; ");

    const listHtml = users.length > 0
        ? users.map((u) => {
            const name = u.username || u.display_name || "creator";
            const color = u.profile_color || "#007AFF";
            const avatar = u.avatar_url
                ? `<img src="${u.avatar_url}" style="width: 34px; height: 34px; border-radius: 50%; object-fit: cover;">`
                : `<div style="width: 34px; height: 34px; border-radius: 50%; background: ${color};"></div>`;

            return `
                <a href="user-page.html?id=${u.id}" style="display: flex; align-items: center; gap: 10px; text-decoration: none; color: #ffffff; padding: 6px 4px; border-radius: 10px;">
                    <div style="position: relative; flex-shrink: 0;">
                        ${avatar}
                        <span style="position: absolute; right: 0; bottom: 0; width: 9px; height: 9px; border-radius: 50%; background: #22c55e; border: 2px solid #080f23;"></span>
                    </div>
                    <div style="min-width: 0;">
                        <div style="font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${name}</div>
                        <div style="font-size: 11px; color: #94a3b8;">Active recently</div>
                    </div>
                </a>
            `;
        }).join("")
        : `<div style="font-size: 12px; color: #94a3b8;">No one active in the last 6h</div>`;

    dropdown.innerHTML = `
        <div style="font-size: 12px; font-weight: 700; color: #cbd5e1; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid rgba(255,255,255,0.1);">
            ${users.length} active recently
        </div>
        <div style="display: flex; flex-direction: column; gap: 4px; max-height: 220px; overflow-y: auto;">
            ${listHtml}
        </div>
    `;

    const chevron = pillBtn.querySelector(".active-chevron");
    pillBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = dropdown.style.display === "block";
        dropdown.style.display = isOpen ? "none" : "block";
        chevron.style.display = isOpen ? "none" : "inline";
    });

    document.addEventListener("click", () => {
        dropdown.style.display = "none";
        chevron.style.display = "none";
    });

    wrapper.appendChild(pillBtn);
    wrapper.appendChild(dropdown);
    document.body.appendChild(wrapper);
}

document.addEventListener("DOMContentLoaded", initActiveToday);