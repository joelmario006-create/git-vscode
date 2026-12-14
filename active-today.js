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

    // 3. Build compact top-right "Active today" pill & dropdown card
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "position: fixed; top: 12px; right: 10px; z-index: 999; font-family: Arial, sans-serif; display: flex; flex-direction: column; align-items: flex-end;";

    const pillBtn = document.createElement("button");
    pillBtn.type = "button";
    pillBtn.style.cssText = [
        "display: inline-flex",
        "align-items: center",
        "gap: 5px",
        "background: rgba(8, 15, 35, 0.90)",
        "border: 1px solid rgba(255, 255, 255, 0.18)",
        "color: #ffffff",
        "padding: 5px 10px",
        "border-radius: 999px",
        "font-size: 11px",
        "font-weight: 700",
        "white-space: nowrap",
        "cursor: pointer",
        "backdrop-filter: blur(8px)",
        "box-shadow: 0 4px 14px rgba(0,0,0,0.55)"
    ].join("; ");

    pillBtn.innerHTML = `
        <span style="width: 7px; height: 7px; border-radius: 50%; background: #22c55e; display: inline-block; flex-shrink: 0;"></span>
        <span>Active today</span>
        <span class="active-chevron" style="font-size: 9px; opacity: 0.85; display: none;">▲</span>
    `;

    const dropdown = document.createElement("div");
    dropdown.style.cssText = [
        "display: none",
        "margin-top: 6px",
        "width: 176px",
        "background: rgba(8, 15, 35, 0.95)",
        "border: 1px solid rgba(255, 255, 255, 0.16)",
        "border-radius: 12px",
        "padding: 9px 10px",
        "color: #ffffff",
        "backdrop-filter: blur(10px)",
        "box-shadow: 0 10px 26px rgba(0,0,0,0.78)"
    ].join("; ");

    const listHtml = users.length > 0
        ? users.map((u) => {
            const name = u.username || u.display_name || "creator";
            const color = u.profile_color || "#007AFF";
            const avatar = u.avatar_url
                ? `<img src="${u.avatar_url}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover;">`
                : `<div style="width: 28px; height: 28px; border-radius: 50%; background: ${color};"></div>`;

            return `
                <a href="user-page.html?id=${u.id}" style="display: flex; align-items: center; gap: 8px; text-decoration: none; color: #ffffff; padding: 5px 2px; border-radius: 8px;">
                    <div style="position: relative; flex-shrink: 0;">
                        ${avatar}
                        <span style="position: absolute; right: 0; bottom: 0; width: 8px; height: 8px; border-radius: 50%; background: #22c55e; border: 1.5px solid #080f23;"></span>
                    </div>
                    <div style="min-width: 0;">
                        <div style="font-size: 12px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${name}</div>
                        <div style="font-size: 10px; color: #94a3b8;">Active recently</div>
                    </div>
                </a>
            `;
        }).join("")
        : `<div style="font-size: 11px; color: #94a3b8;">No one active in last 6h</div>`;

    dropdown.innerHTML = `
        <div style="font-size: 11px; font-weight: 700; color: #cbd5e1; margin-bottom: 6px; padding-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.1);">
            ${users.length} active recently
        </div>
        <div style="display: flex; flex-direction: column; gap: 3px; max-height: 190px; overflow-y: auto;">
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