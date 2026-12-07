const GUIDELINE_TEXT = "Please follow our strict Community Guidelines. Do not post any sexual, copyrighted, or abusive content on this platform. We are aiming for original and positive content.";
const ALEX_AUDIO_SRC = "./alex-guidelines.mp3";

function speakWithBrowserVoice(speakerBtn) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(GUIDELINE_TEXT);
    utter.lang = "en-US";
    utter.rate = 0.96;
    utter.onstart = () => { speakerBtn.style.opacity = "0.7"; };
    utter.onend = () => { speakerBtn.style.opacity = "1"; };
    utter.onerror = () => { speakerBtn.style.opacity = "1"; };
    window.speechSynthesis.speak(utter);
}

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

        // Stop if currently playing Alex MP3 or browser voice
        if (!alexAudio.paused) {
            alexAudio.pause();
            alexAudio.currentTime = 0;
            speakerBtn.style.opacity = "1";
            return;
        }
        if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            speakerBtn.style.opacity = "1";
            return;
        }

        alexAudio.currentTime = 0;
        alexAudio.play()
            .then(() => {
                speakerBtn.style.opacity = "0.7";
            })
            .catch(() => {
                // Plays spoken audio aloud immediately even before alex-guidelines.mp3 is added
                speakWithBrowserVoice(speakerBtn);
            });
    });

    alexAudio.addEventListener("ended", () => {
        speakerBtn.style.opacity = "1";
    });

    window.addEventListener("beforeunload", () => {
        alexAudio.pause();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGuidelineSpeaker);
} else {
    initGuidelineSpeaker();
}