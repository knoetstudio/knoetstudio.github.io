(() => {
  'use strict';

  // All visual settings for the hero animation live here.
  const settings = {
    palette: ['#66c9ef', '#899cf4', '#bd85ee', '#f08fc5', '#ff9c8b', '#f4c96e', '#8bdcbd', '#66c9ef'],
    colourCycle: 30, // seconds at simulation speed
    speed: 0.86,
    particleCount: { desktop: 230, tablet: 155, phone: 143 },
    connectionRadius: 48,
    connectionOpacity: 0.16,
    connectionWidth: 0.6,
    pointerRadius: 105,
    pointerStrength: 20,
  };

  const canvas = document.getElementById('cloud');
  const hero = document.getElementById('hero');
  const context = canvas.getContext('2d', { alpha: true });
  const pauseButton = document.getElementById('toggle-hero');
  const status = document.getElementById('hero-status');
  const TAU = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const palette = settings.palette.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));

  let width = 1;
  let height = 1;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true;
  let previousFrame = 0;
  let time = 0;
  let pointer = null;
  let seed = 7139;

  // Deterministic initialization keeps the original Version 24 swarm shape.
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const particles = Array.from({ length: settings.particleCount.desktop }, (_, i) => ({
    angle: random() * TAU,
    radius: Math.sqrt(random()),
    // These samples preserve the original seeded sequence.
    u: random(),
    v: random(),
    phase: random() * TAU,
    phase2: random() * TAU,
    rate: 0.65 + random() * 0.7,
    colour: random(),
    size: random(),
    group: i % 4,
  }));

  function paletteColour(progress) {
    const value = ((progress % 1 + 1) % 1) * (palette.length - 1);
    const index = Math.floor(value);
    let fraction = value - index;
    fraction = fraction * fraction * (3 - 2 * fraction);
    return palette[index].map((channel, i) => Math.round(mix(channel, palette[index + 1][i], fraction)));
  }

  function rgba(colour, alpha = 1) {
    return `rgba(${colour[0]},${colour[1]},${colour[2]},${alpha})`;
  }

  // All particles share a slowly evolving hue, lighter on the left.
  function positions() {
    const cx = width * 0.5;
    const cy = height * 0.50;
    const rx = width * 0.40;
    const ry = height * 0.36;
    const count = width > 850 ? settings.particleCount.desktop
      : width < 420 ? settings.particleCount.phone : settings.particleCount.tablet;
    const base = paletteColour(time / settings.colourCycle);

    return particles.slice(0, count).map(p => {
      const a = p.group * TAU / 4 + time * 0.13;
      const spread = 0.14 + 0.46 * (0.5 + 0.5 * Math.cos(time * 0.34 + 0.7));
      const b = p.angle + time * 0.19 * p.rate;
      const rad = p.radius * (0.28 + 0.09 * Math.sin(time * 0.4 + p.group));
      let x = cx + rx * (Math.cos(a) * spread + Math.cos(b) * rad * 1.35 + 0.06 * Math.sin(time * 0.7 + p.phase));
      let y = cy + ry * (Math.sin(a) * spread + Math.sin(b) * rad * 1.4 + 0.07 * Math.sin(time * 0.65 + p.phase2));
      const r = 1.5 + Math.pow(p.size, 2) * 5.3;

      if (pointer && !paused) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0 && distance < settings.pointerRadius) {
          const force = (1 - distance / settings.pointerRadius) * settings.pointerStrength;
          x += dx / distance * force;
          y += dy / distance * force;
        }
      }

      const depth = clamp(x / width, 0, 1);
      const light = 0.30 * (1 - depth);
      const shade = 0.16 * depth;
      const colour = base.map(v => Math.round(mix(v, 255, light) * (1 - shade)));
      return { x, y, r, colour };
    });
  }

  function drawConnections(points) {
    const radius = Math.min(settings.connectionRadius, width * 0.095);
    context.lineWidth = settings.connectionWidth;

    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance < 4 || distance > radius) continue;

        const opacity = settings.connectionOpacity * (1 - distance / radius);
        const gradient = context.createLinearGradient(a.x, a.y, b.x, b.y);
        gradient.addColorStop(0, rgba(a.colour, opacity));
        gradient.addColorStop(1, rgba(b.colour, opacity));
        context.strokeStyle = gradient;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.stroke();
      }
    }
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const points = positions();
    drawConnections(points);

    for (const point of points) {
      context.fillStyle = rgba(point.colour, 0.86);
      context.beginPath();
      context.arc(point.x, point.y, point.r, 0, TAU);
      context.fill();
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }

  function syncPauseButton() {
    pauseButton.textContent = paused ? '▶' : 'Ⅱ';
    pauseButton.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' hero animation');
    status.textContent = 'Swarm' + (paused ? ' — paused' : ' — animated');
  }

  pauseButton.addEventListener('click', () => {
    paused = !paused;
    syncPauseButton();
    draw();
  });

  // Repel particles with a mouse, but never interfere with touch scrolling.
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || matchMedia('(hover: none)').matches) return;
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  hero.addEventListener('pointerleave', () => { pointer = null; });
  window.addEventListener('blur', () => { pointer = null; });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (!visible) pointer = null;
  }).observe(hero);

  function frame(timestamp) {
    if (paused || !visible || document.hidden) {
      previousFrame = timestamp;
    } else if (timestamp - previousFrame > 25) {
      time += Math.min(0.08, (timestamp - previousFrame) / 1000) * settings.speed;
      previousFrame = timestamp;
      draw();
    }
    requestAnimationFrame(frame);
  }

  resize();
  syncPauseButton();
  requestAnimationFrame(frame);
})();
