(() => {
  const link = document.querySelector('.cursed-link');
  const text = link && link.querySelector('.cursed-text');
  if (!text) return;

  const original = text.textContent;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%?@/\\[]{}<>:;=+-*';
  // Combining marks let glyphs grow jagged tendrils without changing the
  // advance width of the underlying monospace letter.
  const above = ['\u0300','\u0301','\u0302','\u0304','\u0307','\u0308','\u030C','\u0311','\u033D','\u0342','\u0344'];
  const below = ['\u0316','\u0317','\u031C','\u0323','\u0324','\u0325','\u0329','\u032B','\u032D','\u0330','\u0331','\u0347','\u0359'];
  const overlay = ['\u0334','\u0335','\u0336','\u0337','\u0338'];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // Adjust the overall effect here.
  const settings = {
    tick: 45,              // milliseconds between stream updates
    scramble: 145,         // milliseconds between title substitutions
    maxRows: 10,           // maximum travel in glyph rows (~155px at 16px)
    rowSpacing: 1.04,      // units of the title's font size
    minStep: 90,           // minimum time per traveling glyph
    maxStep: 225,
    corruptionChance: .28 // chance that a title letter grows combining marks
  };
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const randint = (lo, hi) => Math.floor(random(lo, hi + 1));
  const pick = a => a[randint(0, a.length - 1)];
  const glyph = () => pick(alphabet);
  const marks = (pool, count) => Array.from({length: count}, () => pick(pool)).join('');

  function corrupted(base, direction, strong = false) {
    const count = strong ? randint(5, 9) : randint(1, 4);
    const primary = direction < 0 ? above : below;
    const secondary = direction < 0 ? below : above;
    return base + (Math.random() < .6 ? pick(overlay) : '') +
      marks(primary, count) +
      marks(secondary, randint(0, strong ? 3 : 1));
  }

  const columns = [];
  const streams = [];
  const make = (name) => {
    const el = document.createElement('span');
    el.className = name;
    return el;
  };

  function resetStream(stream, start) {
    stream.step = random(settings.minStep, settings.maxStep);
    stream.distance = randint(5, settings.maxRows);
    stream.tail = randint(3, 7);
    stream.brightness = random(.57, .92);
    stream.start = start;
    stream.pause = random(280, 1250);
    stream.burst = Math.random() < .27;
    stream.lastHead = -1;
    stream.cells.forEach((cell) => {
      cell.style.opacity = '0';
      cell.classList.remove('head');
      cell.textContent = '';
    });
  }

  function addStream(column, direction, now) {
    const cells = [];
    for (let row = 1; row <= settings.maxRows; row++) {
      const cell = make('cursed-cell ' + (direction < 0 ? 'up' : 'down'));
      cell.style.setProperty('--offset', (direction * row * settings.rowSpacing).toFixed(2) + 'em');
      column.append(cell);
      cells.push(cell);
    }
    const stream = {direction, cells};
    resetStream(stream, now - random(0, 1400));
    streams.push(stream);
  }

  const now = performance.now();
  [...original].forEach((char, i) => {
    const column = make('cursed-letter');
    const core = make('cursed-glyph');
    core.textContent = char === ' ' ? '\u00a0' : char;
    core.style.setProperty('--twitch-offset', (-random(0, 3.2)).toFixed(2) + 's');
    column.append(core);
    columns.push({column, core, char, bias: i % 2 === 0 ? -1 : 1});
    if (char !== ' ') {
      // Alternate the dominant direction; several columns travel both ways.
      if (i % 6 !== 4) addStream(column, i % 2 === 0 ? -1 : 1, now);
      if (i % 5 === 1 || i % 7 === 3) addStream(column, i % 2 === 0 ? 1 : -1, now);
    }
  });
  text.replaceChildren(...columns.map(item => item.column));

  function drawStream(stream, now) {
    const age = now - stream.start;
    if (age < 0) return;
    const head = Math.floor(age / stream.step) + 1;
    if (head > stream.distance + stream.tail) {
      resetStream(stream, now + stream.pause);
      return;
    }
    if (head === stream.lastHead) return;
    stream.lastHead = head;

    for (let i = 0; i < stream.cells.length; i++) {
      const cell = stream.cells[i];
      const row = i + 1;
      const lag = head - row;
      const visible = row <= stream.distance && lag >= 0 && lag < stream.tail;
      if (!visible) {
        cell.style.opacity = '0';
        cell.classList.remove('head');
        continue;
      }
      if (!cell.textContent || lag === 0) {
        const base = glyph();
        // The diacritics travel with occasional glyphs, then fade with the tail.
        cell.textContent = Math.random() < (stream.burst ? .44 : .10)
          ? corrupted(base, stream.direction, stream.burst && lag === 0)
          : base;
      }
      const fade = Math.pow(1 - lag / stream.tail, 1.7);
      cell.style.opacity = (stream.brightness * fade).toFixed(2);
      cell.classList.toggle('head', lag === 0);
    }
  }

  let lastScramble = -Infinity;
  let reduced = false;
  function update() {
    if (document.hidden) return;
    const time = performance.now();
    if (motion.matches) {
      if (!reduced) {
        columns.forEach(({core, char}) => {
          core.textContent = char === ' ' ? '\u00a0' : char;
        });
        streams.forEach(s => resetStream(s, time));
        reduced = true;
      }
      return;
    }
    if (reduced) {
      streams.forEach(s => resetStream(s, time - random(0, 900)));
      reduced = false;
    }
    if (time - lastScramble >= settings.scramble) {
      columns.forEach(({core, char, bias}) => {
        if (char === ' ') return;
        const base = Math.random() < .62 ? glyph() : char;
        const direction = Math.random() < .78 ? bias : -bias;
        core.textContent = Math.random() < settings.corruptionChance
          ? corrupted(base, direction, Math.random() < .10)
          : base;
      });
      lastScramble = time;
    }
    streams.forEach(s => drawStream(s, time));
  }

  update();
  setInterval(update, settings.tick);
  motion.addEventListener('change', update);
})();
