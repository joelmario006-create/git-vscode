/* retu-local-feed.js — Matches each slide to its own real Cloudinary .mp4 file so channels never repeat */
(function () {
  const CLOUD_BASE = 'https://' + 'res' + '.' + 'cloudinary' + '.com/ofdzxqbj/video/upload/';

  // Extracts the exact .mp4 filename already attached to that slide (from src, source tag, or data attributes)
  function extractRealFilename(slide, video) {
    const candidates = [
      video.getAttribute('src'),
      video.currentSrc,
      video.dataset && video.dataset.src,
      video.dataset && video.dataset.url,
      slide && slide.dataset && slide.dataset.videoUrl,
      slide && slide.dataset && slide.dataset.src
    ];

    const sourceEl = video.querySelector('source');
    if (sourceEl) candidates.push(sourceEl.getAttribute('src'));

    for (const raw of candidates) {
      if (!raw) continue;
      const clean = raw.split('?')[0].split('#')[0];
      const match = clean.match(/([0-9a-zA-Z_-]+\.mp4)$/i);
      if (match) return match[1];
    }

    // Fallback: scan slide HTML for any .mp4 filename
    if (slide) {
      const htmlMatch = slide.innerHTML.match(/([0-9a-zA-Z_-]+\.mp4)/i);
      if (htmlMatch) return htmlMatch[1];
    }
    return null;
  }

  function hydrateEachChannelVideo() {
    const slides = Array.from(document.querySelectorAll('div.video-slide'));
    slides.forEach((slide, i) => {
      const video = slide.querySelector('video');
      if (!video || video.dataset.cloudinaryBound === 'true') return;

      const filename = extractRealFilename(slide, video);
      if (!filename) return;

      const targetUrl = CLOUD_BASE + filename;
      video.dataset.cloudinaryBound = 'true';
      video.setAttribute('src', targetUrl);
      video.src = targetUrl;
      video.setAttribute('playsinline', '');
      video.setAttribute('loop', '');
      video.load();

      if (i === 0) {
        video.play().catch(() => {
          video.muted = true;
          video.play().catch(() => {});
        });
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(hydrateEachChannelVideo, 400);
    setTimeout(hydrateEachChannelVideo, 1500);
  });

  const observer = new MutationObserver(() => hydrateEachChannelVideo());
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();