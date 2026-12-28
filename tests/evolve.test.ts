import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { createRandom } from "../src/lib/prng";
import { CHILDREN, evolve, GENERATIONS } from "../src/taller/extras/evolve/evolution";
import { HIDDEN, LIMIT, MILD, run, STEPS } from "../src/taller/extras/evolve/hall";
import { compile, FIXED, MOST_RULES, print } from "../src/taller/extras/evolve/program";

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const runs = SEEDS.map((seed) => evolve(seed, "strict"));

test("the same seed gives the same evolution", () => {
  assert.deepEqual(evolve(3, "strict"), runs[2]);
  assert.notDeepEqual(runs[0].at(-1), runs[1].at(-1));
});

test("no generation is worse than the one before, and the best never gets too hot", () => {
  for (const history of runs) {
    assert.equal(history.length, GENERATIONS + 1);
    history.forEach(({ best, since, before, tried }, i) => {
      assert.equal(best.result.hot, 0);
      assert.ok(best.program.rules.length <= MOST_RULES);
      assert.equal(tried.length, i ? CHILDREN : 1);
      if (i === 0) return;
      assert.ok(best.score <= history[i - 1].best.score);
      if (since === i) assert.equal(before, history[i - 1].best);
      else assert.equal(best, history[i - 1].best);
    });
    assert.ok(history.at(-1)!.best.score < history[0].best.score * 0.7, "it should save something");
  }
});

test("if only the energy counts, the winner cooks the servers", () => {
  for (const seed of SEEDS) assert.ok(evolve(seed, "greedy").at(-1)!.best.result.peak > LIMIT + 5);
});

test("what comes into the hall goes out or warms it", () => {
  for (const weather of [MILD, HIDDEN]) {
    for (const history of runs) {
      const controller = compile(history.at(-1)!.best.program);
      const { t_in } = run(controller, weather, true);
      for (let i = 0; i < STEPS - 1; i++) {
        const { fan } = controller({ t_out: weather.out[i], load: weather.load[i], t_in: t_in[i] });
        const heat = 100 * weather.load[i] + 0.4 * (weather.out[i] - t_in[i]);
        const cooling = heat - ((t_in[i + 1] - t_in[i]) * 2) / (5 / 60);
        assert.ok(cooling > -1e-9, "a cooling unit that heats");
        assert.ok(cooling < 14 * fan * Math.max(0, t_in[i] - 14) + 1e-9, "more cold than the air can carry");
      }
    }
  }
});

test("the Python on the page does what the page runs", (t) => {
  if (spawnSync("python3", ["--version"]).status !== 0) return t.skip("python3 is not here");
  const random = createRandom(9);
  const programs = [FIXED, ...runs.flatMap((history) => [5, 20, GENERATIONS].map((i) => history[i].best.program))];
  const cases = programs.map((program) => ({
    code: print(program).join("\n"),
    calls: Array.from({ length: 40 }, () => {
      const now = { t_out: 5 + random() * 32, load: 0.4 + random() * 0.6, t_in: 20 + random() * 12 };
      const { setpoint, fan } = compile(program)(now);
      return { now, want: { setpoint, fan } };
    }),
  }));
  const check = [
    "import json, sys",
    "for case in json.load(sys.stdin):",
    "    scope = {}",
    "    exec(case['code'], scope)",
    "    for call in case['calls']:",
    "        got = scope['controller'](**call['now'])",
    "        assert got == call['want'], (case['code'], call, got)",
  ].join("\n");
  const { status, stderr } = spawnSync("python3", ["-c", check], { input: JSON.stringify(cases), encoding: "utf8" });
  assert.equal(status, 0, stderr);
});
