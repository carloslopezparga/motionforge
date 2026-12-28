import assert from "node:assert/strict";
import { test } from "node:test";
import gsap from "gsap";
import { readTimeline, type Track } from "../src/galeria/formato/timeline/read";
import { tell, valuesInWords } from "../src/galeria/formato/timeline/words";
import { patchLook, resolvePalette } from "../src/formats/palette";
import { revelado } from "../src/formats/revelado";
import { OBJECT_REVEAL_CUES, buildObjectReveal, type ObjectRevealThree } from "../src/timelines/objectReveal";

/** As useFrameTimeline does it: every tween visited once, in order. */
const prime = (timeline: gsap.core.Timeline) => {
  for (let time = 0; time <= timeline.duration(); time += 0.01) timeline.totalTime(time, true);
};

const transform = () => ({
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
});

const revealed = () => {
  const three: ObjectRevealThree = {
    object: transform(),
    coreMaterial: { emissiveIntensity: 1 },
    innerLight: { intensity: 1 },
    rings: [0, 1, 2].map(() => ({ precess: transform(), tilt: transform() })),
    sparks: transform(),
    cameraOrbit: transform(),
    cameraDolly: transform(),
    bloom: { intensity: 1 },
    dof: { bokehScale: 1 },
    grain: { seed: 0 },
  };
  const timeline = gsap.timeline({ paused: true });
  const refs = { three, dom: { kicker: null, words: [], subtitle: null, extras: [], scope: null } };
  timeline.data = refs;
  buildObjectReveal(timeline, refs, {
    palette: resolvePalette(revelado.colores, revelado.colores),
    look: patchLook(revelado.look, null),
    duration: 9,
  });
  prime(timeline);
  return { timeline, three };
};

const named = (tracks: Track[], name: string): Track => {
  const track = tracks.find((one) => one.name === name);
  assert.ok(track, `no hay pista ${name}: ${tracks.map((one) => one.name).join(", ")}`);
  return track;
};

test("the drawn timeline of `revelado` has the names, the seconds and the numbers of its code", () => {
  const { timeline } = revealed();
  const sheet = readTimeline(timeline);
  assert.equal(sheet.duration, 9);
  assert.deepEqual(sheet.marks, [
    { name: "intro", at: 0 },
    { name: "forma", at: OBJECT_REVEAL_CUES.forma },
    { name: "titulo", at: OBJECT_REVEAL_CUES.titulo },
    { name: "cierre", at: OBJECT_REVEAL_CUES.cierre },
  ]);
  assert.equal(sheet.moves, sheet.tracks.reduce((sum, track) => sum + track.moves.length, 0));

  const dolly = named(sheet.tracks, "cameraDolly.position");
  assert.equal(dolly.group, "camara");
  assert.deepEqual(
    dolly.moves.map(({ at, until, values }) => [at, until, values]),
    [
      [0, 4, [{ name: "z", from: 4.4, to: 0 }]],
      [5.6, 9, [{ name: "z", from: 0, to: -0.45 }]],
    ],
  );

  const rings = named(sheet.tracks, "rings.tilt.scale");
  assert.equal(rings.items, 3);
  assert.deepEqual(rings.moves.map((move) => move.at), [1.5, 1.61, 1.72]);
  assert.equal(named(sheet.tracks, "innerLight").group, "luz");
  assert.equal(named(sheet.tracks, "bloom").group, "optica");
});

test("what is drawn is what the scene does: every number, at the start and at the end of its movement", () => {
  const { timeline, three } = revealed();
  const at = (time: number) => {
    timeline.totalTime(0, true);
    timeline.totalTime(time, true);
  };
  /** `rings.tilt.scale`, the second → the scale of the second ring. */
  const reach = (name: string, item: number) =>
    name.split(".").reduce<unknown>((value, word) => {
      const next = (value as Record<string, unknown>)[word];
      return Array.isArray(next) ? next[item] : next;
    }, three) as Record<string, number>;

  let checked = 0;
  for (const track of readTimeline(timeline).tracks) {
    for (const move of track.moves) {
      for (const { name, from, to } of move.values) {
        assert.ok(from !== null && to !== null);
        for (const [time, expected] of [[move.at, from], [move.until, to]] as const) {
          at(time);
          const real = reach(track.name, move.item)[name];
          assert.ok(Math.abs(real - expected) < 0.002, `${track.name}.${name} en ${time}: ${real}, no ${expected}`);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 60, `solo ${checked} comprobados`);
});

test("staggers, still things, settings and handles", () => {
  const lamps = [0, 1, 2, 3].map(() => ({ level: 1 }));
  const slab = { y: 2 };
  let way = 0;
  const camera = {
    name: "camera",
    stops: [0, 1.23456, 4],
    get time() {
      return way;
    },
    set time(value: number) {
      way = value;
    },
  };
  const timeline = gsap.timeline({ paused: true });
  timeline.data = { three: { lamps, slab } };
  timeline.set({}, {}, 4);
  timeline.from(lamps, { level: 0, duration: 0.5, stagger: 0.2, ease: "back.out(1.4)" }, 1);
  timeline.to(slab, { y: 2, duration: 1 }, 0); // from 2 to 2
  timeline.set(slab, { y: 2 }, 3);
  timeline.fromTo(camera, { time: 0 }, { time: 4, duration: 4, ease: "none" }, 0);
  prime(timeline);

  const sheet = readTimeline(timeline);
  // In the order in which they start.
  assert.deepEqual(sheet.tracks.map((track) => track.name), ["camera", "lamps"]);
  const [move, lights] = sheet.tracks;
  assert.deepEqual(lights.moves.map(({ at, until, item }) => [at, until, item]), [
    [1, 1.5, 0],
    [1.2, 1.7, 1],
    [1.4, 1.9, 2],
    [1.6, 2.1, 3],
  ]);
  assert.equal(move.group, "camara");
  assert.deepEqual(move.stops, [0, 1.235, 4]);
  assert.ok(Math.max(...sheet.curves["back.out(1.4)"]) > 1, "back.out se pasa");
  assert.deepEqual(sheet.curves.none.slice(0, 3), [0, 0.031, 0.063]);

  const told = tell("es", lights);
  assert.equal(told.length, 1);
  assert.equal(told[0].when, "1 → 1,5 s · 4 veces, cada 0,2 s");
  assert.deepEqual(valuesInWords("es", lights, told[0].values), [{ names: "level", change: "0 → 1" }]);
});

test("turns are told in degrees and equal numbers once", () => {
  const track: Track = { name: "device.rotation", group: "escena", items: 1, moves: [] };
  assert.deepEqual(
    valuesInWords("es", track, [
      { name: "x", from: 0, to: Math.PI / 2 },
      { name: "y", from: 0, to: Math.PI / 2 },
      { name: "z", from: Math.PI, to: 0 },
    ]),
    [
      { names: "x y", change: "0° → 90°" },
      { names: "z", change: "180° → 0°" },
    ],
  );
});
