import { test } from "node:test";
import assert from "node:assert/strict";
import { firstBlock, reconcile, readHistory } from "../src/settlement.ts";
import { id } from "ethers";

test("finds the first historical transition including either boundary", async () => {
  for (const transition of [1, 2, 3, 750, 1000])
    assert.equal(
      await firstBlock(1, 1000, async (n) => n >= transition),
      transition,
    );
});
test("zero awards, partial claims, outstanding and completed receipts stay distinct", () => {
  assert.deepEqual(reconcile(0n, 0n), { paid: 0n, status: "Nothing owed" });
  assert.deepEqual(reconcile(8n, 3n), {
    paid: 5n,
    status: "Partially settled",
  });
  assert.equal(reconcile(8n, 8n).status, "Outstanding");
  assert.equal(reconcile(8n, 0n).status, "Settled");
  assert.throws(() => reconcile(1n, 2n));
});
const sponsor = "0x" + "1".repeat(40),
  beneficiary = "0x" + "2".repeat(40);
const round = {
  getAddress: async () => "0x" + "3".repeat(40),
  sponsor: async () => sponsor,
  beneficiary: async () => beneficiary,
  finalized: async ({ blockTag }) => blockTag >= 14,
  due: async ({ blockTag }) =>
    id(blockTag < 16 ? "due" : blockTag < 18 ? "paid" : "retried"),
  unused: async () => id("refund"),
};
const provider = {
  getBlock: async () => ({ number: 20, hash: id("block"), timestamp: 1000 }),
  getLogs: async ({ fromBlock: n, topics }) =>
    (
      topics[0] === id("Frozen()")
        ? n === 14
        : [16, 18].includes(n) && topics[1].endsWith(beneficiary.slice(2))
    )
      ? [{ transactionHash: id(String(n)), blockHash: id("block") }]
      : [],
};
test("matches the correct role and separates a retry from the first claim", async () => {
  const h = await readHistory(provider, round, beneficiary, 10);
  assert.equal(h.original, id("due"));
  assert.equal(h.remaining, id("retried"));
  assert.equal(h.first, id("16"));
  assert.equal(h.attempt.hash, id("18"));
  const refund = await readHistory(provider, round, sponsor, 10);
  assert.equal(refund.attempt, null);
  await assert.rejects(
    readHistory(provider, round, "0x" + "4".repeat(40), 10),
    /Only the sponsor/,
  );
});
test("refuses ambiguous same-block claims, missing logs and unavailable history", async () => {
  await assert.rejects(
    readHistory(
      { ...provider, getLogs: async () => [{}] },
      round,
      beneficiary,
      10,
    ),
    /finalization block/,
  );
  await assert.rejects(
    readHistory({ ...provider, getLogs: async () => [] }, round, sponsor, 10),
    /finalization block/,
  );
  await assert.rejects(
    readHistory(
      provider,
      {
        ...round,
        due: async () => {
          throw Error("no archive");
        },
      },
      beneficiary,
      10,
    ),
    /no archive/,
  );
});
