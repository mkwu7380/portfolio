#!/usr/bin/env python3
"""Measure the rendered pages against the demolab design limits.

Serves the repo on a private local port, injects a probe into each page, renders
it with headless Chrome (fonts and CSS really load) and reads the probe back out
of the dumped DOM (rendered chip count included). Static checks (kickers, em-dashes, transition: all,
token contrast) run on the files.

  python3 tools/site/audit_style.py            # table + exit code
  python3 tools/site/audit_style.py --json     # machine-readable

Exit 0 = every limit met, 1 = at least one limit exceeded, 2 = could not render.
Limits come from docs/STYLE-PLAN.md section 1.
"""
import functools
import http.server
import json
import os
import re
import subprocess
import sys
import threading

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
PAGES = ['index', 'work', 'about', 'contact', 'hire']
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')

# Chips are enforced on the home page only: the work page's platform pills sit
# beside the platform filter by design, and they are reported for every page.
LIMITS = {'families': 2, 'bodySizes': 4, 'tinyAbove': 0, 'kickers': 0, 'chips': 0,
          'transitionAll': 0, 'minContrast': 4.5, 'h1WidthPct': 60}

PROBE = r"""<script>
setTimeout(() => {
  const vh = innerHeight, hero = document.querySelector('.hero');
  const heroEnd = hero ? hero.getBoundingClientRect().bottom + scrollY : vh;
  const sizes = {}, fams = {}, tiny = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('script,style,noscript,[hidden],[aria-hidden="true"]')) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (!own) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (el.closest('.sr-only, .visually-hidden')) continue;
    const fs = parseFloat(cs.fontSize), top = r.top + scrollY;
    const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    fams[fam] = (fams[fam] || 0) + 1;
    if (top > heroEnd && !el.closest('header.site-nav, nav, footer, h1, .brand, pre, code, kbd'))
      sizes[fs] = (sizes[fs] || 0) + 1;
    if (top < vh && r.bottom > 0 && fs < 13 && !el.closest('.skip-link, kbd'))
      tiny.push(fs + 'px ' + el.textContent.trim().slice(0, 28));
  }
  // A chip is what the reader sees as one: a short, visible, non-interactive
  // label drawn as a rounded box. Class names are no guide: hidden fallback
  // markup and plain-text stack lines carry "tag" classes too, and controls
  // (filters, buttons, links) are allowed to look like controls.
  let chips = 0;
  for (const el of document.querySelectorAll('body span, body li, body div, body p, body small, body em')) {
    if (el.closest('a, button, label, input, select, [role="button"], [hidden], [aria-hidden="true"]')) continue;
    const t = el.textContent.trim();
    if (!t || t.length > 40 || el.children.length) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!r.width || cs.display === 'none' || cs.visibility === 'hidden') continue;
    const boxed = parseFloat(cs.borderTopWidth) > 0 || cs.backgroundColor !== 'rgba(0, 0, 0, 0)';
    if (boxed && parseFloat(cs.borderTopLeftRadius) >= 6) chips++;
  }
  const h1 = document.querySelector('h1'), hr = h1 && h1.getBoundingClientRect();
  const out = document.createElement('script');
  out.type = 'application/json'; out.id = '__audit';
  out.textContent = JSON.stringify({vw: innerWidth, vh, fams, sizes, tiny, chips,
    h1: h1 ? {fs: parseFloat(getComputedStyle(h1).fontSize), widthPct: Math.round(hr.width / innerWidth * 100)} : null});
  document.body.appendChild(out);
}, 2500);
</script>"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def send_head(self):
        path = self.translate_path(self.path.split('?')[0])
        if path.endswith('.html') and os.path.isfile(path):
            body = open(path, encoding='utf-8').read().replace('</body>', PROBE + '</body>', 1).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            import io
            return io.BytesIO(body)
        return super().send_head()


def render(port, page):
    url = 'http://127.0.0.1:%d/%s.html' % (port, page)
    proc = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                           '--window-size=1440,900', '--virtual-time-budget=6000',
                           '--dump-dom', url], capture_output=True, text=True, timeout=90)
    m = re.search(r'<script type="application/json" id="__audit">(.*?)</script>', proc.stdout, re.S)
    if not m:
        raise RuntimeError('probe did not report on %s' % page)
    return json.loads(m.group(1))


def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    hi, lo = sorted([lum(a), lum(b)], reverse=True)
    return round((hi + 0.05) / (lo + 0.05), 2)


def token_contrast():
    css = open(os.path.join(ROOT, 'assets/css/style.css'), encoding='utf-8').read()
    root = css[css.index(':root'):css.index('}', css.index(':root'))]
    tok = dict(re.findall(r'--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})', root))
    bg = tok.get('bg') or tok.get('paper')
    text = [k for k in tok if re.match(r'(ink|text|muted|faint|accent)', k)]
    return {k: contrast(tok[k], bg) for k in text}


def static_counts(page):
    html = open(os.path.join(ROOT, page + '.html'), encoding='utf-8').read()
    return {'kickers': len(re.findall(r'class="[^"]*\b(kicker|eyebrow)\b', html)),
            'emdash': html.count('\u2014')}


def main():
    as_json = '--json' in sys.argv
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    port = srv.server_address[1]
    report, fails = {}, []
    try:
        for p in PAGES:
            r = render(port, p)
            r.update(static_counts(p))
            report[p] = r
    except Exception as exc:
        print('render failed: %s' % exc, file=sys.stderr)
        sys.exit(2)
    finally:
        srv.shutdown()
    css = ''.join(open(os.path.join(ROOT, 'assets/css', f), encoding='utf-8').read()
                  for f in os.listdir(os.path.join(ROOT, 'assets/css')) if f.endswith('.css'))
    t_all = len(re.findall(r'transition\s*:\s*all\b', css))
    tokens = token_contrast()

    for p, r in report.items():
        checks = [('families', len(r['fams'])), ('bodySizes', len(r['sizes'])),
                  ('tinyAbove', len(r['tiny'])), ('kickers', r['kickers'])]
        for k, v in checks:
            if v > LIMITS[k]:
                fails.append('%s: %s=%s (limit %s)' % (p, k, v, LIMITS[k]))
        if p == 'index' and r['chips'] > LIMITS['chips']:
            fails.append('index: %d chips rendered (limit %d)' % (r['chips'], LIMITS['chips']))
        if p == 'index' and r['h1'] and r['h1']['widthPct'] < LIMITS['h1WidthPct']:
            fails.append('index: h1 spans %s%% (want >= %s%%)' % (r['h1']['widthPct'], LIMITS['h1WidthPct']))
    if t_all:
        fails.append('css: transition: all x%d' % t_all)
    for k, v in tokens.items():
        if v < LIMITS['minContrast']:
            fails.append('token --%s contrast %s < %s' % (k, v, LIMITS['minContrast']))

    if as_json:
        print(json.dumps({'pages': report, 'transitionAll': t_all, 'tokens': tokens, 'fails': fails}, indent=1))
    else:
        print('%-8s %-5s %-6s %-5s %-6s %-6s %-6s %s' % ('page', 'fam', 'sizes', 'tiny', 'kick', 'chips', 'emdash', 'h1'))
        for p, r in report.items():
            print('%-8s %-5d %-6d %-5d %-6d %-6d %-6d %s%% @ %spx' % (
                p, len(r['fams']), len(r['sizes']), len(r['tiny']), r['kickers'], r['chips'],
                r['emdash'], r['h1']['widthPct'] if r['h1'] else '-', r['h1']['fs'] if r['h1'] else '-'))
            print('         families: %s' % ', '.join(sorted(r['fams'])))
            print('         sizes:    %s' % ' '.join('%gpx' % s for s in sorted(map(float, r['sizes']))))
            if r['tiny']:
                print('         tiny:     %s' % ' | '.join(r['tiny'][:6]))
        print('transition: all = %d' % t_all)
        print('token contrast: %s' % ', '.join('--%s %s' % kv for kv in tokens.items()))
        print('\n%s' % ('PASS' if not fails else 'FAIL (%d)\n  ' % len(fails) + '\n  '.join(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
