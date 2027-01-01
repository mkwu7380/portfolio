/* Role-condition form — the contact page's "is this the right role" check.
 *
 * Three questions, each with a weighted answer. The verdict is a summary
 * for both sides, so it says what it means rather than just yes or no.
 * It runs entirely in the browser; nothing is submitted anywhere.
 */

import { calm, need } from './dom.js';

/* Each answer carries a verdict and the reason behind it. */
interface Answer { weight: number; verdict: string; note: string }

const ANSWERS: Record<string, Record<string, Answer>> = {
  q1: {
    yes: {
      weight: 2,
      verdict: 'This looks worth a conversation.',
      note: 'A role that owns production code is the one I am after — that is where the last three years went.',
    },
    unsure: {
      weight: 1,
      verdict: 'Probably worth a conversation.',
      note: 'If the ownership is not clear yet, the first call is usually what settles it.',
    },
    no: {
      weight: -2,
      verdict: 'Probably not a fit.',
      note: 'Without production ownership the work drifts into coordination, which is not what I am looking for.',
    },
  },
  q2: {
    yes: {
      weight: 2,
      verdict: 'Location works.',
      note: 'Hong Kong based, no sponsorship needed — no relocation on my side.',
    },
    hybrid: {
      weight: 1,
      verdict: 'Location probably works.',
      note: 'Hybrid is workable as long as the on-site days are in Hong Kong.',
    },
    no: {
      weight: -2,
      verdict: 'Location does not work.',
      note: 'Outside Hong Kong I would need visa sponsorship, so this is a no on my side.',
    },
  },
  q3: {
    native: {
      weight: 2,
      verdict: 'The surface matches.',
      note: 'Native iOS and watchOS is the deepest part of my work — HealthKit, Core Motion, SwiftUI.',
    },
    backend: {
      weight: 2,
      verdict: 'The surface matches.',
      note: 'Backend services and APIs are the other half — Django, Node, REST, and the pipelines behind them.',
    },
    no: {
      weight: -1,
      verdict: 'The surface is a stretch.',
      note: 'I could still do it, but it would be the least interesting part of my week.',
    },
  },
};

export function initFitForm() {
  const form = document.querySelector<HTMLFormElement>('#fitForm');
  if (!form) return;

  const verdictEl = need(document, '#fitVerdict');
  const noteEl = need(document, '#fitNote');
  const outcomeEl = need(document, '#fitOutcome');
  const resetEl = document.getElementById('fitReset');

  function answers() {
    const out: Record<string, string | null> = {};
    for (const name of Object.keys(ANSWERS)) {
      const checked = form!.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
      out[name] = checked ? checked.value : null;
    }
    return out;
  }

  function unanswered(a: Record<string, string | null>) {
    return Object.keys(ANSWERS).filter((k) => !a[k]);
  }

  function render() {
    const a = answers();
    const missing = unanswered(a);

    if (missing.length) {
      outcomeEl.classList.remove('is-yes', 'is-no', 'is-maybe');
      verdictEl.textContent = `Answer the three questions above — ${missing.length} left.`;
      noteEl.textContent = 'The verdict is a guideline for both of us, not a gate.';
      return;
    }

    const parts = Object.keys(ANSWERS).map((k) => ANSWERS[k][a[k]!]);
    const total = parts.reduce((sum, p) => sum + p.weight, 0);

    let verdict: string;
    let tone: string;
    // A plain no on production code or on the city is a no, whatever else fits.
    if (parts.some((p) => p.weight <= -2)) {
      verdict = 'This one is probably not a fit.';
      tone = 'is-no';
    } else if (total >= 5) {
      verdict = 'This looks like a fit.';
      tone = 'is-yes';
    } else if (total >= 2) {
      verdict = 'Worth a conversation, with one caveat.';
      tone = 'is-maybe';
    } else {
      verdict = 'This one is probably not a fit.';
      tone = 'is-no';
    }

    // The caveat is the weakest answer of the three, because that is the
    // part worth raising on the call.
    const weakest = parts.slice().sort((x, y) => x.weight - y.weight)[0];
    const best = parts.slice().sort((x, y) => y.weight - x.weight)[0];

    outcomeEl.classList.remove('is-yes', 'is-no', 'is-maybe');
    outcomeEl.classList.add(tone);
    verdictEl.textContent = verdict;
    noteEl.textContent = weakest.weight <= -2 ? weakest.note
      : `${best.note} ${weakest.weight < 2 ? weakest.note : ''}`.trim();
  }

  form.addEventListener('change', render);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
    const missing = unanswered(answers());
    if (missing.length) {
      const first = form.querySelector<HTMLInputElement>(`input[name="${missing[0]}"]`);
      if (first) first.focus();
      return;
    }
    outcomeEl.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  });

  if (resetEl) {
    resetEl.addEventListener('click', () => {
      form.reset();
      render();
      const first = form.querySelector<HTMLInputElement>('input[type="radio"]');
      if (first) first.focus();
    });
  }

  render();
}
