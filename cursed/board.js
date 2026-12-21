(() => {
  const link = document.querySelector('.cursed-link');
  const text = link && link.querySelector('.cursed-text');
  if (!text) return;

  const original = text.textContent;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%?@/\\[]{}<>:;=+-*';
  // Stacked Unicode combining diacritics (Zalgo-style).
  const above = [...'\u0300\u0301\u0302\u0303\u0304\u0305\u0306\u0307\u0308\u0309\u030A\u030B\u030C\u030D\u030E\u030F\u0310\u0311\u0312\u0313\u0314\u031A\u033D\u033E\u033F\u0342\u0343\u0344\u0346\u034A\u034B\u034C\u0350\u0351\u0352\u0357\u035B\u0363'];
  const below = [...'\u0316\u0317\u0318\u0319\u031C\u031D\u031E\u031F\u0320\u0323\u0324\u0325\u0326\u0327\u0328\u0329\u032A\u032B\u032C\u032D\u032E\u032F\u0330\u0331\u0332\u0333\u0339\u033A\u033B\u033C\u0345\u0347\u0348\u0349\u034D\u034E\u0353\u0354\u0355\u0356\u0359\u035A'];
  const overlay = [...'\u0334\u0335\u0336\u0337\u0338'];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const settings = {
    tick: 50,
    scramble: 150,
    maxRows: 15,           // overlapping diacritic stacks, not rows of letters
    rowSpacing: .63,       // em: small values produce compressed tendrils
    corruptionChance: .50, // probability of stacked marks on the core glyph
    minGrow: 850,
    maxGrow: 2350,
    fadePower: 1.6        // higher = stronger attenuation toward the outer ends
  };

  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const randint = (lo, hi) => Math.floor(random(lo, hi + 1));
  const pick = a => a[randint(0, a.length - 1)];
  const glyph = () => pick(alphabet);
  const marks = (pool, count) => Array.from({length:count}, () => pick(pool)).join('');
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  function zalgo(base, direction, intensity) {
    const primary = direction < 0 ? above : below;
    const secondary = direction < 0 ? below : above;
    return base + (Math.random() < .72 ? pick(overlay) : '') +
      marks(primary, intensity) + marks(secondary, randint(1, 3));
  }

  // A nonbreaking space anchors each cluster of marks but leaves no visible
  // alphanumeric base. Successive clusters overlap to form a dense strand.
  function cluster(direction) {
    const primary = direction < 0 ? above : below;
    const secondary = direction < 0 ? below : above;
    return '\u00a0' + marks(primary, randint(2, 5)) +
      marks(secondary, randint(0, 2)) +
      (Math.random() < .34 ? pick(overlay) : '');
  }

  const columns = [];
  const streams = [];
  const make = (name) => {
    const el = document.createElement('span');
    el.className = name;
    return el;
  };

  function resetStream(stream, start) {
    stream.distance = randint(7, settings.maxRows);
    stream.grow = random(settings.minGrow, settings.maxGrow);
    stream.hold = random(220, 750);
    stream.recede = random(600, 1450);
    stream.strength = random(.57, .94);
    stream.pause = random(170, 1050);
    stream.start = start;
    stream.lastMutation = start;
    stream.cells.forEach(cell => {
      cell.style.opacity = '0';
      cell.textContent = cluster(stream.direction);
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
    resetStream(stream, now - random(150, 1600));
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
      if (i % 6 !== 4) addStream(column, i % 2 === 0 ? -1 : 1, now);
      if (i % 5 === 1 || i % 7 === 3) addStream(column, i % 2 === 0 ? 1 : -1, now);
    }
  });
  text.replaceChildren(...columns.map(item => item.column));

  function drawStream(stream, now) {
    const age = now - stream.start;
    if (age < 0) return;
    const end = stream.grow + stream.hold + stream.recede;
    if (age >= end) {
      resetStream(stream, now + stream.pause);
      return;
    }

    // The strand remains anchored at its original letter: it grows, hangs,
    // and retracts. There is never a bright detached leading character.
    let extent;
    if (age < stream.grow) {
      extent = stream.distance * age / stream.grow;
    } else if (age < stream.grow + stream.hold) {
      extent = stream.distance;
    } else {
      extent = stream.distance * (1 - (age - stream.grow - stream.hold) / stream.recede);
    }

    const mutate = now - stream.lastMutation > 165;
    for (let i = 0; i < stream.cells.length; i++) {
      const row = i + 1;
      const cell = stream.cells[i];
      const edge = clamp((extent - row + 1) / 1.6, 0, 1);
      const fraction = (row - 1) / Math.max(1, extent);
      const attenuation = Math.pow(clamp(1 - fraction, 0, 1), settings.fadePower);
      // Maximum saturation/opacity is at the root, fading into transparent tips.
      cell.style.opacity = (stream.strength * edge * attenuation).toFixed(3);
      if (mutate && edge > 0 && Math.random() < .26) {
        cell.textContent = cluster(stream.direction);
      }
    }
    if (mutate) stream.lastMutation = now;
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
      streams.forEach(s => resetStream(s, time - random(0, 1000)));
      reduced = false;
    }
    if (time - lastScramble >= settings.scramble) {
      columns.forEach(({core, char, bias}) => {
        if (char === ' ') return;
        const base = Math.random() < .62 ? glyph() : char;
        const direction = Math.random() < .75 ? bias : -bias;
        core.textContent = Math.random() < settings.corruptionChance
          ? zalgo(base, direction, Math.random() < .14 ? randint(11, 16) : randint(3, 9))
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
