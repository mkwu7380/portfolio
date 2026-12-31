/* The work you can try.
 *
 * [data-play] holds one panel per job or project and a row of names that link
 * to them. With JS the names swap one panel in at a time and the address
 * follows; without it they are ordinary in-page links and every panel shows.
 *
 * Each [data-demo] is a small model of one idea from that work. Nothing in
 * here is an employer's code, screen or data, and nothing leaves the page.
 */

import { all, calm, need } from './dom.js';
import { openViewer } from './components/zoom.js';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));

// A control that was switched off or hidden while a demo ran drops the
// keyboard's place on the page; put it back unless the visitor moved on.
const refocus = (el: HTMLElement) => { if (document.activeElement === document.body) el.focus({ preventScroll: true }); };

/* ------------------------------------------------------- pick a panel */
function initStage(root: HTMLElement) {
  const names = all<HTMLAnchorElement>(root, '.play-names a');
  const panels = all(root, '.play-panel');
  const row = need(root, '.play-names');
  const idOf = (a: HTMLAnchorElement) => a.hash.slice(1);

  function show(id: string) {
    if (!panels.some((p) => p.id === id)) return false;
    panels.forEach((p) => p.classList.toggle('on', p.id === id));
    names.forEach((a) => {
      const on = idOf(a) === id;
      if (on) {
        a.setAttribute('aria-current', 'true');
        // Only the row itself may move, never the page.
        if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: a.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
      } else a.removeAttribute('aria-current');
    });
    return true;
  }

  root.classList.add('is-stage');
  names.forEach((a, i) => {
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      show(idOf(a));
      history.replaceState(history.state, '', a.hash);
    });
    a.addEventListener('keydown', (e) => {
      const step = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key];
      if (!step) return;
      e.preventDefault();
      const next = names[(i + step + names.length) % names.length];
      next.focus({ preventScroll: true });
      next.click();
    });
  });

  const fromHash = () => {
    const id = location.hash.slice(1);
    // Land on the panel itself, so the whole demo is on screen.
    if (id && show(id)) document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  show(panels[0].id);
  fromHash();
  window.addEventListener('hashchange', fromHash);
  // On load the browser jumps to where the panel sat before the others were hidden.
  if (document.readyState !== 'complete') window.addEventListener('load', () => requestAnimationFrame(fromHash), { once: true });
}

/* ------------------------------------------- the phones: swipe and tilt */
function phone(el: HTMLElement) {
  const strip = need(el, '.phone-strip');
  const body = need(el, '.phone');
  const tabs = all(el, '.phone-tabs button');
  const n = tabs.length;
  let at = 0, from: number | null = null, dx = 0;

  const place = (drag = 0) => { strip.style.transform = `translateX(calc(${-at * 100}% + ${drag}px))`; };
  function go(i: number) {
    at = Math.max(0, Math.min(n - 1, i));
    place();
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === at)));
    [...strip.children].forEach((im, k) => im.setAttribute('aria-hidden', String(k !== at)));
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));

  body.addEventListener('pointerdown', (e) => {
    from = e.clientX;
    dx = 0;
    body.setPointerCapture(e.pointerId);
    strip.classList.add('held');
  });
  body.addEventListener('pointermove', (e) => {
    if (from === null) return;
    const w = strip.clientWidth;
    dx = Math.max(-w, Math.min(w, e.clientX - from));
    const edge = (at === 0 && dx > 0) || (at === n - 1 && dx < 0);
    place(edge ? dx / 4 : dx);
  });
  const enlarge = () => openViewer(all<HTMLImageElement>(strip, 'img').map((im) => ({ src: im.currentSrc || im.src, alt: im.alt })), at);
  const drop = (e: PointerEvent) => {
    if (from === null) return;
    from = null;
    strip.classList.remove('held');
    // A tap opens the screen full size; a swipe moves to the next one.
    if (e.type === 'pointerup' && Math.abs(dx) < 6) enlarge();
    else go(Math.abs(dx) > 40 ? at - Math.sign(dx) : at);
  };
  const bigger = document.createElement('button');
  bigger.type = 'button';
  bigger.className = 'btn btn-ghost phone-zoom';
  bigger.textContent = 'See it bigger';
  bigger.addEventListener('click', enlarge);
  el.append(bigger);
  body.addEventListener('pointerup', drop);
  body.addEventListener('pointercancel', drop);

  // The phone turns towards a mouse; a finger swipes instead.
  if (!calm && matchMedia('(hover:hover)').matches) {
    el.addEventListener('pointermove', (e) => {
      if (from !== null) return;
      const r = el.getBoundingClientRect(), part = (v: number) => Math.max(0, Math.min(1, v)) - 0.5;
      body.style.setProperty('--ry', `${part((e.clientX - r.left) / r.width) * 34}deg`);
      body.style.setProperty('--rx', `${-part((e.clientY - r.top) / r.height) * 16}deg`);
    });
    el.addEventListener('pointerleave', () => {
      body.style.removeProperty('--ry');
      body.style.removeProperty('--rx');
    });
  }
  go(0);
}

/* ---------------------------------------- Octopus: sign-in and the bridge */
function signin(el: HTMLElement) {
  const $ = (s: string) => need(el, s);
  const say = $('.demo-say'), web = $('.web-n'), native = $('.native-n'), wire = $('.wire');
  const first = native.textContent;
  let n = 1;
  const go = (s: string, next?: string) => { el.dataset.step = s; if (next) setTimeout(() => refocus($(`[data-go=${next}]`)), 50); };
  $('[data-go=smart]').addEventListener('click', () => {
    go('smart', 'approve');
    say.textContent = 'The first app has handed over to the identity app. Approve to go back.';
  });
  $('[data-go=approve]').addEventListener('click', async () => {
    go('swap');
    say.textContent = 'Back in the first app with a one-time code. It trades the code for a token.';
    await wait(1500);
    say.textContent = 'The token goes into the Keychain, the locked store on the iPhone.';
    await wait(1500);
    go('in', 'send');
    say.textContent = 'Signed in. The top half is a web page, the bottom half is native. Send a number across.';
  });
  all(el, '[data-add]').forEach((b) => b.addEventListener('click', () => {
    n = Math.max(1, Math.min(9, n + Number(b.dataset.add)));
    web.textContent = String(n);
  }));
  $('[data-go=send]').addEventListener('click', async () => {
    const sent = n;
    wire.classList.remove('run');
    void wire.offsetWidth;
    wire.classList.add('run');
    await wait(550);
    if (el.dataset.step !== 'in') return; // signed out meanwhile
    native.textContent = String(sent);
    say.textContent = `The page called the bridge with ${sent}, and Swift received it.`;
  });
  $('[data-go=reset]').addEventListener('click', () => {
    go('out', 'smart');
    n = 1;
    web.textContent = '1';
    native.textContent = first;
    say.textContent = 'Press the button in the phone to start.';
  });
}

/* ------------------------------------------- Hang Seng: a race condition */
type Beat = [lane: number, text: string, balance?: string];
function race(el: HTMLElement) {
  const lock = need<HTMLInputElement>(el, 'input'), run = need<HTMLButtonElement>(el, '.btn'), say = need(el, '.demo-say');
  const total = need(el, '.race-total'), lanes = all(el, '.race-lane ol');
  const steps: Record<'on' | 'off', Beat[][]> = {
    // [lane, text, balance afterwards]
    off: [[[0, 'Reads 1,000'], [1, 'Reads 1,000']], [[0, 'Takes off 100'], [1, 'Takes off 100']], [[0, 'Writes 900', '900']], [[1, 'Writes 900', '900']]],
    on: [[[0, 'Reads 1,000'], [1, 'Waits']], [[0, 'Takes off 100']], [[0, 'Writes 900', '900']], [[1, 'Reads 900']], [[1, 'Takes off 100']], [[1, 'Writes 800', '800']]],
  };
  function clear() {
    lanes.forEach((l) => l.replaceChildren());
    total.textContent = '1,000';
    el.classList.remove('bad', 'good');
  }
  run.addEventListener('click', async () => {
    clear();
    run.disabled = lock.disabled = true;
    say.textContent = 'Both payments are running at the same moment.';
    for (const beat of steps[lock.checked ? 'on' : 'off']) {
      for (const [lane, text, now] of beat) {
        const li = document.createElement('li');
        li.textContent = text;
        lanes[lane].append(li);
        if (now) total.textContent = now;
      }
      await wait(650);
    }
    el.classList.add(lock.checked ? 'good' : 'bad');
    say.textContent = lock.checked
      ? 'Right: 800. The second payment waited its turn.'
      : 'Wrong: 900. Two payments left, but only one was counted. Turn the lock on and try again.';
    run.disabled = lock.disabled = false;
    refocus(run);
  });
  lock.addEventListener('change', () => {
    clear();
    say.textContent = lock.checked ? 'Lock on. Only one payment may touch the balance at a time.' : 'Lock off. Both payments may touch the balance at once.';
  });
}

/* ----------------------------------------------- GreenTomato: the cache */
function cache(el: HTMLElement) {
  const list = need(el, '.rows'), open = need<HTMLButtonElement>(el, '.btn'), off = need<HTMLInputElement>(el, 'input'), say = need(el, '.demo-say');
  const forget = need<HTMLButtonElement>(el, '[data-go=forget]');
  let saved = false;
  open.addEventListener('click', async () => {
    open.disabled = off.disabled = forget.disabled = true;
    list.className = 'rows';
    await wait(120);
    if (saved) {
      list.className = 'rows full';
      say.textContent = off.checked ? 'No signal, and the list still opens. It came from the phone.' : 'Opened at once from the copy on the phone. No waiting.';
    } else if (off.checked) {
      list.className = 'rows none';
      say.textContent = 'No signal and nothing saved yet. Turn the signal back on and open it once.';
    } else {
      list.className = 'rows loading';
      say.textContent = 'First time: asking the server.';
      await wait(1600);
      list.className = 'rows full';
      saved = true;
      say.textContent = 'Loaded, and a copy is saved on the phone. Open it again, or turn off the signal first.';
    }
    open.disabled = off.disabled = forget.disabled = false;
    refocus(open);
    open.textContent = 'Open it again';
  });
  forget.addEventListener('click', () => {
    saved = false;
    list.className = 'rows';
    open.textContent = 'Open the list';
    say.textContent = 'Saved copy deleted.';
  });
}

/* ------------------------------------------------ job pipeline: approve */
type Card = [title: string, from: string, fit: string, check: string];
interface Deck {
  cards: Card[]; yes: string; again: string; approved: string; skipped: string; ask: string; end: string;
  count(kept: number, skipped: number): string;
}
const JOBS: Card[] = [
  ['iOS Developer', 'Example Bank', 'Fits: SwiftUI, unit tests', 'My CV backs every line in the letter.'],
  ['Android Lead', 'Example Telecom', 'Weak fit: mostly Kotlin', 'Fact check removed “five years of Android”. My CV does not say that.'],
  ['Mobile Engineer', 'Example Transit', 'Fits: OAuth, WebView bridge', 'My CV backs every line in the letter.'],
];
const DECKS: Record<string, Deck> = {
  jobs: {
    cards: JOBS, yes: 'Approve', again: 'Deal again', approved: 'Approved.', skipped: 'Skipped.',
    ask: 'Swipe right to approve, left to skip.',
    count: (a, b) => `${a} approved, ${b} skipped`,
    end: 'Each approved job opens as a filled-in form or an email. Nothing is sent before a person says so.',
  },
  hire: {
    cards: [
      ['搬屋查詢', '陳小姐，沙田往荃灣', '報價草稿：$3,200', '由相片數到 18 箱，有電梯。'],
      ['印刷訂單', '李先生，名片 500 張', '入數紙：$480，金額相符', '檔案解像度足夠，可以付印。'],
      ['改期要求', '黃太，星期六下午', '建議：改到星期日 3 時', '星期六已滿，星期日有位。'],
    ],
    yes: '批准', again: '再試一次', approved: '已批准。', skipped: '已略過。',
    ask: '向右掃是批准，向左掃是略過。',
    count: (a, b) => `批准 ${a} 個，略過 ${b} 個`,
    end: '批准了的才會回覆客人，略過的留給你親自處理。',
  },
};
function approve(el: HTMLElement) {
  const words = DECKS[el.dataset.deck || 'jobs'], cards = words.cards;
  const deck = need(el, '.deck'), say = need(el, '.demo-say');
  const yes = need(el, '[data-go=yes]'), no = need(el, '[data-go=no]');
  let i = 0, kept = 0, card: HTMLElement | null = null, from: number | null = null, dx = 0, busy = false;

  function deal() {
    deck.replaceChildren();
    card = null;
    if (i >= cards.length) {
      const p = document.createElement('p');
      p.className = 'deck-end';
      p.textContent = words.count(kept, cards.length - kept);
      deck.append(p);
      say.textContent = words.end;
      yes.textContent = words.again;
      no.hidden = true;
      return;
    }
    card = document.createElement('div');
    card.className = 'job';
    const [title, firm, fit, check] = cards[i];
    for (const [tag, text] of [['h4', title], ['p', firm], ['p', fit], ['p', check]]) {
      const n = document.createElement(tag);
      n.textContent = text;
      card.append(n);
    }
    deck.append(card);
  }
  async function decide(ok: boolean) {
    if (busy) return;
    if (!card) {
      if (i >= cards.length) { i = kept = 0; no.hidden = false; yes.textContent = words.yes; say.textContent = words.ask; deal(); }
      return;
    }
    const c = card;
    card = null;
    c.classList.remove('held');
    c.style.transform = `translateX(${ok ? 130 : -130}%) rotate(${ok ? 14 : -14}deg)`;
    c.style.opacity = '0';
    kept += ok ? 1 : 0;
    i += 1;
    say.textContent = ok ? words.approved : words.skipped;
    busy = true;
    await wait(260);
    deal();
    // The end card stays a moment, so a double click cannot skip it.
    if (!card) await wait(500);
    busy = false;
    refocus(yes);
  }
  yes.addEventListener('click', () => decide(true));
  no.addEventListener('click', () => decide(false));
  deck.addEventListener('pointerdown', (e) => {
    if (!card) return;
    from = e.clientX;
    dx = 0;
    deck.setPointerCapture(e.pointerId);
    card.classList.add('held');
  });
  deck.addEventListener('pointermove', (e) => {
    if (from === null || !card) return;
    dx = e.clientX - from;
    card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
  });
  const drop = () => {
    if (from === null) return;
    from = null;
    if (!card) return;
    card.classList.remove('held');
    if (Math.abs(dx) > 70) decide(dx > 0);
    else card.style.transform = '';
  };
  deck.addEventListener('pointerup', drop);
  deck.addEventListener('pointercancel', drop);
  deal();
}

/* ------------------------------------ image pipeline: noise to a picture */
// How dark the picture is at x, y (both 0 to 1).
type Shape = (x: number, y: number) => number;
const PICTURES: Record<string, Shape> = {
  cat: (x, y) => {
    const e = (cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
    if (e(0.4, 0.52, 0.035, 0.06) || e(0.6, 0.52, 0.035, 0.06) || e(0.5, 0.63, 0.03, 0.02)) return 0;
    const ear = (cx: number) => y > 0.16 && y < 0.42 && Math.abs(x - cx) < (y - 0.16) * 0.42;
    return e(0.5, 0.56, 0.27, 0.25) || ear(0.32) || ear(0.68) ? 0.95 : 0.06;
  },
  peak: (x, y) => {
    if ((x - 0.76) ** 2 + (y - 0.24) ** 2 < 0.008) return 0.9;
    const a = 0.24 + Math.abs(x - 0.42) * 1.15, b = 0.46 + Math.abs(x - 0.78) * 1.0;
    if (y > a) return y < a + 0.1 ? 0.12 : x > 0.42 ? 0.95 : 0.55;
    return y > b ? 0.75 : 0.05;
  },
  wave: (x, y) => {
    const s = 0.42 + 0.09 * Math.sin(x * 9 + 0.6);
    return y < s ? ((x - 0.3) ** 2 + (y - 0.2) ** 2 < 0.007 ? 0.9 : 0.04) : 0.35 + 0.6 * (0.5 + 0.5 * Math.sin((y - s) * 46 + Math.sin(x * 9) * 1.4));
  },
};
function render(el: HTMLElement) {
  const canvas = need<HTMLCanvasElement>(el, 'canvas'), k = canvas.getContext('2d')!, say = need(el, '.demo-say');
  const run = need<HTMLButtonElement>(el, '.btn'), power = need<HTMLInputElement>(el, 'input'), pick = need<HTMLSelectElement>(el, 'select'), steps = all(el, '.pipe li');
  const N = 44, S = canvas.width / N;
  let seed = 7;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  function draw(shape: Shape, noise: number[], t: number) {
    k.fillStyle = '#fff';
    k.fillRect(0, 0, canvas.width, canvas.height);
    k.fillStyle = '#000';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = noise[y * N + x] * (1 - t) + shape((x + 0.5) / N, (y + 0.5) / N) * t;
      k.beginPath();
      k.arc((x + 0.5) * S, (y + 0.5) * S, Math.sqrt(d) * S * 0.54, 0, 7);
      k.fill();
    }
  }
  const noise = () => Array.from({ length: N * N }, rand);
  const light = (i: number) => steps.forEach((s, j) => s.classList.toggle('on', j <= i));
  const route = () => { steps[1].textContent = power.checked ? 'Paint it at home' : 'Paint it in the cloud'; };
  power.addEventListener('change', () => {
    route();
    say.textContent = power.checked ? 'The home machine is on, so the picture is made there.' : 'The home machine is off, so the job goes to a cloud model.';
  });
  run.addEventListener('click', async () => {
    run.disabled = power.disabled = pick.disabled = true;
    const shape = PICTURES[pick.value], n = noise();
    light(0);
    draw(shape, n, 0);
    await wait(500);
    light(1);
    say.textContent = 'It starts as noise and is cleaned up step by step.';
    const T = calm ? 1 : 24;
    for (let i = 1; i <= T; i++) { draw(shape, n, (i / T) ** 1.6); await wait(70); }
    light(2);
    await wait(500);
    light(3);
    say.textContent = `Checked and delivered${power.checked ? '' : ', although the home machine was off'}.`;
    run.disabled = power.disabled = pick.disabled = false;
    refocus(run);
  });
  route();
  // Open on a finished picture: bare noise looks like a code to scan.
  draw(PICTURES.cat, noise(), 1);
}

/* --------------------------------------- campus_api: who may do what */
// These answers follow the permission rules in the project.
type Role = 'none' | 'student' | 'teacher' | 'admin';
const RULES: Record<string, { path: string } & Record<Role, number>> = {
  list: { path: 'courses/list', none: 401, student: 200, teacher: 200, admin: 200 },
  create: { path: 'courses/create', none: 401, student: 403, teacher: 201, admin: 201 },
  grades: { path: 'grades/list', none: 401, student: 403, teacher: 200, admin: 200 },
};
const MEANS: Record<number, string> = {
  200: 'Allowed. Here is the data.',
  201: 'Allowed. The course is created.',
  401: 'Refused. The server does not know who is asking.',
  403: 'Refused. The server knows who is asking, and that role may not do this.',
};
function access(el: HTMLElement) {
  const out = need(el, '.api-code'), path = need(el, '.api-path'), say = need(el, '.demo-say');
  const val = (n: string) => need<HTMLInputElement>(el, `input[name=${n}]:checked`).value;
  const update = () => {
    const rule = RULES[val('api-what')], code = rule[val('api-who') as Role];
    path.textContent = `POST /api/v1/${rule.path}`;
    out.textContent = String(code);
    el.classList.toggle('no', code >= 400);
    say.textContent = MEANS[code];
  };
  el.addEventListener('change', update);
  update();
}

/* ------------------------------------- Telegram app: who gets to the Mac */
type Ask = [who: string, check: string, ok: boolean, result: string, why: string];
const ASKS: Record<string, Ask> = {
  phone: ['My phone', 'Telegram signature', true, 'Job approved', 'Telegram signed who opened the app. The signature is right and it is me, so the Mac does it.'],
  stranger: ["A stranger's phone", 'Telegram signature', false, 'My Mac', 'Telegram signed this one too, but for another person. The app shows them nothing.'],
  pc: ['My PC', 'SSH key', true, 'Question answered', "The PC's key may start two programs on the Mac. Asking a question is one of them."],
  shell: ['My PC', 'SSH key', false, 'My Mac', 'Same key, but a terminal is not on its list. Refused, and nothing reaches a shell.'],
};
function gate(el: HTMLElement) {
  const box = need(el, '.gate'), say = need(el, '.demo-say'), buttons = all<HTMLButtonElement>(el, '[data-ask]');
  const [from, door, mac] = ['.gate-from', '.gate-door', '.gate-mac'].map((s) => need(el, s));
  buttons.forEach((b) => b.addEventListener('click', async () => {
    const [who, check, ok, result, why] = ASKS[b.dataset.ask!];
    buttons.forEach((x) => { x.disabled = true; });
    box.className = 'gate';
    from.textContent = who;
    door.textContent = check;
    mac.textContent = 'My Mac';
    say.textContent = 'Checking.';
    void box.offsetWidth;
    box.classList.add('go');
    await wait(900);
    box.classList.add(ok ? 'open' : 'shut');
    if (!ok) door.textContent = 'Refused';
    await wait(ok ? 500 : 0);
    mac.textContent = result;
    say.textContent = why;
    buttons.forEach((x) => { x.disabled = false; });
    refocus(b);
  }));
}

/* ---------------------------------- the whole system, and who did what */
function system(el: HTMLElement) {
  const say = need(el, '.demo-say'), parts = all(el, 'button');
  parts.forEach((b) => b.addEventListener('click', () => {
    parts.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    say.textContent = b.dataset.say ?? '';
  }));
}

const DEMOS: Record<string, (el: HTMLElement) => void> = { system, phone, signin, race, cache, approve, render, access, gate };

export function initPlay() {
  all(document, '[data-demo]').forEach((el) => DEMOS[el.dataset.demo!](el));
  all(document, '[data-play]').forEach(initStage);
}
