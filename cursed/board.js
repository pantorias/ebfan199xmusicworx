(() => {
  const link = document.querySelector('.cursed-link');
  const text = link && link.querySelector('.cursed-text');
  if (!text) return;
  const original = text.textContent;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const settings = {
    reach: 195,          // maximum principal tendril reach, px
    margin: 85,          // room on each side for sideways growth
    marksPerRoot: [125, 210],
    branchMarks: [52, 85],
    frameMs: 34,
    scrambleMs: 110,     // timing of the Minecraft-like title substitution
    scrambleChance: .64,
    // Restrained, diseased tones rather than the bright Matrix palette.
    colors: ['#c69aae', '#a6ba9f', '#bd9bb9', '#c3afa0', '#aa8da9']
  };

  const above = [...'\u0300\u0301\u0302\u0303\u0304\u0305\u0306\u0307\u0308\u0309\u030A\u030B\u030C\u030D\u030E\u030F\u0310\u0311\u0312\u0313\u0314\u033D\u033E\u033F\u0342\u0343\u0344\u0346\u034A\u034B\u034C\u0350\u0351\u0352\u0357\u035B'];
  const below = [...'\u0316\u0317\u0318\u0319\u031C\u031D\u031E\u031F\u0320\u0323\u0324\u0325\u0326\u0327\u0328\u0329\u032A\u032B\u032C\u032D\u032E\u032F\u0330\u0331\u0332\u0333\u0339\u033A\u033B\u033C\u0345\u0347\u0348\u0349\u0353\u0354\u0355\u0356\u0359\u035A'];
  const strike = [...'\u0334\u0335\u0336\u0337\u0338'];
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const randint = (lo, hi) => Math.floor(random(lo, hi + 1));
  const pick = a => a[randint(0, a.length - 1)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const TAU = Math.PI * 2;
  const obfuscated = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%?@&';
  const visible = [...original];

  const core = document.createElement('span');
  core.className = 'cursed-core';
  core.textContent = original;
  const canvas = document.createElement('canvas');
  canvas.className = 'cursed-tendrils';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // Actual grapheme clusters at the mouth of the fissure. The CSS mask
  // compresses their otherwise enormous ink overflow into the root mass.
  const scab = document.createElement('span');
  scab.className = 'cursed-scab';
  scab.setAttribute('aria-hidden', 'true');
  const clusters = [];
  const stacked = (base) => {
    const select = (pool,n) => Array.from({length:n}, () => pick(pool)).join('');
    return base + pick(strike) + select(above,randint(40,88)) +
      select(below,randint(42,90));
  };
  [...original].forEach((char,i,chars) => {
    if (char === ' ') return;
    const slot = document.createElement('span');
    slot.className = 'cursed-scab-glyph';
    slot.style.left = (100*i/chars.length)+'%';
    slot.style.width = (100/chars.length)+'%';
    slot.textContent = stacked(char);
    scab.append(slot);
    clusters.push({slot,char,index:i});
  });
  text.replaceChildren(core, canvas, scab);

  // Rasterize ONLY genuine combining diacritics. Use a temporary base
  // letter to invoke font shaping, then subtract that letter's pixels.
  // This prevents stray letters, digits or replacement dotted circles.
  function markSprite(mark, color) {
    const glyphCanvas = document.createElement('canvas');
    glyphCanvas.width = 80; glyphCanvas.height = 100;
    const g = glyphCanvas.getContext('2d', {willReadFrequently: true});
    g.font = 'bold 28px "Times New Roman", Georgia, serif';
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.fillStyle = '#fff';
    g.fillText('H' + mark, 25, 51);
    g.globalCompositeOperation = 'destination-out';
    g.fillText('H', 25, 51);
    g.globalCompositeOperation = 'source-over';
    const pixels = g.getImageData(0, 0, 80, 100).data;
    let x0=80, y0=100, x1=-1, y1=-1;
    for (let y=0; y<100; y++) {
      for (let x=0; x<80; x++) {
        if (pixels[(y*80+x)*4+3] > 28) {
          x0=Math.min(x0,x); x1=Math.max(x1,x);
          y0=Math.min(y0,y); y1=Math.max(y1,y);
        }
      }
    }
    if (x1 < x0 || y1 < y0) return null;
    const result = document.createElement('canvas');
    result.width = x1-x0+1; result.height = y1-y0+1;
    const r = result.getContext('2d');
    r.drawImage(glyphCanvas, x0,y0,result.width,result.height,0,0,result.width,result.height);
    r.globalCompositeOperation = 'source-in';
    r.fillStyle = color;
    r.fillRect(0,0,result.width,result.height);
    return result;
  }

  const allMarks = [...above, ...below, ...strike];
  const atlas = settings.colors.map(color =>
    allMarks.map(mark => markSprite(mark, color)).filter(Boolean)
  );
  if (!atlas.every(a => a.length)) return;

  let w=0,h=0,dpr=1,rootY=0,rootX=0,coreWidth=0,fontSize=16;
  const characters = [...original];
  const stems = [];
  const skin = [];

  function makeMarks(n, colorIndex) {
    return Array.from({length:n}, (_, i) => ({
      // Not a regular grid: marks remain attached at irregular, dense distances.
      f: clamp((i + random(.03,.97))/n,0,1),
      skew: random(-1,1),
      size: random(5.5,10.5),
      tilt: random(-.52,.52),
      ink: random(.67,1),
      sprite: pick(atlas[colorIndex])
    }));
  }
  function stemFor(i, direction, short) {
    const colorIndex=randint(0, atlas.length-1);
    const stem = {
      i,direction,colorIndex,phase:random(0,TAU),
      bend:random(-42,42), sway:random(11,28), ripple:random(3,12),
      rate:random(.30,.73), baseLength:settings.reach*random(short?.26:.56,short?.53:1),
      ink:random(.84,1), marks:makeMarks(randint(...settings.marksPerRoot),colorIndex),
      branches:[]
    };
    if (!short && Math.random() < .78) {
      const count=randint(1,2);
      for(let b=0;b<count;b++) {
        stem.branches.push({
          at:random(.30,.70),
          bend:pick([-1,1])*random(12,38),
          length:random(18,54),
          phase:random(0,TAU),
          marks:makeMarks(randint(...settings.branchMarks),colorIndex)
        });
      }
    }
    stems.push(stem);
  }
  // Irregular distribution; no alternating matrix columns.
  characters.forEach((ch,i)=>{
    if(ch === ' ') return;
    if (i%4 !== 1) stemFor(i,-1,i%7===0);
    if (i%4 !== 3) stemFor(i,1,i%6===2);
    if (i%5 === 0) stemFor(i, i%2===0?-1:1, true);
    const colorIndex=randint(0,atlas.length-1);
    for(let j=0;j<33;j++) {
      skin.push({i,x:random(-4,4),y:random(-13,14),size:random(4,7.3),
        alpha:random(.48,.93),phase:random(0,TAU),sprite:pick(atlas[colorIndex])});
    }
  });

  function resize() {
    const box=core.getBoundingClientRect();
    coreWidth=box.width;
    fontSize=parseFloat(getComputedStyle(core).fontSize)||16;
    w=Math.ceil(coreWidth+settings.margin*2);
    h=Math.ceil((settings.reach+85)*2);
    dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.style.width=w+'px'; canvas.style.height=h+'px';
    canvas.width=Math.ceil(w*dpr); canvas.height=Math.ceil(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    rootX=(w-coreWidth)/2;
    rootY=h/2;
  }
  function rootAt(i) { return rootX+coreWidth*(i+.5)/characters.length; }

  function stemLength(s,t) {
    // Continuous breathing; never drop the whole strand to zero.
    const breath=.76+.19*Math.sin(t*s.rate+s.phase)+.08*Math.sin(t*s.rate*.51+s.phase*2);
    return s.baseLength*clamp(breath,.48,1.06);
  }
  function point(s,f,t,length) {
    const ft=Math.pow(f,1.13);
    const wave=Math.sin(f*5.1+s.phase+t*s.rate*.64)-Math.sin(s.phase+t*s.rate*.64);
    const secondary=Math.sin(f*12+s.phase*1.7-t*.31)-Math.sin(s.phase*1.7-t*.31);
    return [
      rootAt(s.i)+ft*(s.bend+s.sway*wave*.58)+f*f*s.ripple*secondary*.42,
      rootY+s.direction*(length*f+2.1*Math.sin(f*7+s.phase+t*.48)*f)
    ];
  }

  function stamp(sprite,x,y,size,angle,alpha) {
    if(alpha<.015) return;
    const aspect=clamp(sprite.width/sprite.height,.45,3);
    ctx.globalAlpha=clamp(alpha,0,1);
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle);
    ctx.drawImage(sprite,-size*aspect/2,-size/2,size*aspect,size);
    ctx.restore();
  }

  function drawStem(s,t) {
    const length=stemLength(s,t);
    for(const m of s.marks) {
      const f=m.f;
      const [x,y]=point(s,f,t,length);
      const width=3.8*(1-f)+.55;
      const taper=Math.pow(1-f, .72);
      const a=s.ink*m.ink*Math.pow(1-f,.85);
      stamp(m.sprite, x+m.skew*width, y, m.size*(.52+.60*taper), m.tilt+f*.25*Math.sin(t*.42+s.phase), a);
    }
    for(const b of s.branches) {
      const [bx,by]=point(s,b.at,t,length);
      const len=b.length*(.72+.20*Math.sin(t*.55+b.phase));
      for(const m of b.marks) {
        const f=m.f;
        const x=bx+b.bend*f*f+Math.sin(f*7+t*.45+b.phase)*4*f+m.skew*(1-f)*1.7;
        const y=by+s.direction*(len*f)+Math.sin(f*4+b.phase)*3*f;
        const a=s.ink*.79*m.ink*Math.pow((1-f)*(1-b.at),.85);
        stamp(m.sprite,x,y,m.size*(.46+.47*(1-f)),m.tilt+b.bend/90,a);
      }
    }
  }

  function render(t) {
    ctx.clearRect(0,0,w,h);
    for(const s of stems) drawStem(s,t);

    // Compact, almost scab-like diacritics immediately attached to the word;
    // these remain visible even as longer branches contract.
    for(const m of skin) {
      stamp(m.sprite,rootAt(m.i)+m.x,rootY+m.y,
        m.size,m.phase*.07, m.alpha*(.86+.14*Math.sin(t*.65+m.phase)));
    }
    ctx.globalAlpha=1;
  }

  // Only the title's monospace glyphs change. Root positions, mark sprites,
  // and the slowly breathing tendrils remain independent and continuous.
  function shuffleTitle() {
    for(let i=0;i<visible.length;i++) {
      if(original[i]===' ') continue;
      if(Math.random()<settings.scrambleChance) {
        visible[i]=Math.random()<.26 ? original[i] : pick(obfuscated);
      }
    }
    core.textContent=visible.join('');
  }

  let last=-Infinity, lastMutation=-Infinity, lastScramble=-Infinity;
  function frame(now) {
    if(!motion.matches&&!document.hidden&&now-last>=settings.frameMs) {
      render(now/1000); last=now;
      if(now-lastScramble>=settings.scrambleMs) {
        shuffleTitle(); lastScramble=now;
      }
      if(now-lastMutation>1900 && clusters.length) {
        const c=pick(clusters); c.slot.textContent=stacked(visible[c.index]); lastMutation=now;
      }
    }
    requestAnimationFrame(frame);
  }
  resize();
  if(typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(core);
  else window.addEventListener('resize',resize);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  motion.addEventListener('change',()=>{
    if(motion.matches) {
      ctx.clearRect(0,0,w,h);
      [...original].forEach((char,i)=>{visible[i]=char;});
      core.textContent=original;
    } else render(performance.now()/1000);
  });
  requestAnimationFrame(frame);
})();

/* proximity and recursive erosion */
(() => {
  const body = document.body;
  const link = document.querySelector('.cursed-link');
  if (!body) return;
  const stage = Number(body.dataset.riftStage || 0);
  if (!link && !stage) return;
  body.classList.add('rift-enabled');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  const lerp = (a,b,t) => a+(b-a)*t;
  const mix = (a,b,t) => 'rgb('+a.map((n,i)=>Math.round(lerp(n,b[i],clamp(t,0,1)))).join(',')+')';
  const base = [0,.19,.39,.59,.23][stage] || 0;
  let energy = base;
  let pointer = null, focus = false, hold = 0;
  let last = performance.now(), lastTear = 0, burst = 0, noise = 0;
  let nextTear = last+600;
  const strips = [];
  const veil = document.createElement('div');
  veil.className = 'rift-veil';
  veil.setAttribute('aria-hidden','true');
  body.append(veil);
  for(let i=0;i<4;i++) {
    const el=document.createElement('div');
    el.className='rift-strip';
    el.setAttribute('aria-hidden','true');
    body.append(el); strips.push(el);
  }

  // Distance from the actual title; nothing physically moves its hit area.
  function distance(p,r) {
    const dx=Math.max(r.left-p.x,0,p.x-r.right);
    const dy=Math.max(r.top-p.y,0,p.y-r.bottom);
    return Math.hypot(dx,dy);
  }
  function proximity() {
    if(!link) return 0;
    if(focus) return 1;
    if(!pointer) return 0;
    const d=distance(pointer,link.getBoundingClientRect());
    return Math.pow(1-clamp(d/255,0,1),1.65);
  }
  document.addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY};},{passive:true});
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget)pointer=null;});
  window.addEventListener('blur',()=>{pointer=null;focus=false;});
  if(link) {
    link.addEventListener('focus',()=>focus=true);
    link.addEventListener('blur',()=>focus=false);
  }
  const description=document.querySelector('.cursed-description');
  const original=description ? description.textContent : '';

  function writeState(now,p) {
    const style=body.style;
    const e=energy;
    const gentle=reduced.matches;
    const shift=(stage===4||gentle) ? 0 : (Math.sin(now*.0016)*1.1+noise*burst*2.5)*e;
    style.setProperty('--rift-energy',e.toFixed(3));
    style.setProperty('--rift-pane',mix([203,195,156],[124,49,55],e*(stage===0?.32:.65)));
    style.setProperty('--rift-edge',mix([107,99,72],[130,28,39],e*.94));
    style.setProperty('--rift-link',mix([49,99,156],[179,47,58],e));
    style.setProperty('--rift-tint',(e*(stage===0?.45:.68)).toFixed(3));
    style.setProperty('--rift-ghost',(e*(stage===4?.13:.54)).toFixed(3));
    style.setProperty('--rift-title-shadow','rgba(160,41,52,'+(e*.70).toFixed(3)+')');
    style.setProperty('--rift-shift',shift.toFixed(2)+'px');
    style.setProperty('--rift-return-shift',(-shift*.8).toFixed(2)+'px');
    style.setProperty('--rift-skew',((gentle?0:burst*noise*e*.7)).toFixed(2)+'deg');
    if(link) {
      const r=link.getBoundingClientRect();
      veil.style.setProperty('--rift-origin-x',(r.left+r.width/2)+'px');
      veil.style.setProperty('--rift-origin-y',(r.top+r.height/2)+'px');
    }
    // A hesitant, intermittent typographic break: no new narrative is invented.
    if(description) {
      const shouldBreak=!gentle && p>.63 && hold>.5 && burst>.22;
      const current=shouldBreak ? original.replace(/does not/i,'d̷o̴e̶s n̷o̶t') : original;
      if(description.textContent!==current) description.textContent=current;
    }
  }

  function tear(now) {
    if(now<nextTear) return;
    nextTear=now+700+Math.random()*1450;
    if(reduced.matches || stage===4 || energy<.2) return;
    burst=.6+Math.random()*.4; noise=Math.random()*2-1;
    const anchor=link ? link.getBoundingClientRect() : {top:innerHeight/2};
    strips.forEach((el,i)=>{
      const around=anchor.top+(Math.random()-.5)*innerHeight*.78;
      el.style.top=clamp(around,0,innerHeight-8)+'px';
      el.style.height=(1+Math.random()*(i===0?9:4))+'px';
      el.style.opacity=(energy*(.08+Math.random()*.25)).toFixed(3);
    });
    lastTear=now;
  }
  function frame(now) {
    if(now-last<30) {requestAnimationFrame(frame);return;}
    const dt=clamp((now-last)/1000,0,.1);
    last=now;
    const p=proximity();
    hold=clamp(hold+dt*(p>.60?.8:-1.1),0,1);
    const target=base+(1-base)*p*(.73+hold*.27);
    const speed=target>energy?4.6:2.5;
    energy=lerp(energy,target,1-Math.exp(-dt*speed));
    if(energy<.002)energy=0;
    tear(now);
    burst*=Math.exp(-dt*2.8);
    if(now-lastTear>270 || energy<.18) strips.forEach(el=>{el.style.opacity='0';});
    writeState(now,p);
    requestAnimationFrame(frame);
  }
  writeState(last,0);
  requestAnimationFrame(frame);

  // Deliberately remove interface pieces only in the recursive copies.
  // data-rift-remove contains a delay in seconds; the link itself is never removed.
  if(stage>0 && stage<4) {
    for(const element of document.querySelectorAll('[data-rift-remove]')) {
      const delay=Number(element.dataset.riftRemove);
      if(!Number.isFinite(delay)||delay<0)continue;
      setTimeout(()=>{
        if(element.contains(document.activeElement)&&link)link.focus();
        element.inert=true;
        element.setAttribute('aria-hidden','true');
        element.style.maxHeight=element.getBoundingClientRect().height+'px';
        requestAnimationFrame(()=>{
          element.classList.add('rift-eroding');
          setTimeout(()=>element.remove(),reduced.matches?750:3300);
        });
      },delay*1000);
    }
  }
})();
