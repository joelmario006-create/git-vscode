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
        "background: rgba(4, 16, 43, 0.95)",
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

function triggerFileDownload(blob, filename) {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(blobUrl);
    }, 1500);
}

function drawRetuWatermark(ctx, width, height, creatorHandle) {
    const padX = Math.max(14, Math.round(width * 0.03));
    const padY = Math.max(18, Math.round(height * 0.035));
    const fontSize = Math.max(15, Math.round(width * 0.034));

    ctx.save();
    ctx.font = `800 ${fontSize}px Arial, sans-serif`;
    const brandText = "Retu";
    const handleText = creatorHandle ? `  •  ${creatorHandle}` : "";
    const fullText = brandText + handleText;

    const textWidth = ctx.measureText(fullText).width;
    const badgeRadius = Math.round(fontSize * 0.55);
    const pillWidth = textWidth + badgeRadius * 2 + 26;
    const pillHeight = Math.round(fontSize * 1.9);

    const x = width - pillWidth - padX;
    const y = height - pillHeight - padY;

    // Translucent dark navy pill background
    ctx.fillStyle = "rgba(4, 16, 43, 0.72)";
    ctx.beginPath();
    ctx.roundRect(x, y, pillWidth, pillHeight, pillHeight / 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Signature Retu blue circle dot inside pill
    const circleX = x + 12 + badgeRadius;
    const circleY = y + pillHeight / 2;
    ctx.fillStyle = "#007AFF";
    ctx.beginPath();
    ctx.arc(circleX, circleY, badgeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crisp white "Retu • @username" text
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(fullText, circleX + badgeRadius + 8, circleY + 1);
    ctx.restore();
}

async function renderWatermarkedVideoBlob(videoUrl, creatorHandle) {
    return new Promise((resolve, reject) => {
        const tempVid = document.createElement("video");
        tempVid.crossOrigin = "anonymous";
        tempVid.src = videoUrl;
        tempVid.playsInline = true;
        tempVid.muted = false;
        tempVid.volume = 1.0;

        tempVid.addEventListener("error", () => reject(new Error("Video load error")), { once: true });

        tempVid.addEventListener("loadedmetadata", () => {
            const width = tempVid.videoWidth || 720;
            const height = tempVid.videoHeight || 1280;

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");

            if (!ctx || typeof canvas.captureStream !== "function") {
                reject(new Error("Canvas captureStream unsupported"));
                return;
            }

            const canvasStream = canvas.captureStream(30);
            let combinedStream = canvasStream;

            // Attach original video audio track if supported by browser
            try {
                const vidStream = tempVid.captureStream ? tempVid.captureStream() : (tempVid.mozCaptureStream ? tempVid.mozCaptureStream() : null);
                if (vidStream && vidStream.getAudioTracks().length > 0) {
                    combinedStream = new MediaStream([
                        ...canvasStream.getVideoTracks(),
                        ...vidStream.getAudioTracks()
                    ]);
                }
            } catch {
                // Continue with video track if audio capture is restricted
            }

            const mimeTypes = [
                "video/mp4;codecs=avc1",
                "video/mp4",
                "video/webm;codecs=vp9,opus",
                "video/webm"
            ];
            const chosenMime = mimeTypes.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";

            let recorder;
            try {
                recorder = chosenMime ? new MediaRecorder(combinedStream, { mimeType: chosenMime }) : new MediaRecorder(combinedStream);
            } catch (err) {
                reject(err);
                return;
            }

            const chunks = [];
            recorder.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) chunks.push(ev.data);
            };

            recorder.onstop = () => {
                const outType = chosenMime.includes("mp4") ? "video/mp4" : "video/webm";
                const ext = outType === "video/mp4" ? "mp4" : "webm";
                resolve({ blob: new Blob(chunks, { type: outType }), ext });
            };

            let rafId;
            function renderFrame() {
                if (tempVid.paused || tempVid.ended) return;
                ctx.drawImage(tempVid, 0, 0, width, height);
                drawRetuWatermark(ctx, width, height, creatorHandle);
                rafId = requestAnimationFrame(renderFrame);
            }

            tempVid.addEventListener("ended", () => {
                cancelAnimationFrame(rafId);
                if (recorder.state !== "inactive") recorder.stop();
            }, { once: true });

            recorder.start(250);
            tempVid.currentTime = 0;
            tempVid.play().then(() => {
                renderFrame();
            }).catch((err) => {
                cancelAnimationFrame(rafId);
                if (recorder.state !== "inactive") recorder.stop();
                reject(err);
            });
        }, { once: true });
    });
}

async function handleSaveTap(e) {
    const saveBtn = e.target.closest(".mobile-action-stack .feed-save-btn");
    if (!saveBtn) return;

    // Swallow trailing synthetic click on Android after pointerup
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

    // Grab creator handle from the slide if displayed
    const rawUserText = slide?.querySelector("a[href*='user-page'], .creator-name, span, strong")?.textContent?.trim() || "";
    const creatorHandle = rawUserText && rawUserText.length <= 28 ? (rawUserText.startsWith("@") ? rawUserText : `@${rawUserText}`) : "";

    if (label) label.textContent = "Saving...";
    showSaveToast("Adding Retu watermark & saving...");

    try {
        if (!videoUrl) throw new Error("No video URL found");

        // 1. Render watermarked video with Retu pill + creator handle
        const { blob, ext } = await renderWatermarkedVideoBlob(videoUrl, creatorHandle);
        triggerFileDownload(blob, `retu-${Date.now()}.${ext}`);

        if (label) label.textContent = "Saved";
        showSaveToast("Saved with Retu watermark!");
    } catch {
        // 2. Clean fallback download if device/CORS restricts canvas recording
        try {
            if (videoUrl) {
                const res = await fetch(videoUrl);
                const blob = await res.blob();
                triggerFileDownload(blob, `retu-${Date.now()}.mp4`);
            }
            if (label) label.textContent = "Saved";
            showSaveToast("Saved to device!");
        } catch {
            if (videoUrl) window.open(videoUrl, "_blank");
            if (label) label.textContent = "Saved";
        }
    } finally {
        saveBtn.dataset.saving = "false";
        setTimeout(() => {
            if (label) label.textContent = "Save";
        }, 2500);
    }
}

document.addEventListener("pointerup", handleSaveTap, true);
document.addEventListener("click", handleSaveTap, true);