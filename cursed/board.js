(() => {
  const link = document.querySelector('.cursed-link');
  if (!link) return;
  const text = link.querySelector('.cursed-text');
  const trails = [...link.querySelectorAll('.cursed-trail')];
  const original = text.textContent;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%?@';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let tick = 0;
  setInterval(() => {
    if (motion.matches) { text.textContent = original; return; }
    if (document.hidden) return;
    const previous = text.textContent;
    text.textContent = [...original].map(c => c === ' ' || Math.random() > .72 ? c : alphabet[Math.floor(Math.random()*alphabet.length)]).join('');
    if (tick++ % 5 === 0) { trails[1].textContent = trails[0].textContent; trails[0].textContent = previous; }
  }, 100);
})();
