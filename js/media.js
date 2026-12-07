(() => {
  'use strict';

  // Retain the original external media URLs and their fallback behavior.
  function handleImageError(image) {
    if (image.dataset.fallbackSrc) {
      const fallback = image.dataset.fallbackSrc;
      delete image.dataset.fallbackSrc;
      image.src = fallback;
    } else if (image.dataset.hideOnError === 'gallery-item') {
      image.closest('.gallery-item').hidden = true;
    } else if (image.dataset.hideOnError === 'image') {
      image.hidden = true;
    }
  }

  for (const image of document.querySelectorAll('img[data-fallback-src], img[data-hide-on-error]')) {
    image.addEventListener('error', () => handleImageError(image));
    // A cached failure may have happened before this deferred script ran.
    if (image.complete && !image.naturalWidth) handleImageError(image);
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const video of document.querySelectorAll('.video-tile video')) {
    const tile = video.parentElement;
    const button = tile.querySelector('button');
    let manuallyPaused = false;
    let visible = false;

    function syncButton() {
      button.textContent = video.paused ? '▶' : 'Ⅱ';
      button.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + tile.dataset.app + ' video');
    }

    function play() {
      video.play().catch(() => {});
    }

    function ready() {
      tile.classList.add('ready');
      if (visible && !reducedMotion && !manuallyPaused) play();
    }

    video.addEventListener('loadeddata', ready);
    video.addEventListener('error', () => tile.classList.remove('ready'));
    video.addEventListener('play', syncButton);
    video.addEventListener('pause', syncButton);
    if (video.readyState >= 2) ready();

    button.addEventListener('click', () => {
      manuallyPaused = !video.paused;
      if (video.paused) {
        manuallyPaused = false;
        play();
      } else {
        video.pause();
      }
      syncButton();
    });

    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible && !manuallyPaused && !reducedMotion && !document.hidden) play();
      else video.pause();
    }, { threshold: 0.2 }).observe(tile);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) video.pause();
      else if (visible && !manuallyPaused && !reducedMotion) play();
    });

    syncButton();
  }
})();
