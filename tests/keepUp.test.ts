import assert from "node:assert/strict";
import { test } from "node:test";
import { FULL_EFFORT, givesUp, keepUp } from "../src/taller/keepUp";

const after = (...fps: number[]) => fps.reduce((effort, n) => keepUp(effort, n), FULL_EFFORT);

test("a device that keeps up is left alone, and so is a phone saving battery", () => {
  // The same object, not one like it: the page is not drawn again for nothing.
  assert.equal(after(60, 60, 60, 60), FULL_EFFORT);
  assert.equal(after(30, 30, 30, 30), FULL_EFFORT);
});

test("a slow one draws fewer pixels, and is never sent to the recording for that", () => {
  assert.equal(after(20).sharpness, 1.5);
  const slow = after(...Array(40).fill(20));
  assert.equal(slow.sharpness, 1);
  assert.equal(givesUp(slow), false);
});

test("one that cannot draw at all gets the recording, after seven and a half seconds", () => {
  const measures = [1, 2, 3, 4, 5, 6].map((n) => givesUp(after(...Array(n).fill(4))));
  assert.deepEqual(measures, [false, false, false, false, true, true]);
});

test("where there are no spare pixels to take away, it does not wait for them", () => {
  let effort = FULL_EFFORT;
  for (let i = 0; i < 3; i++) effort = keepUp(effort, 4, 1);
  assert.equal(givesUp(effort), true);
});

test("a hiccup is forgiven: loading, or another window that takes the processor", () => {
  assert.equal(givesUp(after(4, 4, 4, 4, 60, 4, 4)), false);
});
