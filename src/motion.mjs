const TAU = Math.PI * 2;
const clamp = value => Math.min(1, Math.max(0, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = value => value * value * (3 - 2 * value);
const colors = ['#4ba991', '#83dec4', '#daffb5', '#f4ffde', '#e6ba65', '#a5c965'];
const preference = matchMedia('(prefers-reduced-motion: reduce)');

function makePoints(columns, rows) {
  let seed = 117;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  return Array.from({length: columns * rows}, (_, index) => {
    const u = (index % columns + random() * .45) / columns;
    const v = (Math.floor(index / columns) + random() * .45) / rows;
    const a = u * TAU;
    const b = v * TAU;
    const x = (u - .5) * 3.3;
    const y = (v - .5) * 2.6;
    const fold = Math.abs((x + y * .48) % 1.18) - .52;
    const radius = 1.18 + .16 * Math.cos(5 * a + b) + .22 * Math.cos(b);
    const arm = Math.floor(v * 3);
    const winding = u * TAU * 1.35 + arm * TAU / 3 + (v * 3 % 1 - .5) * .72;
    const orbitRadius = .12 + u * 2.07 + (random() - .5) * .2;
    return {
      frames: [
        [x + .13 * Math.sign(fold), y + x * .24, fold * 1.42 + .32 * Math.sin(y * 2)],
        [radius * Math.cos(a), radius * Math.sin(a), .44 * Math.sin(b) + .22 * Math.sin(a * 3)],
        [(u - .5) * 4.4, .58 * Math.sin(u * TAU * 1.5 + b * .52) + .23 * Math.sin(b * 2 + a), (v - .5) * 3.1],
        [orbitRadius * Math.cos(winding), orbitRadius * Math.sin(winding) * .69, (random() - .5) * (.26 + (1 - u) * .66)]
      ],
      scatter: (random() - .5) * 1.3,
      color: Math.min(colors.length - 1, Math.floor((u * .68 + random() * .32) * colors.length)),
      strength: .4 + random() * .6
    };
  });
}

function paint(scene, progress) {
  const {ctx, width, height, points} = scene;
  const p = clamp(progress);
  const step = p * 3;
  const from = Math.min(2, Math.floor(step));
  const blend = smooth(step - from);
  const scatter = Math.sin(blend * Math.PI) * .64;
  const yaw = -.27 + Math.sin(p * TAU) * .47;
  const pitch = -.23 + Math.sin(p * Math.PI * 1.45) * .77;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const unit = Math.min(width / 4.95, height / 3.75);
  const centerX = width * .5, centerY = height * .5;
  ctx.clearRect(0, 0, width, height);

  for (const mote of scene.motes) {
    const x = mote.x * width + Math.sin(p * 3 + mote.phase) * 15;
    const y = (mote.y + p * .17) % 1 * height;
    ctx.fillStyle = mote.bright ? '#8ad8b14d' : '#a7dbc52a';
    ctx.fillRect(x, y, mote.bright ? 1.6 : 1, mote.bright ? 1.6 : 1);
  }
  ctx.globalCompositeOperation = 'lighter';
  const glow = Math.max(0, 1 - Math.abs(p - (p < .5 ? 1 / 3 : 2 / 3)) * 12);
  if (glow > 0) {
    const ring = p < .5;
    const gradient = ctx.createLinearGradient(width * .18, height * .72, width * .83, height * .24);
    gradient.addColorStop(0, '#58cfba');
    gradient.addColorStop(.52, '#d3fcbf');
    gradient.addColorStop(1, '#f5be73');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = .65;
    ctx.globalAlpha = glow * .23;
    for (let strand = 0; strand < 15; strand++) {
      const b = strand / 15 * TAU;
      ctx.beginPath();
      for (let segment = 0; segment <= 78; segment++) {
        const u = segment / 78;
        const a = u * TAU;
        const radius = 1.18 + .16 * Math.cos(5 * a + b) + .22 * Math.cos(b);
        const x = ring ? radius * Math.cos(a) : (u - .5) * 4.4;
        const y = ring ? radius * Math.sin(a) : .58 * Math.sin(u * TAU * 1.5 + b * .52) + .23 * Math.sin(b * 2 + a);
        const z = ring ? .44 * Math.sin(b) + .22 * Math.sin(a * 3) : (strand / 15 - .5) * 3.1;
        const depth = z * cy - x * sy;
        const perspective = 3.9 / (4.5 - y * sp - depth * cp);
        const screenX = centerX + (x * cy + z * sy) * perspective * unit;
        const screenY = centerY + (y * cp - depth * sp) * perspective * unit;
        if (segment === 0) ctx.moveTo(screenX, screenY);
        else ctx.lineTo(screenX, screenY);
      }
      ctx.stroke();
    }
  }
  for (const point of points) {
    const start = point.frames[from], end = point.frames[from + 1];
    const x = mix(start[0], end[0], blend) + point.scatter * scatter;
    const y = mix(start[1], end[1], blend) + point.scatter * scatter * Math.sin(x * 3);
    const z = mix(start[2], end[2], blend) + point.scatter * scatter * 2;
    const depth = z * cy - x * sy;
    const viewY = y * cp - depth * sp;
    const viewZ = y * sp + depth * cp;
    const perspective = 3.9 / (4.5 - viewZ);
    const screenX = centerX + (x * cy + z * sy) * perspective * unit;
    const screenY = centerY + viewY * perspective * unit;
    const size = Math.max(.65, 2.05 * perspective * point.strength);
    ctx.fillStyle = colors[point.color];
    ctx.globalAlpha = (.33 + point.strength * .44) * Math.min(1, perspective);
    ctx.fillRect(screenX, screenY, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

if ('IntersectionObserver' in window && 'ResizeObserver' in window) {
  const canvases = [...document.querySelectorAll('[data-motion-canvas]')];
  const scenes = new Map();
  const progressLine = document.querySelector('.reading-progress');
  const projectMedia = new Map([...document.querySelectorAll('.project-media')].map(media=>[media,false]));
  const journeys = [...document.querySelectorAll('.journey-grid')].map(grid=>({
    grid, steps:[...grid.querySelectorAll('[data-journey-step]')]
  }));
  const compact = matchMedia('(max-width: 670px)');
  const points = makePoints(compact.matches ? 61 : 92, compact.matches ? 32 : 58);
  let frame = 0;
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };

  function render() {
    frame = 0;
    if (!preference.matches) {
      const distance = document.documentElement.scrollHeight - innerHeight;
      progressLine?.style.setProperty('--reading-progress', String(distance > 0 ? clamp(scrollY / distance) : 0));
      for (const [media, visible] of projectMedia) {
        if (!visible) continue;
        const rect = media.getBoundingClientRect();
        const shift = (clamp((innerHeight - rect.top) / (innerHeight + rect.height)) - .5) * (compact.matches ? 24 : 48);
        media.style.setProperty('--project-shift', shift.toFixed(1) + 'px');
      }
      for (const {grid,steps} of journeys) {
        const rect = grid.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > innerHeight) continue;
        const target = innerHeight * .57;
        const current = steps.findLast(step=>step.getBoundingClientRect().top < target) ?? steps[0];
        if (grid.dataset.journeyActive !== current.dataset.journeyStep) grid.dataset.journeyActive = current.dataset.journeyStep;
      }
    }
    for (const scene of scenes.values()) {
      if (!scene.visible || !scene.width || !scene.height) continue;
      const rect = scene.track.getBoundingClientRect();
      const stickyRange = scene.story ? rect.height - scene.story.firstElementChild.offsetHeight : 0;
      const range = stickyRange > 20 ? stickyRange : rect.height * .52;
      const target = scene.story ? .045 + clamp(-rect.top / range) * .955
        : scene.offset + clamp((innerHeight - rect.top) / (innerHeight + rect.height)) * .38;
      if (preference.matches) {
        scene.progress = scene.story ? .34 : scene.offset;
      } else {
        scene.progress = scene.progress === null ? target : mix(scene.progress, target, .2);
        if (Math.abs(scene.progress - target) > .002) schedule();
        else scene.progress = target;
      }
      if (scene.progress !== scene.painted) {
        paint(scene, scene.progress);
        scene.painted = scene.progress;
        scene.canvas.dataset.motionReady = '';
      }
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) scenes.get(entry.target).visible = entry.isIntersecting;
    schedule();
  });
  const resize = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      const scene = scenes.get(target);
      const {width, height} = contentRect;
      const ratio = Math.min(devicePixelRatio || 1, 1.6);
      scene.painted = null;
      scene.width = width;
      scene.height = height;
      target.width = Math.round(width * ratio);
      target.height = Math.round(height * ratio);
      scene.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    schedule();
  });
  if (projectMedia.size) {
    const mediaObserver = new IntersectionObserver(entries => {
      for (const entry of entries) projectMedia.set(entry.target, entry.isIntersecting);
      schedule();
    });
    for (const media of projectMedia.keys()) mediaObserver.observe(media);
  }
  for (const canvas of canvases) {
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    const story = canvas.closest('.motion-story');
    const offset = Number(canvas.dataset.motionCanvas);
    const motes = Array.from({length: compact.matches ? 62 : 126}, (_, index) => ({
      x: (index * .618034) % 1, y: (index * .414214) % 1, phase: index, bright: index % 8 === 0
    }));
    scenes.set(canvas, {canvas, ctx, story, track: story ?? canvas.parentElement, offset, points, motes, progress:null});
    observer.observe(canvas);
    resize.observe(canvas);
  }
  addEventListener('scroll', () => { if (!preference.matches) schedule(); }, {passive:true});
  preference.addEventListener('change', schedule);

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const surface of document.querySelectorAll('.service-tile, .plan, .project-card')) {
      surface.addEventListener('pointermove', event => {
        if (preference.matches) return;
        const {left, top} = surface.getBoundingClientRect();
        surface.style.setProperty('--spot-x', (event.clientX-left).toFixed(1)+'px');
        surface.style.setProperty('--spot-y', (event.clientY-top).toFixed(1)+'px');
      }, {passive:true});
    }
  }

  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.removeAttribute('data-enter');
      reveal.unobserve(target);
    }
  }, {rootMargin:'0px 0px -24px'});
  if (!preference.matches) {
    for (const node of document.querySelectorAll('main .section > h2,main .growth-transition > h2,main .section-head,main .service-tile,main .plan,main .workflow li,main .faq,main fieldset,main .banner > div,main .project-card,main .order-steps li,main .policy-body section')) {
      if (node.getBoundingClientRect().top < innerHeight) continue;
      let earlier = node.previousElementSibling;
      let order = 0;
      while (earlier && order < 5) {
        if (earlier.className === node.className && earlier.tagName === node.tagName) order++;
        earlier = earlier.previousElementSibling;
      }
      node.style.setProperty('--enter-delay', (order % 3) * 65 + 'ms');
      node.setAttribute('data-enter','');
      reveal.observe(node);
    }
  }
}
