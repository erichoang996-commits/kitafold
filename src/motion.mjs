const preference = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.min(1, Math.max(0, value));

if ('IntersectionObserver' in window) {
  const progressLine = document.querySelector('.reading-progress');
  const media = new Map([...document.querySelectorAll('.project-media, [data-parallax]')].map(item => [item, false]));
  const journeys = [...document.querySelectorAll('.journey-grid')].map(grid => ({
    grid, steps: [...grid.querySelectorAll('[data-journey-step]')]
  }));
  let frame = 0;

  function render() {
    frame = 0;
    if (preference.matches) return;
    const viewport = innerHeight;
    const distance = document.documentElement.scrollHeight - viewport;
    progressLine?.style.setProperty('--reading-progress', String(distance > 0 ? clamp(scrollY / distance) : 0));
    for (const [item, visible] of media) {
      if (!visible) continue;
      const rect = item.getBoundingClientRect();
      const shift = (clamp((viewport - rect.top) / (viewport + rect.height)) - .5) * Math.min(45, rect.height * .075);
      item.style.setProperty('--project-shift', shift.toFixed(1) + 'px');
    }
    for (const {grid, steps} of journeys) {
      const rect = grid.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > viewport) continue;
      const target = viewport * .58;
      const current = steps.findLast(step => step.getBoundingClientRect().top < target) ?? steps[0];
      if (grid.dataset.journeyActive !== current.dataset.journeyStep) grid.dataset.journeyActive = current.dataset.journeyStep;
    }
  }

  function schedule() {
    if (!frame && !preference.matches) frame = requestAnimationFrame(render);
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule, {passive:true});
  preference.addEventListener('change', schedule);
  document.addEventListener('toggle', schedule, true);
  const mediaObserver = new IntersectionObserver(entries => {
    for (const entry of entries) media.set(entry.target, entry.isIntersecting);
    schedule();
  });
  for (const item of media.keys()) mediaObserver.observe(item);

  if (!preference.matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.removeAttribute('data-enter');
        reveal.unobserve(target);
      }
    }, {rootMargin:'0px 0px -15px'});
    for (const node of document.querySelectorAll('main .section > h2,main .section-head,main .service-tile,main .service-panel,main .plan,main .workflow li,main .faq,main fieldset,main .banner > div,main .project-card,main .order-steps li,main .policy-body section,main .insight-card')) {
      if (node.getBoundingClientRect().top < innerHeight) continue;
      let earlier = node.previousElementSibling;
      let order = 0;
      while (earlier && order < 2) {
        if (earlier.className === node.className && earlier.tagName === node.tagName) order++;
        earlier = earlier.previousElementSibling;
      }
      node.style.setProperty('--enter-delay', order * 60 + 'ms');
      node.setAttribute('data-enter','');
      reveal.observe(node);
    }
  }
  schedule();
}
