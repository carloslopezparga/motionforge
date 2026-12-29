# The workshop: Blender scenes, alive in the page

[`/workshop`](https://motionforge-gamma.vercel.app/workshop) (and [`/taller`](https://motionforge-gamma.vercel.app/taller), in Spanish) shows machines made in Blender with Python. They are not videos: they turn, stop, can be dragged through time, and every part can be clicked.

To see all of this with a machine in front of you: [how a machine is made](https://motionforge-gamma.vercel.app/workshop/making-of).

## How it works

1. **The scene is written in Python**, in the profile repository: [`scripts/blender/scenes`](https://github.com/carloslopezparga/carloslopezparga/tree/main/scripts/blender/scenes). Each one has `build(studio)`, which puts it together, and `pose(t)`, which places everything at the moment `t` of the loop, from 0 to 1.
2. **It is exported** with [`scripts/blender/web.py`](https://github.com/carloslopezparga/carloslopezparga/blob/main/scripts/blender/web.py), also there. It goes through every frame and writes down what changes: where each part is, whether it shows and how much each light glows. Whatever stays still is joined into one mesh per material, with the shade of its corners already worked out in the vertices.
3. **It is brought here** with `npm run taller`, which compresses the geometry.
4. **The page plays it** (`src/taller/useBench.ts`: loop, camera and hand) by the usual rules: the component (`src/taller/Machine.tsx`) never moves by itself, it publishes a clock, and a GSAP timeline (`src/taller/timeline.ts`) runs it. The pose depends on `t` alone (`src/taller/pose.ts`), so time can be dragged both ways.

```bash
# in the profile repository
python scripts/blender/web.py kiln --dest out/web
# here
npm run taller -- ../carloslopezparga/out/web kiln
```

## Add a machine

1. Bring it with the commands above. Add its picture and its loop to `public/taller/` too: `<id>.webp` and `<id>.avif`. The card for sharing a link goes in `og/<id>.jpg`, at 1200 × 630.
2. Add it to `src/taller/types.ts` (`MachineId`) and to `src/taller/machines.ts`: repository, height and, for each part, where its number goes, where to look at it from and which file does that job. Coordinates are Blender's. If the code cannot be shown, as in the PropHero one, leave `repo` out and say in `home` where to read about it.
3. Write its texts in `src/taller/content.ts`, in Spanish and in English. A plan is told as a plan, and every figure comes from its repository.
4. Look at it part by part in `/workshop/<slug>`, on a computer and at 375 px wide.

Under a machine there can be something to try, in `src/taller/extras/`:

- **CoolEvolve:** the winner of its first run at work, on 28 days of its exam (`winner/`): which lines decide at each moment, and what the cooling spends. And a toy of its loop: programs evolve in the browser, and the best one can be read in Python (`evolve/`).
- **Quant Vol Stack:** a calculator with its model, its backtest to slice by month and minute (`backtest/`), and its dashboard playing a recording of the demo mode.
- **Job Hunt Copilot:** its scoring, to change a posting and see why it gets what it gets (`score/`), and a real report.
- **At PropHero:** a small machine for each project (`projects/`), and two lists of invoices, matched one by one (`match/`). The idea of one of the tools, written from scratch and with made-up figures: the code is private, and nothing in the page comes from it.

The dashboard and the report are whole pages, in `public/demo/`: [where they come from](../public/demo/README.md). The calculator and the scoring are copies in TypeScript of code that lives in another repository. `npm test` compares them with what the Python gives. The backtest is 1.5 million decisions kept as 360 sums, so any slice of it is exact; `npm test` checks that the whole says what the README of Quant Vol Stack says. The days of CoolEvolve come out of EnergyPlus, and only the decision is worked out again in the browser: `npm test` checks that it is the one the simulation was given. When the Python changes, write their data again and see what fails:

```bash
python scripts/web_days.py ../../motionforge/src/taller/extras/winner/days.json              # in coolevolve/engine
python scripts/web_backtest.py --out ../motionforge/src/taller/extras/backtest/cells.json     # in quant-vol-stack
python scripts/web_data.py rules > ../motionforge/src/taller/extras/score/rules.json        # in job-hunt-copilot
python scripts/web_data.py cases 300 > ../motionforge/tests/fixtures/score-cases.json
python tests/fixtures/price_cases.py ../quant-vol-stack > tests/fixtures/price-cases.json   # here
```

`extra`, in `src/taller/content.ts`, puts its link at the top of the page and in the index.

## Why it runs smoothly

- No post-processing: contact shadows are in the geometry, and only one light casts a shadow.
- Repeated parts (the balls of air, the ones that roll down the sheets) are drawn in one go.
- It only draws when something changes. A stopped machine costs nothing.
- Below 26 frames per second it draws fewer pixels. A phone saving battery runs at 30 and stays as it is.
- Below 9, with as few pixels as possible, there is no point in insisting (a remote desktop, a computer without a graphics card): in a few seconds it changes to the loop that Blender rendered. A button brings the 3D back, standing still, and `?modo=3d` insists.
- Without WebGL it starts with that loop. Every text is still there in both cases.
- The studio light is made with [`LightBox.tsx`](../src/scenes/parts/LightBox.tsx) instead of drei's `<Environment>`: the same picture, pixel by pixel, without 105 kB of HDRI readers.

## Take it out of your copy of the template

Delete `src/taller`, `src/app/(es)/taller`, `src/app/(en)/workshop`, `public/taller`, `scripts/taller.mjs` and this file. Then remove the "Taller" entry from `src/app/_components/SiteHeader.tsx`, its section from `src/portada/page.tsx`, its lines from `src/app/sitemap.ts`, its styles from `src/app/globals.css`, the `taller` script from `package.json` and its paths from `.github/workflows/a11y.yml`.
