import { test } from "node:test";
import assert from "node:assert/strict";
import { inferenceRisk } from "../src/domain.ts";
test("Inference risk falls as cohort grows, never to none", () => {
  assert.equal(inferenceRisk(0).level, "high");
  assert.equal(inferenceRisk(1).level, "high");
  assert.equal(inferenceRisk(2).level, "medium");
  assert.equal(inferenceRisk(4).level, "medium");
  assert.equal(inferenceRisk(5).level, "lower");
  assert.match(inferenceRisk(50).message, /not anonymity/);
});
