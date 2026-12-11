import { supabaseClient } from "./script.js";

function wireCleanSignOut() {
    // Target the 4th icon button inside the top dropdown tray
    const signOutBtn = document.querySelector("#retuTopDropdownTray > div:first-child button:last-child");
    if (!signOutBtn || signOutBtn.dataset.signOutFixed === "true") return;

    signOutBtn.dataset.signOutFixed = "true";

    signOutBtn.addEventListener(
        "click",
        async (e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            try {
                await supabaseClient.auth.signOut({ scope: "global" });
            } catch (_) {}

            // Clear any cached Supabase auth tokens in localStorage/sessionStorage
            Object.keys(localStorage).forEach((key) => {
                if (key.startsWith("sb-") || key.includes("supabase")) {
                    localStorage.removeItem(key);
                }
            });
            sessionStorage.clear();

            // Redirect cleanly to the sign-in / landing page
            window.location.replace("index.html");
        },
        true // Capture phase so it overrides any '#' handler
    );
}

wireCleanSignOut();
setInterval(wireCleanSignOut, 400);