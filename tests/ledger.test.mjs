import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, update, amounts, sample, isSavedRound } from "../src/domain.ts";
test("Only valid positive amounts up to six decimals", () => {
  for (const a of ["0", "-1", "1e2", "1.3333333", "NaN", "  ", ""])
    assert.throws(() => parse(a));
  assert.equal(parse("0.000001"), 1n);
});
test("Settlement identities over 10201 reserve and donation pairs", () => {
  for (let r = 1; r <= 101; r++)
    for (let d = 0; d <= 100; d++) {
      let { payout, refund, match } = amounts({
        ...sample(),
        reserve: String(r),
        gifts: d ? [{ value: String(d) }] : [],
      });
      assert.equal(payout + refund, BigInt(r + d) * 1000000n);
      assert.equal(match, BigInt(Math.min(d, r)) * 1000000n);
    }
});
test("Duplicate claims and late deposits", () => {
  let r = sample();
  assert.throws(() => update(r, { kind: "paid" }));
  r = update(r, { kind: "close" });
  for (const kind of ["returned", "paid"]) {
    r = update(r, { kind });
    assert.throws(() => update(r, { kind }));
  }
  assert.throws(() => update(r, { kind: "gift", value: "40" }));
});
test("saved samples validate shape, amounts, dates and settlement flags", () => {
  for (const bad of [
    null,
    {},
    { ...sample(), gifts: [null] },
    { ...sample(), gifts: [{ name: "A", value: "x" }] },
    { ...sample(), deadline: 1e20 },
    { ...sample(), paid: true },
    { ...sample(), reserve: "0" },
  ])
    assert.equal(isSavedRound(bad), false);
  assert.ok(isSavedRound(sample()));
  assert.ok(
    isSavedRound(update(update(sample(), { kind: "close" }), { kind: "paid" })),
  );
});
test("expired samples close on the deadline and skip empty payment legs", async () => {
  const { sampleStatus } = await import("../src/domain.ts");
  const r = { ...sample(), gifts: [] };
  assert.equal(sampleStatus(r, r.deadline - 1).closed, false);
  assert.equal(sampleStatus(r, r.deadline).closed, true);
  const closed = update(r, { kind: "close" });
  assert.throws(() => update(closed, { kind: "paid" }), /No payment/);
  assert.equal(
    sampleStatus(update(closed, { kind: "returned" })).settled,
    true,
  );
  const full = { ...sample(), reserve: "200", closed: true };
  assert.throws(() => update(full, { kind: "returned" }), /No payment/);
  assert.equal(sampleStatus(update(full, { kind: "paid" })).settled, true);
});
