"""Run with Python 3 from the forum repository. Produces static GitHub Pages files."""
from pathlib import Path
import re, os, sys
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parent
SQUARE = '\u25a0'
FINAL = SQUARE*7 + '.html'
NAMES = ['viewforum-f0-start0.html', 'viewforum-f'+SQUARE+'-start0.html',
         'view'+SQUARE*3+'um-'+SQUARE+'0.html', 'v'+SQUARE*6+'.html', FINAL]
MARK = '<!-- archive-route-v1 -->'
JS = r"""
<script>
(() => {
  const stage = Number(document.body.dataset.riftStage);
  if (!(stage >= 1 && stage <= 4)) return;
  // Change these four strings or the milliseconds per character here.
  const tape = [
    '',
    'start0_____start0_____start0_____start0_____',
    'start0___sta■t0___start0___st■rt0___',
    's■a■t0___00_7f___■■■___the_end___',
    'the_end_is_ne■er___the_■nd_is_never___■■■___'
  ][stage];
  const speed = [0, 980, 730, 480, 330][stage];
  const width = [0, 8, 12, 16, 22][stage];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let timer, offset = 0;
  function stop() { clearInterval(timer); clearTimeout(timer); }
  function advance() {
    if (document.hidden || location.hash === '#start_here') return;
    try {
      history.replaceState(history.state, '', '#' + (tape+tape).slice(offset,offset+width));
      offset = (offset+1)%tape.length;
    } catch { stop(); }
  }
  function start() {
    stop();
    if (motion.matches || document.hidden || location.hash === '#start_here') return;
    timer = setTimeout(() => {
      timer = setInterval(advance, speed);
      advance();
    }, [0,4000,2200,1200,650][stage]);
  }
  document.addEventListener('visibilitychange',start);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',e=>{if(e.persisted)start();});
  window.addEventListener('hashchange',start);
  motion.addEventListener('change',start);
  start();
})();
</script>
"""
def read(p):
    return p.read_bytes().decode('utf-8')

def main():
    src = ROOT/'cursed'
    home = ROOT/'index.html'
    old = ['index.html','02.html','03.html','end.html',FINAL]
    paths = [src/name for name in old]
    for p in [home,src/'board.js',src/'board.css',*paths]:
        if not p.is_file(): raise ValueError('Missing '+str(p)+' . Use the folder containing your forum homepage and the previous marquee update.')
    if FINAL not in read(src/'board.js'): raise ValueError('Install the previous URL marquee update first.')
    original = read(home)
    if NAMES[0] in original and all((ROOT/name).is_file() for name in NAMES):
        print('Already installed. Edit the renamed pages directly.'); return
    for name in NAMES:
        if (ROOT/name).exists(): raise ValueError('Existing file left untouched: '+name)
    mapping = dict(zip(old,NAMES))
    entry = re.compile(r'''(\bhref\s*=\s*["'])(?:\./)?cursed/index\.html(?=["'#?])''',re.I)
    updated,n = entry.subn(lambda m:m[1]+NAMES[0],original)
    if not n: raise ValueError('No cursed/index.html links found in the homepage. Nothing changed.')
    attr = re.compile(r'''(\s(?:href|src|poster)\s*=\s*)(["'])([^"']*)\2''',re.I)
    def rewrite(m):
        v=m[3]
        if not v or v.startswith(('#','/','?')) or urlsplit(v).scheme: return m[0]
        url=urlsplit(urljoin('https://example.invalid/cursed/',v))
        path=url.path.lstrip('/')
        if path.startswith('cursed/'):
            path=mapping.get(unquote(path[7:]),path)
        return m[1]+m[2]+path+('?' + url.query if url.query else '')+('#'+url.fragment if url.fragment else '')+m[2]
    pages={}
    for i,(path,name) in enumerate(zip(paths,NAMES),1):
        doc=read(path)
        if not re.search(r'''data-rift-stage=["']'''+str(i)+r'''["']''',doc): raise ValueError('Unexpected page: '+str(path))
        # Keep every byte of the artist's text apart from local resource paths.
        doc=re.sub(r'<!--.*?-->|<[^>]+>',lambda m:m[0] if m[0].startswith('<!--') else attr.sub(rewrite,m[0]),doc,flags=re.S)
        if i==4:
            doc=re.sub(r'''<a\b(?=[^>]*\brift-exit\b)[^>]*>''',lambda m:re.sub(r'''href=["'][^"']*["']''','href="'+FINAL+'"',m[0]),doc,flags=re.I)
        if i<5 and NAMES[i] not in doc: raise ValueError('Next link not found in '+str(path))
        if '</body>' not in doc: raise ValueError('Missing body end in '+str(path))
        doc=doc.replace('</body>',MARK+(JS if i<5 else '')+'</body>',1)
        pages[ROOT/name]=doc
    tmp=ROOT/'.index-route-tmp'
    if tmp.exists(): raise ValueError('Temporary file already exists. No changes made.')
    created=[]
    try:
        for path,content in pages.items():
            with path.open('xb') as f:
                created.append(path); f.write(content.encode())
        with tmp.open('xb') as f:
            created.append(tmp); f.write(updated.encode())
        os.replace(tmp,home)
    except Exception:
        for p in created: p.unlink(missing_ok=True)
        raise
    print('Installed five static pages and updated',n,'homepage links. Original sources remain in cursed/.')
    print('Story file: v' + '[six squares].html')
if __name__=='__main__':
    try: main()
    except (OSError,ValueError) as exc: sys.exit(str(exc))
