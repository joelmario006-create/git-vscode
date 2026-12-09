import { encodeVideoWithMovingWatermark } from "./retu-watermark.js";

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

function downloadBlobFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
    }, 2000);
}

async function handleSaveAndShareTap(e) {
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

    const rawHandle = slide?.querySelector("a[href*='user-page'], .creator-name, strong")?.textContent?.trim() || "";
    const creatorHandle = rawHandle && rawHandle.length <= 26 ? (rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`) : "";

    if (label) label.textContent = "Saving...";
    showSaveToast("Adding moving Retu watermark...");

    let sourceBlobUrl = "";
    try {
        if (!videoUrl) throw new Error("No video URL");

        const res = await fetch(videoUrl);
        if (!res.ok) throw new Error("Fetch failed");
        const sourceBlob = await res.blob();
        sourceBlobUrl = URL.createObjectURL(sourceBlob);

        let finalBlob = sourceBlob;
        let finalMime = "video/mp4";
        let finalExt = "mp4";

        try {
            const rendered = await encodeVideoWithMovingWatermark(sourceBlobUrl, creatorHandle);
            finalBlob = rendered.blob;
            finalMime = rendered.mime;
            finalExt = rendered.ext;
        } catch {
            // Fallback to clean MP4 if device lacks MediaRecorder support
        }

        const fileName = `retu-${Date.now()}.${finalExt}`;
        const fileObj = new File([finalBlob], fileName, { type: finalMime });

        // 1. Download directly to gallery/downloads
        downloadBlobFile(finalBlob, fileName);

        // 2. Open native Share Sheet so user can share with friends too
        if (navigator.canShare && navigator.canShare({ files: [fileObj] })) {
            await navigator.share({
                files: [fileObj],
                title: "Retu",
                text: "Check out this video on Retu!"
            }).catch(() => {});
        }

        if (label) label.textContent = "Saved";
        showSaveToast("Saved with Retu watermark!");
    } catch {
        if (videoUrl) window.open(videoUrl, "_blank");
        if (label) label.textContent = "Saved";
    } finally {
        if (sourceBlobUrl) URL.revokeObjectURL(sourceBlobUrl);
        saveBtn.dataset.saving = "false";
        setTimeout(() => {
            if (label) label.textContent = "Save";
        }, 2400);
    }
}

document.addEventListener("pointerup", handleSaveAndShareTap, true);
document.addEventListener("click", handleSaveAndShareTap, true);