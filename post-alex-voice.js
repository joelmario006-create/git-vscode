const alexAudio = new Audio("alex-guidelines.mp3");
alexAudio.preload = "auto";

document.addEventListener("click", (e) => {
    const speakerBtn = e.target.closest("#speakerBtn, #guidelinesSpeakerBtn, [data-speaker-btn], button[title*='Listen' i], button[aria-label*='Listen' i], button[title*='Guidelines' i]");
    if (!speakerBtn) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    if (alexAudio.paused) {
        alexAudio.currentTime = 0;
        alexAudio.play().catch((err) => {
            alert("Could not play Alex audio: " + err.message);
        });
        speakerBtn.style.outline = "2px solid #3b82f6";
    } else {
        alexAudio.pause();
        alexAudio.currentTime = 0;
        speakerBtn.style.outline = "none";
    }
}, true);

alexAudio.addEventListener("ended", () => {
    document.querySelectorAll("#speakerBtn, #guidelinesSpeakerBtn, [data-speaker-btn], button[title*='Listen' i], button[aria-label*='Listen' i]").forEach((btn) => {
        btn.style.outline = "none";
    });
});