# Design system

The rules behind the site's look. The values live once, as tokens at the top of
`assets/css/style.css`. `tools/site/check_design.py` fails when a stylesheet
goes around them; `tools/site/audit_style.py` measures the rendered pages.

## Look

White, light grey and near-black, with pine green for the main button, the current
item and the Earth. No red, no blue, no gradients. The particle Earth and the particle
person are the only decoration. Glass is for what floats over a page: the bar, the CV
button and the search panel. The rest is flat. The colours are in `assets/css/theme.css`.

## Space

Nine steps. Every padding, margin and gap uses one.

| Token | Size | Use |
|---|---|---|
| `--s-1` to `--s-3` | 4, 8, 12 | inside a control |
| `--s-4`, `--s-5` | 16, 24 | inside a group |
| `--s-6`, `--s-7` | 32, 48 | between groups |
| `--s-8`, `--s-9` | 64, 96 | between sections |

A section has 96 px above and below, 64 px on a phone. Two sections on the same
paper share one gap instead of adding two.

## Type

The system font: San Francisco on Apple devices, Inter elsewhere.

| Token | Job |
|---|---|
| `--text-scene`, `--text-stop`, `--text-page`, `--text-lede` | the walk and the page heads only |
| `--text-h2` | a section |
| `--text-title` | an item inside a section: a job, an app |
| `--text-h3` | a card or a column |
| `--text-body` | reading text |
| `--text-sm` | labels and controls, never below 16 px |

A heading is always clearly smaller than the one above it in rank. Text lines
stop at `--measure`, or `--measure-s` beside a scene.

## Parts

- **Button:** `.btn` is green, `.btn-ghost` is grey. One green button per
  group, and it comes first. "Get in touch" comes before "Download CV".
- **Card:** `--r-lg` corner on the next lighter paper, no shadow, no border.
- **Control inside a card:** `--r-sm`, or `--r-full` when it is a pill.
- **Demo:** says what to press, answers in one sentence, and ends with a note on
  what is real. While it runs, every control that would confuse it is off.
- **Sheet** (`components/sheet.ts`): on a phone a panel rises from the bottom. Pull
  the handle for tall, half or closed.
- **Picture** (`components/zoom.ts`): app screens open full size. Pinch, double tap,
  wheel or buttons zoom; swipe for the next; pull down to close.
- **Gestures** (`components/gestures.ts`): a new part uses `onDrag` and `onPinch`.
- **Touch:** at least 44 px to tap, with an `::after` area if it looks smaller.

## Words and the scene

Words never run over the Earth, the person or a building.

- On the home page the words show only when the scene has nearly stopped.
- On an upright phone the scene shrinks and moves below the words (`below()` in
  `assets/ts/walk.ts`), so a longer text needs no new camera setting.
- Beside a scene, words keep to the left 42% and the scene fades before them.
- The bar is see-through only over the home scene, and has the scene's paper
  behind it.

## Changing something

1. Change the token, not the rule that uses it.
2. A new size or gap needs a new row here first.
3. Run `python3 tools/site/run_pipeline.py` and `python3 tools/site/audit_style.py`.
