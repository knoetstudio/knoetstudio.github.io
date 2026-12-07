(() => {
  'use strict';

  // Screenshot lightbox
  const dialog = document.getElementById('shot-dialog');
  const largeImage = document.getElementById('large-shot');
  const title = document.getElementById('shot-title');

  for (const button of document.querySelectorAll('.shot')) {
    button.addEventListener('click', () => {
      const image = button.querySelector('img');
      largeImage.src = image.src;
      largeImage.alt = image.alt;
      title.textContent = button.dataset.title;
      dialog.showModal();
    });
  }
  document.getElementById('close-shot').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  // Each project has its own horizontal gallery, slider and arrow controls.
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  for (const shell of document.querySelectorAll('.gallery-shell')) {
    const gallery = shell.querySelector('.project-gallery');
    const controls = shell.querySelector('.gallery-controls');
    const range = controls.querySelector('.gallery-range');
    const previous = controls.querySelector('.gallery-prev');
    const next = controls.querySelector('.gallery-next');
    const count = controls.querySelector('.gallery-count');
    const maxScroll = () => Math.max(0, gallery.scrollWidth - gallery.clientWidth);
    const items = () => [...gallery.querySelectorAll('.gallery-item:not([hidden])')];
    let scheduled = false;

    function update() {
      scheduled = false;
      const max = maxScroll();
      const list = items();
      controls.hidden = max < 3;
      range.value = max ? Math.round(gallery.scrollLeft / max * 1000) : 0;
      const thumbWidth = Math.max(12, gallery.clientWidth / Math.max(1, gallery.scrollWidth) * 100);
      range.style.setProperty('--thumb-width', thumbWidth + '%');
      previous.disabled = gallery.scrollLeft < 2;
      next.disabled = gallery.scrollLeft >= max - 2;

      const visible = list.map((item, index) => ({
        index: index + 1,
        left: item.offsetLeft - gallery.offsetLeft,
        right: item.offsetLeft - gallery.offsetLeft + item.offsetWidth,
      })).filter(item => item.right > gallery.scrollLeft + 8
        && item.left < gallery.scrollLeft + gallery.clientWidth - 8);

      count.textContent = visible.length ? `${visible[0].index}–${visible.at(-1).index} of ${list.length}` : '';
      range.setAttribute('aria-valuetext', Math.round(Number(range.value) / 10) + ' percent');
    }

    function queueUpdate() {
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(update);
      }
    }

    function move(direction) {
      const list = items();
      const step = list.length > 1 ? list[1].offsetLeft - list[0].offsetLeft : gallery.clientWidth;
      gallery.scrollBy({ left: direction * step, behavior: reducedMotion ? 'instant' : 'smooth' });
    }

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    range.addEventListener('input', () => {
      gallery.style.scrollSnapType = 'none';
      gallery.scrollLeft = Number(range.value) / 1000 * maxScroll();
      queueUpdate();
    });
    range.addEventListener('change', () => {
      gallery.style.scrollSnapType = '';
      queueUpdate();
    });
    gallery.addEventListener('scroll', queueUpdate, { passive: true });
    new ResizeObserver(queueUpdate).observe(gallery);
    new MutationObserver(queueUpdate).observe(gallery, {
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden'],
    });
    gallery.addEventListener('load', queueUpdate, true);
    gallery.addEventListener('error', queueUpdate, true);
    queueUpdate();
  }
})();
