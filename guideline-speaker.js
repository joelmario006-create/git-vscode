const ALEX_AUDIO_SRC = "./alex-guidelines.mp3";

function initGuidelineSpeaker() {
    const speakerBtn = Array.from(document.querySelectorAll("button, div, span")).find((el) => {
        const txt = (el.textContent || "").trim();
        return txt.startsWith("Speaker") && txt.length < 25;
    });

    if (!speakerBtn || speakerBtn.dataset.speakerWired) return;
    speakerBtn.dataset.speakerWired = "true";
    speakerBtn.style.cursor = "pointer";

    const alexAudio = new Audio(ALEX_AUDIO_SRC);
    alexAudio.preload = "auto";

    speakerBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Tap again while Alex is talking to pause & reset cleanly
        if (!alexAudio.paused) {
            alexAudio.pause();
            alexAudio.currentTime = 0;
            speakerBtn.style.opacity = "1";
            return;
        }

        alexAudio.currentTime = 0;
        alexAudio.play()
            .then(() => {
                speakerBtn.style.opacity = "0.7";
            })
            .catch(() => {
                alert("Please follow our strict Community Guidelines. Do not post any sexual, copyrighted, or abusive content on this platform. We are aiming for original and positive content.");
            });
    });

    alexAudio.addEventListener("ended", () => {
        speakerBtn.style.opacity = "1";
    });

    window.addEventListener("beforeunload", () => {
        alexAudio.pause();
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGuidelineSpeaker);
} else {
    initGuidelineSpeaker();
}