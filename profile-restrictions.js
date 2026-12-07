import { supabaseClient } from "./script.js";

// TEST MODE: 5 minutes (change to 30 * 24 * 60 * 60 * 1000 after testing!)
const COOLDOWN_MS = 5 * 60 * 1000;

function getRemainingMinutes(lastUpdatedIso) {
    if (!lastUpdatedIso) return 0;
    const elapsed = Date.now() - new Date(lastUpdatedIso).getTime();
    if (elapsed >= COOLDOWN_MS) return 0;
    return Math.ceil((COOLDOWN_MS - elapsed) / (60 * 1000));
}

async function initProfileRestrictions() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user;
    if (!user) return;

    const { data: profile } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    const usernameInput = document.querySelector("#username, #usernameInput, input[name='username'], input[placeholder*='username' i]");
    const nameInput = document.querySelector("#displayName, #nameInput, #fullName, input[name='name'], input[name='display_name'], input[placeholder*='name' i]:not([placeholder*='username' i])");

    // 1. Strict character limits (< 20 username, < 15 name)
    if (usernameInput) {
        usernameInput.maxLength = 19;
        usernameInput.addEventListener("input", () => {
            if (usernameInput.value.length >= 20) {
                usernameInput.value = usernameInput.value.slice(0, 19);
            }
        });
    }

    if (nameInput) {
        nameInput.maxLength = 14;
        nameInput.addEventListener("input", () => {
            if (nameInput.value.length >= 15) {
                nameInput.value = nameInput.value.slice(0, 14);
            }
        });
    }

    const origUsername = (profile?.username || "").trim();
    const origName = (profile?.display_name || "").trim();
    const origColor = (profile?.profile_color || "").trim().toUpperCase();

    const usernameMinsLeft = origUsername ? getRemainingMinutes(profile?.username_updated_at) : 0;
    const nameMinsLeft = origName ? getRemainingMinutes(profile?.name_updated_at) : 0;
    const colorMinsLeft = origColor ? getRemainingMinutes(profile?.color_updated_at) : 0;

    if (usernameInput && usernameMinsLeft > 0) {
        usernameInput.readOnly = true;
        usernameInput.style.opacity = "0.65";
    }
    if (nameInput && nameMinsLeft > 0) {
        nameInput.readOnly = true;
        nameInput.style.opacity = "0.65";
    }

    // Track clicked .color-dot & block clicking a different colour during cooldown
    let pickedColor = origColor;
    document.querySelectorAll(".color-dot").forEach((dot) => {
        dot.addEventListener("click", (e) => {
            const dotColor = (dot.dataset.color || "").trim().toUpperCase();
            if (origColor && dotColor && dotColor !== origColor && colorMinsLeft > 0) {
                e.preventDefault();
                e.stopImmediatePropagation();
                alert(`You already chose your profile colour. You can change it again in ${colorMinsLeft} minute(s).`);
                return;
            }
            pickedColor = dotColor;
        }, true);
    });

    // Intercept #saveProfileBtn in capture phase
    const saveBtn = document.getElementById("saveProfileBtn");
    if (saveBtn) {
        saveBtn.addEventListener("click", async (e) => {
            const newUsername = (usernameInput?.value || "").trim();
            const newName = (nameInput?.value || "").trim();

            if (newUsername.length >= 20) {
                e.preventDefault();
                e.stopImmediatePropagation();
                alert("Username must be below 20 letters (maximum 19 characters).");
                return;
            }
            if (newName.length >= 15) {
                e.preventDefault();
                e.stopImmediatePropagation();
                alert("Name must be below 15 letters (maximum 14 characters).");
                return;
            }

            if (origUsername && newUsername && newUsername !== origUsername && usernameMinsLeft > 0) {
                e.preventDefault();
                e.stopImmediatePropagation();
                alert(`You already chose your username. You can change it again in ${usernameMinsLeft} minute(s).`);
                if (usernameInput) usernameInput.value = origUsername;
                return;
            }

            if (origName && newName && newName !== origName && nameMinsLeft > 0) {
                e.preventDefault();
                e.stopImmediatePropagation();
                alert(`You already chose your name. You can change it again in ${nameMinsLeft} minute(s).`);
                if (nameInput) nameInput.value = origName;
                return;
            }

            if (origColor && pickedColor && pickedColor !== origColor && colorMinsLeft > 0) {
                e.preventDefault();
                e.stopImmediatePropagation();
                alert(`You already chose your profile colour. You can change it again in ${colorMinsLeft} minute(s).`);
                return;
            }

            // Record timestamps so the 5-minute lock starts immediately on save
            const updates = {};
            const nowIso = new Date().toISOString();
            if (newUsername && newUsername !== origUsername) updates.username_updated_at = nowIso;
            if (newName && newName !== origName) updates.name_updated_at = nowIso;
            if (pickedColor && pickedColor !== origColor) updates.color_updated_at = nowIso;

            if (Object.keys(updates).length > 0) {
                await supabaseClient.from("profiles").update(updates).eq("id", user.id);
            }
        }, true);
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initProfileRestrictions);
} else {
    initProfileRestrictions();
}