import { supabaseClient } from "./script.js";

async function syncPageColorAvatar() {
    const avatarEl = document.getElementById("pageColorAvatar");
    if (!avatarEl) return;

    const params = new URLSearchParams(window.location.search);
    const { data: { session } } = await supabaseClient.auth.getSession();
    const targetUserId = params.get("id") || session?.user?.id;
    if (!targetUserId) return;

    const { data: profile } = await supabaseClient
        .from("profiles")
        .select("profile_color")
        .eq("id", targetUserId)
        .maybeSingle();

    if (profile?.profile_color) {
        avatarEl.style.setProperty("background", profile.profile_color, "important");
        avatarEl.style.setProperty("background-color", profile.profile_color, "important");
    }
}

document.addEventListener("DOMContentLoaded", syncPageColorAvatar);
// Also re-sync right after saving profile edits on user-page.html
setInterval(syncPageColorAvatar, 1200);