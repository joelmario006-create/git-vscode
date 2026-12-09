let lastSaveTapTime = 0;

function showSaveToast(message) {
    const existing = document.getElementById("retuSaveToast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.id = "retuSaveToast";
    toast.textContent = message;
    toast.style.cssText = [
        "position: fixed",
        "top: 56px",
        "left: 50%",
        "transform: translateX(-50%)",
        "background: rgba(4, 16, 43, 0.96)",
        "border: 1px solid rgba(255, 255, 255, 0.25)",
        "color: #ffffff",
        "padding: 9px 16px",
        "border-radius: 999px",
        "font-family: Arial, sans-serif",
        "font-size: 13px",
        "font-weight: 700",
        "box-shadow: 0 10px 25px rgba(0, 0, 0, 0.85)",
        "z-index: 10002",
        "white-space: nowrap"
    ].join(";");

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2600);
}

async function handleSaveTap(e) {
    const saveBtn = e.target.closest(".mobile-action-stack .feed-save-btn");
    if (!saveBtn) return;

    if (e.type === "click" && Date.now() - lastSaveTapTime < 350) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
    }

    if (e.type !== "pointerup" && e.type !== "click") return;

    e.preventDefault();
    e.stopImmediatePropagation();
    lastSaveTapTime = Date.now();

    if (saveBtn.dataset.saving === "true") return;
    saveBtn.dataset.saving = "true";

    const label = saveBtn.querySelector(".save-label");
    const slide = saveBtn.closest(".video-slide");
    const vidEl = slide?.querySelector("video");
    const videoUrl = saveBtn.dataset.videoUrl || vidEl?.getAttribute("src") || vidEl?.currentSrc;

    if (label) label.textContent = "Saving...";

    try {
        if (!videoUrl) throw new Error("No video URL");

        const response = await fetch(videoUrl);
        if (!response.ok) throw new Error("Fetch failed");

        const blob = await response.blob();
        const fileName = `retu-${Date.now()}.mp4`;
        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = fileName;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();

        setTimeout(() => {
            link.remove();
            URL.revokeObjectURL(blobUrl);
        }, 2000);

        if (label) label.textContent = "Saved";
        showSaveToast("Saved to device!");
    } catch {
        // Direct link fallback if CORS blocks blob fetch
        if (videoUrl) {
            const link = document.createElement("a");
            link.href = videoUrl;
            link.download = `retu-${Date.now()}.mp4`;
            link.target = "_blank";
            document.body.appendChild(link);
            link.click();
            link.remove();
        }
        if (label) label.textContent = "Saved";
        showSaveToast("Saved!");
    } finally {
        saveBtn.dataset.saving = "false";
        setTimeout(() => {
            if (label) label.textContent = "Save";
        }, 2200);
    }
}

document.addEventListener("pointerup", handleSaveTap, true);
document.addEventListener("click", handleSaveTap, true);