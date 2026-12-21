(() => {
  const link = document.querySelector('.cursed-link');
  if (!link) return;
  const text = link.querySelector('.cursed-text');
  const original = text.textContent;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%?@';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const glyph = () => alphabet[Math.floor(Math.random() * alphabet.length)];
  const random = (min, max) => min + Math.random() * (max - min);
  const letters = [...original].map((char, i) => {
    const letter = document.createElement('span');
    letter.className = 'cursed-letter';
    letter.textContent = char === ' ' ? '\u00a0' : char;
    if (char !== ' ') {
      // Stagger individual streams; leave some letters without any trail.
      if (i % 5 !== 3) letter.classList.add(i % 3 === 0 ? 'trail-down' : 'trail-up');
      if (i % 7 === 2) letter.classList.add('trail-up', 'trail-down');
      letter.style.setProperty('--rise-speed', random(1.15, 2.5).toFixed(2) + 's');
      letter.style.setProperty('--fall-speed', random(1.3, 2.8).toFixed(2) + 's');
      letter.style.setProperty('--rise-delay', (-random(0, 2.5)).toFixed(2) + 's');
      letter.style.setProperty('--fall-delay', (-random(0, 2.8)).toFixed(2) + 's');
      letter.style.setProperty('--travel', random(19, 36).toFixed(1) + 'px');
      letter.style.setProperty('--ghost-alpha', random(.15, .34).toFixed(2));
      letter.dataset.up = glyph() + '\n' + char;
      letter.dataset.down = char + '\n' + glyph();
    }
    return letter;
  });
  text.replaceChildren(...letters);
  let tick = 0;
  function update() {
    if (document.hidden) return;
    if (motion.matches) {
      letters.forEach((letter, i) => { letter.textContent = original[i] === ' ' ? '\u00a0' : original[i]; });
      return;
    }
    letters.forEach((letter, i) => {
      if (original[i] === ' ') return;
      const previous = letter.textContent;
      letter.textContent = Math.random() > .72 ? original[i] : glyph();
      if ((tick + i) % 4 === 0) {
        letter.dataset.up = glyph() + '\n' + previous;
        letter.dataset.down = previous + '\n' + glyph();
      }
    });
    tick++;
  }
  update();
  setInterval(update, 100);
  motion.addEventListener('change', update);
})();
