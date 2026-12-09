const RETU_LOGO_SRC = "retu-logo.png"; // Update if your Retu logo filename differs

function loadLogoImage(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

function drawMovingRetuWatermark(ctx, width, height, elapsedSec, logoImg, creatorHandle) {
    const scale = Math.max(0.7, width / 720);
    const boxW = Math.round(135 * scale);
    const boxH = Math.round(115 * scale);
    const marginX = Math.round(22 * scale);
    const marginY = Math.round(36 * scale);

    // Switches corners smoothly every 3.5 seconds with a gentle vertical float
    const phase = Math.floor(elapsedSec / 3.5) % 2;
    const bobOffset = Math.sin(elapsedSec * 2.8) * (6 * scale);

    const x = phase === 0 ? marginX : (width - boxW - marginX);
    const y = (phase === 0 ? (height - boxH - marginY) : marginY) + bobOffset;

    ctx.save();
    ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
    ctx.shadowBlur = Math.round(18 * scale);

    if (logoImg) {
        ctx.drawImage(logoImg, x, y, boxW, boxH);
    } else {
        const iconSize = Math.round(64 * scale);
        const ix = x + (boxW - iconSize) / 2;
        const iy = y + Math.round(6 * scale);

        const grad = ctx.createLinearGradient(ix, iy, ix + iconSize, iy + iconSize);
        grad.addColorStop(0, "#e0f2fe");
        grad.addColorStop(0.5, "#38bdf8");
        grad.addColorStop(1, "#0284c7");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(ix, iy, iconSize, iconSize * 0.42, 10 * scale);
        ctx.roundRect(ix, iy, iconSize * 0.36, iconSize, 10 * scale);
        ctx.fill();

        ctx.font = `italic 800 ${Math.round(30 * scale)}px Georgia, serif`;
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText("Retu", x + boxW / 2, iy + iconSize + Math.round(28 * scale));
    }

    if (creatorHandle) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
        ctx.font = `700 ${Math.round(15 * scale)}px Arial, sans-serif`;
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.textAlign = "center";
        ctx.fillText(creatorHandle, x + boxW / 2, y + boxH + Math.round(14 * scale));
    }
    ctx.restore();
}

export async function encodeVideoWithMovingWatermark(blobUrl, creatorHandle = "") {
    const logoImg = await loadLogoImage(RETU_LOGO_SRC);

    return new Promise((resolve, reject) => {
        const tempVid = document.createElement("video");
        tempVid.src = blobUrl;
        tempVid.playsInline = true;
        tempVid.muted = true; // Required so Android Chrome & iPad Safari allow instant playback

        const safetyTimeout = setTimeout(() => reject(new Error("Render timeout")), 25000);

        tempVid.addEventListener("error", () => {
            clearTimeout(safetyTimeout);
            reject(new Error("Video decode error"));
        }, { once: true });

        tempVid.addEventListener("loadedmetadata", () => {
            const width = tempVid.videoWidth || 720;
            const height = tempVid.videoHeight || 1280;

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");

            if (!ctx || typeof canvas.captureStream !== "function" || !window.MediaRecorder) {
                clearTimeout(safetyTimeout);
                reject(new Error("Canvas recording unsupported"));
                return;
            }

            const stream = canvas.captureStream(30);
            const mimeTypes = ["video/mp4", "video/webm;codecs=vp9", "video/webm"];
            const mimeType = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || "";
            const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

            const chunks = [];
            recorder.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) chunks.push(ev.data);
            };

            recorder.onstop = () => {
                clearTimeout(safetyTimeout);
                const outMime = mimeType.includes("mp4") ? "video/mp4" : "video/webm";
                const ext = outMime === "video/mp4" ? "mp4" : "webm";
                resolve({ blob: new Blob(chunks, { type: outMime }), mime: outMime, ext });
            };

            let rafId;
            function drawLoop() {
                if (tempVid.paused || tempVid.ended) return;
                ctx.drawImage(tempVid, 0, 0, width, height);
                drawMovingRetuWatermark(ctx, width, height, tempVid.currentTime, logoImg, creatorHandle);
                rafId = requestAnimationFrame(drawLoop);
            }

            tempVid.addEventListener("ended", () => {
                cancelAnimationFrame(rafId);
                if (recorder.state !== "inactive") recorder.stop();
            }, { once: true });

            recorder.start(200);
            tempVid.currentTime = 0;
            tempVid.play().then(drawLoop).catch((err) => {
                clearTimeout(safetyTimeout);
                cancelAnimationFrame(rafId);
                if (recorder.state !== "inactive") recorder.stop();
                reject(err);
            });
        }, { once: true });
    });
}