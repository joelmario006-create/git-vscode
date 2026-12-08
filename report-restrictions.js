import { supabaseClient } from "./script.js";

const MAX_REPORTS_PER_DAY = 3;

function showReportLimitToast(message) {
    const existing = document.getElementById("retuReportToast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.id = "retuReportToast";
    toast.textContent = message;
    toast.style.cssText = [
        "position: fixed",
        "top: 56px",
        "left: 50%",
        "transform: translateX(-50%)",
        "background: #dc2626",
        "border: 1px solid rgba(255, 255, 255, 0.25)",
        "color: #ffffff",
        "padding: 9px 16px",
        "border-radius: 999px",
        "font-family: Arial, sans-serif",
        "font-size: 13px",
        "font-weight: 700",
        "box-shadow: 0 10px 25px rgba(0, 0, 0, 0.85)",
        "z-index: 10002",
        "text-align: center",
        "max-width: 90vw"
    ].join(";");

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// Intercept "Yes, Inform" in capture phase before the report inserts into Supabase
document.addEventListener("click", async (e) => {
    const yesBtn = e.target.closest("#retuReportYesBtn");
    if (!yesBtn || yesBtn.dataset.limitChecked === "true") return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user;
    if (!user) {
        showReportLimitToast("Please sign in first to send a report.");
        return;
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error } = await supabaseClient
        .from("reports")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", twentyFourHoursAgo);

    if (!error && (count || 0) >= MAX_REPORTS_PER_DAY) {
        const overlay = document.getElementById("retuReportConfirmOverlay");
        if (overlay) overlay.remove();
        showReportLimitToast("Daily limit reached: you cannot report more than 3 videos per day.");
        return;
    }

    // Under the 3/day limit -> allow the normal report submission to run
    yesBtn.dataset.limitChecked = "true";
    yesBtn.click();
}, true);