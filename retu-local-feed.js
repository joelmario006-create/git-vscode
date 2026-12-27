/* retu-local-feed.js — Shows ONLY your newest Cloudinary upload so you can inspect its exact framing */
(function () {
  const NEWEST_VIDEO_URL = 'https://' + 'res' + '.' + 'cloudinary' + '.com/ofdzxqbj/video/upload/1797965930885.mp4';

  function showOnlyNewestUpload() {
    const slides = Array.from(document.querySelectorAll('div.video-slide'));
    if (!slides.length) return;

    slides.forEach((slide, i) => {
      if (i > 0) {
        slide.style.display = 'none'; // Hide older slides while testing new upload framing
        return;
      }

      const video = slide.querySelector('video');
      if (!video || video.dataset.newestTested === 'true') return;

      video.dataset.newestTested = 'true';
      video.setAttribute('src', NEWEST_VIDEO_URL);
      video.src = NEWEST_VIDEO_URL;
      video.setAttribute('playsinline', '');
      video.setAttribute('loop', '');
      video.load();
      video.play().catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(showOnlyNewestUpload, 400);
    setTimeout(showOnlyNewestUpload, 1500);
  });

  const observer = new MutationObserver(() => showOnlyNewestUpload());
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();