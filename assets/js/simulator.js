/* Agent router simulator.
 *
 * This mirrors the actual routing rules used by the Claw router in this
 * Hermes setup: a request is classified by intent and handed to the lane
 * that owns it, with the lane boundaries enforced rather than merely
 * suggested. It is a demo of the routing logic — it does not call the live
 * system.
 */

/* Each lane mirrors the real agent profile: id, the name shown to the
   visitor, the specialist role, and the profile it runs on. */
const LANES = {
  coding: {
    id: 'coding',
    name: 'Coding Bot',
    role: 'iOS · watchOS · backend · tooling',
    profile: 'ios',
    keywords: [
      'swift', 'swiftui', 'uikit', 'ios', 'iphone', 'watchos', 'watch', 'xcode',
      'healthkit', 'coremotion', 'swift concurrency', 'testflight', 'app store',
      'crash', 'bug', 'compile', 'build error', 'swiftui view', 'navstack',
      'code', 'refactor', 'debug', 'test', 'unit test', 'api', 'backend',
      'python', 'django', 'node', 'postgres', 'database', 'docker', 'ci',
      'github', 'jenkins', 'deploy', 'repository', 'commit', 'function',
      'implement', 'typescript', 'javascript', 'react', 'sql', 'git',
      'view transition', 'webgl', 'three.js', 'shader',
      'scraper', 'scrape', 'crawl', 'build', 'script', 'automation', 'automate',
      'parse', 'cli', 'tool', 'library', 'sdk',
    ],
  },
  trading: {
    id: 'trading',
    name: 'Kai',
    role: 'Trading · markets · strategy',
    profile: 'trading',
    keywords: [
      'trade', 'trading', 'backtest', 'backtesting', 'strategy', 'moving average',
      'stock', 'stocks', 'equity', 'equities', 'ticker', 'portfolio', 'position',
      'pnl', 'profit', 'loss', 'broker', 'ibkr', 'interactive brokers', 'forex',
      'crypto', 'bitcoin', 'market', 'rsi', 'macd', 'ema', 'signal',
      'buy', 'sell', 'entry point', 'stop loss', 'take profit', 'bullish', 'bearish',
      'price', 'share price', 'quote', 'market data', 'aapl', 'nasdaq', 's&p',
      'futures', 'es', 'nq', 'mnq', 'option', 'options', 'greeks', 'spread',
      'iron condor', 'session', 'position sizing', 'risk management',
    ],
  },
  sports: {
    id: 'sports',
    name: 'Sports Bot',
    role: 'Volleyball · training · match prep',
    profile: 'sports',
    keywords: [
      'volleyball', 'volley', 'spike', 'spiking', 'serve', 'reception', 'setter',
      'blocker', 'libero', 'dig', 'rotation', 'drill', 'training', 'warm up',
      'warmup', 'fitness', 'athlete', 'match', 'tournament', 'coach', 'squad',
      'periodisation', 'periodization', 'conditioning', 'match prep', 'footwork',
    ],
  },
  company: {
    id: 'company',
    name: 'Company Bot',
    role: 'Operations · business · delivery',
    profile: 'company',
    keywords: [
      'client', 'lead', 'proposal', 'quote', 'invoice', 'contract', 'business',
      'company', 'operation', 'operations', 'process', 'deliverable', 'scope',
      'estimate', 'budget', 'revenue', 'sales', 'outreach', 'meeting notes',
      'handover', 'handoff', 'onsite', 'seconded', 'stakeholder', 'okx',
    ],
  },
  personal: {
    id: 'personal',
    name: 'Claw',
    role: 'Personal tasks · research · scheduling',
    profile: 'personal',
    keywords: [
      'weather', 'forecast', 'remind', 'reminder', 'schedule', 'calendar',
      'book', 'booking', 'flight', 'hotel', 'travel', 'restaurant', 'recipe',
      'translate', 'summarise', 'summarize', 'research', 'news', 'email',
      'grocery', 'commute', 'traffic', 'newsletter',
    ],
  },
};

/* Lane priority. A request that looks like it belongs to two lanes is
   resolved by ownership, not by whoever happened to match first — the
   specialist lane wins over the general one. */
const PRIORITY = ['coding', 'trading', 'sports', 'company', 'personal'];

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'am', 'to', 'of', 'for', 'in', 'on', 'at', 'and',
  'or', 'but', 'with', 'my', 'our', 'i', 'we', 'it', 'this', 'that', 'can', 'could',
  'would', 'should', 'please', 'me', 'us', 'do', 'does', 'did', 'be', 'been',
  'make', 'made', 'need', 'want', 'get', 'give', 'help', 'how', 'what', 'why',
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+.#\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function classify(text) {
  const tokens = tokenize(text);
  const lower = text.toLowerCase();
  const scores = {};
  const hits = {};

  for (const lane of Object.values(LANES)) {
    let score = 0;
    const matched = new Set();
    for (const kw of lane.keywords) {
      if (!kw) continue;
      const parts = kw.split(' ');
      if (parts.length > 1) {
        // Multi-word keyword: look for the phrase.
        if (lower.includes(kw)) { score += 14; matched.add(kw); continue; }
        // Or every word present somewhere.
        if (parts.every((p) => tokens.includes(p))) { score += 9; matched.add(kw); continue; }
      } else if (tokens.includes(kw)) {
        score += 10;
        matched.add(kw);
      }
    }
    scores[lane.id] = score;
    hits[lane.id] = Array.from(matched);
  }

  let best = null;
  for (const id of PRIORITY) {
    if (scores[id] > 0 && (!best || scores[id] > scores[best])) best = id;
  }

  // No keyword matched: it is a general personal task.
  if (!best) {
    best = 'personal';
    hits.personal = ['general request'];
  }

  const runnerUp = PRIORITY
    .map((id) => ({ id, s: scores[id] }))
    .filter((x) => x.id !== best && x.s > 0)
    .sort((a, b) => b.s - a.s)[0];

  return {
    lane: LANES[best],
    score: scores[best],
    hits: hits[best],
    runnerUp: runnerUp ? { lane: LANES[runnerUp.id], score: runnerUp.s } : null,
    scores,
  };
}

export function initSimulator() {
  const form = document.getElementById('simForm');
  if (!form) return;

  const input = document.getElementById('simInput');
  const result = document.getElementById('simResult');
  const agentEl = document.getElementById('simAgent');
  const roleEl = document.getElementById('simRole');
  const track = document.getElementById('simTrack');
  const why = document.getElementById('simWhy');

  function render(text) {
    const r = classify(text);

    agentEl.textContent = r.lane.name;
    roleEl.textContent = r.lane.role;

    // A lane-strength bar makes the decision legible instead of magic.
    const max = Math.max(...Object.values(r.scores), 1);
    track.innerHTML = PRIORITY.map((id) => {
      const lane = LANES[id];
      const pct = Math.round((r.scores[id] / max) * 100);
      const on = id === r.lane.id;
      return `<div class="sim-lane${on ? ' is-on' : ''}">
        <span class="sim-lane-name">${lane.name}</span>
        <span class="sim-lane-bar"><i style="width:${pct}%"></i></span>
      </div>`;
    }).join('');

    const lines = [];
    lines.push(`Matched ${r.hits.length === 1 ? 'term' : 'terms'}: <strong>${r.hits.map((h) => `<code>${h}</code>`).join(', ')}</strong>`);
    lines.push(`Runs on the <strong>${r.lane.profile}</strong> profile.`);
    if (r.runnerUp) {
      lines.push(`Runner-up was ${r.runnerUp.lane.name} — ${r.lane.name} owns this intent, so it wins.`);
    } else if (r.hits.length === 1 && r.hits[0] === 'general request') {
      lines.push('No lane claimed it, so it falls to the general assistant.');
    }
    why.innerHTML = lines.map((l) => `<li>${l}</li>`).join('');

    result.hidden = false;
    result.classList.remove('is-in');
    // Force a reflow so the entrance animation replays each time.
    void result.offsetWidth;
    result.classList.add('is-in');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) { input.focus(); return; }
    render(q);
  });

  document.querySelectorAll('.sim-example').forEach((b) => {
    b.addEventListener('click', () => {
      input.value = b.dataset.q || '';
      render(input.value);
      input.focus();
    });
  });
}
