function showReportConfirmNote(onConfirm) {
    const existing = document.getElementById("retuReportConfirmOverlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "retuReportConfirmOverlay";
    overlay.style.cssText = [
        "position: fixed",
        "inset: 0",
        "background: rgba(0, 0, 0, 0.72)",
        "backdrop-filter: blur(6px)",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "padding: 20px",
        "z-index: 10000"
    ].join(";");

    const card = document.createElement("div");
    card.style.cssText = [
        "width: min(88vw, 320px)",
        "background: #04102b",
        "border: 1px solid rgba(255, 255, 255, 0.2)",
        "border-radius: 16px",
        "padding: 18px 16px",
        "color: #ffffff",
        "font-family: Arial, sans-serif",
        "text-align: center",
        "box-shadow: 0 16px 36px rgba(0, 0, 0, 0.85)"
    ].join(";");

    card.innerHTML = `
        <p style="margin: 0 0 14px; font-size: 14px; font-weight: 700; line-height: 1.4; color: #f8fafc;">
            Did you click on the Report to inform us?
        </p>
        <div style="display: flex; align-items: center; gap: 8px;">
            <button type="button" id="retuReportCancelBtn" style="flex: 1; padding: 9px 12px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.08); color: #e2e8f0; font-size: 13px; font-weight: 700; cursor: pointer;">
                Cancel
            </button>
            <button type="button" id="retuReportYesBtn" style="flex: 1; padding: 9px 12px; border-radius: 10px; border: none; background: #ef4444; color: #ffffff; font-size: 13px; font-weight: 700; cursor: pointer;">
                Yes, Inform
            </button>
        </div>
    `;

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    card.querySelector("#retuReportCancelBtn").addEventListener("click", (e) => {
        e.stopPropagation();
        overlay.remove();
    });

    card.querySelector("#retuReportYesBtn").addEventListener("click", (e) => {
        e.stopPropagation();
        overlay.remove();
        onConfirm();
    });

    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.remove();
    });
}

document.addEventListener("pointerup", (e) => {
    const stack = e.target.closest(".mobile-action-stack");
    if (!stack) return;

    // 1. Toggle Three Horizontal Dots (•••)
    const dotsBtn = e.target.closest(".feed-more-dots-btn");
    if (dotsBtn) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const menu = dotsBtn.parentElement?.querySelector(".feed-more-menu");
        if (menu) {
            const isOpen = menu.style.display === "block";
            document.querySelectorAll(".feed-more-menu").forEach((m) => { m.style.display = "none"; });
            menu.style.display = isOpen ? "none" : "block";
        }
        return;
    }

    // 2. Report Button inside ••• menu -> opens confirmation note
    const reportBtn = e.target.closest(".feed-report-btn");
    if (reportBtn) {
        e.preventDefault();
        e.stopImmediatePropagation();

        const menu = reportBtn.closest(".feed-more-menu");
        if (menu) menu.style.display = "none";

        showReportConfirmNote(() => {
            const label = reportBtn.querySelector(".report-label");
            if (label) label.textContent = "Reported";
            reportBtn.disabled = true;
        });
    }
}, true);