# v3 — the pipeline edition

A second, independent version of the portfolio, built next to the original at `/`.
The root site is untouched: this lives entirely in `/v3/`.

The idea: the page is one inference request. Scrolling moves the visitor through
the stack the work actually goes through — **Input → Preprocessing → Model →
Evaluation → Deploy** — and each stage changes the colour, the background
behaviour and the music.

## What is where

```
v3/
  index.html        generated page — do not edit by hand
  styles.css        all styling
  js/data.js        every word, number and link on the site (the source of truth)
  js/app.js         stage tracking, router, filters, the preprocessing demo
  js/flow.js        the live canvas: one particle field, five behaviours
  js/score.js       the generated score (WebAudio, no audio files)
  tools/gen.mjs     renders index.html from js/data.js
```

## Editing content

1. Change `js/data.js`.
2. Run `node tools/gen.mjs`.
3. Commit both files.

The generator is authoring tooling. Deployment is plain static files; nothing
runs at serve time and there is no build step on GitHub Pages.

## How the pieces work

**Background (`js/flow.js`).** One particle field. Each stage sets four weights —
grid snapping, neighbour links, streaming, speed — and the field interpolates
between them, so the same tokens scatter as raw input, snap into a lattice while
being cleaned, connect while the model runs, settle as results, then stream out
of the endpoint port at the right edge.

**Sound (`js/score.js`).** No mp3, no wav, nothing in the repo: every note is an
oscillator or a generated noise buffer, scheduled from a score written in code.
Each stage has its own maqam, tempo and layer set:

| stage | maqam | tempo | what plays |
| --- | --- | --- | --- |
| Input | Hijaz | 58 | drone, sparse irregular plucks |
| Preprocessing | Hijaz | 84 | drone, eighth-note plucks, brushed noise |
| Model | Bayati | 96 | pad, sixteenth arpeggio, plucks |
| Evaluation | Nahawand | 72 | bells on the half bar, kick, sine bass |
| Deploy | Rast | 100 | kick, shaker, arpeggio, bells |

The engine is created on the first press of the sound button — never on load —
and the choice is remembered in `localStorage` (`v3:sound`). A returning visitor
who turned sound on gets it started on their first interaction, because browsers
refuse to start audio without one. With `prefers-reduced-motion` the sound never
starts by itself; only the button starts it.

**Routing (`js/app.js`).** Hash based: `#input`, `#preprocess`, `#model`,
`#evaluation`, `#deploy` are the stages, `#systems` the grid, and
`#work/<slug>` opens a project's pipeline view in a native `<dialog>`. Every
stage is a real anchor, so the same links work with JavaScript off.

**Progressive enhancement.** All content is in the HTML: with scripting off you
still get the hero, the five stages, the demo's raw text, all nine systems with
their numbers, the certifications and the contact details. Scripting adds the
canvas, the sound, the demo steps, the filter and the project panel. Controls
that only work with scripting are hidden without it.

## Constraints this was built to

- No frameworks, no CDN, no webfonts, no build step. Vanilla ES modules.
- HTML + CSS + JS together stay under 250 KB before any images (there are none
  in `v3/`; the only shared asset is the CV PDF at the repo root).
- No layout shift: the canvas is a fixed background, the content is static
  markup, reveal animations only touch `opacity` and `transform`.
- The canvas drops to 30 particles, a 1.5 device-pixel ratio and no link lines
  on narrow screens, and stops entirely when the tab is hidden.
- Keyboard: skip link first in the tab order, visible focus everywhere,
  arrow keys move through the preprocessing steps, `Esc` closes the project
  panel.
- `prefers-reduced-motion` gets a single static frame of the background, no
  reveal transitions, instant scrolling, and no automatic sound.

## Numbers

Every figure on the page comes from the projects themselves (the nine systems on
the root site and the CV): six complaint categories, 0.8 MB served classifier,
~70% / ~42% plate recognition, 26 evaluation questions, 3 PDF extractors
measured, 5,500+ SMS messages, 1,000,000+ records, 5,000+ images. Nothing here
was invented for the page.
