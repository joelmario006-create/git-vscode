import { supabaseClient } from "./script.js";

function isAndroidTablet() {
    const ua = navigator.userAgent || "";
    const isAndroid = /Android/i.test(ua);
    const minSide = Math.min(window.innerWidth, window.innerHeight);
    return isAndroid && minSide >= 600;
}

if (isAndroidTablet()) {
    function wireCleanSignOut() {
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

                Object.keys(localStorage).forEach((key) => {
                    if (key.startsWith("sb-") || key.includes("supabase")) {
                        localStorage.removeItem(key);
                    }
                });
                sessionStorage.clear();

                window.location.replace("index.html");
            },
            true
        );
    }

    wireCleanSignOut();
    setInterval(wireCleanSignOut, 400);
}