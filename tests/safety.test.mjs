import { test } from "node:test";
import assert from "node:assert/strict";
import {
  campaignPhase,
  nextStepForCampaign,
  receiptIndex,
  terms,
  pendingKey,
  recentKey,
  remember,
  readRounds,
  verifyAccount,
  verifyWrite,
  deadline,
} from "../src/roundSafety.ts";
const addr = (d) => "0x" + d.repeat(40);
const [s, b, d, t] = ["1", "2", "3", "4"].map(addr);
test("reject invalid, duplicate, conflicting and oversized public rosters before review", () => {
  assert.deepEqual(terms(s, t, b, d), { recipient: b, donors: [d] });
  for (const list of [
    "",
    d + "," + d,
    s,
    t,
    b,
    addr("0"),
    "0x123",
    Array.from(
      { length: 51 },
      (_, i) => "0x" + (i + 1).toString(16).padStart(40, "0"),
    ).join("\n"),
  ])
    assert.throws(() => terms(s, t, b, list));
});
test("account and network must still match before signing", async () => {
  const wallet = (chain, accounts) => ({
    request: async ({ method }) =>
      method === "eth_chainId" ? chain : accounts,
  });
  await verifyAccount(wallet("0x61", [s]), s);
  for (const w of [
    wallet("0x38", [s]),
    wallet("0x61", [b, s]),
    wallet("0x61", []),
  ])
    await assert.rejects(verifyAccount(w, s), /changed/);
});
test("separate wallet records, bounded bookmarks, reject malformed saved links", () => {
  assert.notEqual(pendingKey(s), pendingKey(b));
  assert.notEqual(recentKey(s), recentKey(b));
  let rounds = [];
  for (let n = 1; n <= 22; n++)
    rounds = remember(rounds, {
      name: "Pilot",
      hash: "0x" + n.toString(16).padStart(64, "0"),
      role: "Sponsor",
      end: 1,
    });
  assert.equal(rounds.length, 20);
  assert.equal(
    remember(rounds, { ...rounds[0], name: "New" })[1].hash,
    rounds[1].hash,
  );
  assert.deepEqual(readRounds("bad"), []);
  assert.deepEqual(
    readRounds(
      JSON.stringify([{ ...rounds[0], hash: "javascript:bad" }, ...rounds]),
    ),
    rounds,
  );
});
test("chain time countdown stops at the boundary", () => {
  assert.equal(deadline(3662, 1), "01:01:01");
  assert.match(deadline(100, 100), /Refresh/);
});
test("phase changes at the chain timestamp, including a late return", () => {
  assert.deepEqual(
    [9, 10, 19, 20, 100].map((t) => campaignPhase(t, 10, 20, false)),
    ["Funding", "Open", "Open", "Ready to close", "Ready to close"],
  );
  assert.equal(campaignPhase(100, 10, 20, true), "Finalized");
});
test("receipt selection cannot go beyond the recorded history", () => {
  for (const s of ["", "01", "-1", "1.5", "3", "1".repeat(79)])
    assert.equal(receiptIndex(s, 3n), null);
  assert.equal(receiptIndex("0", 0n), null);
  assert.equal(receiptIndex("2", 3n), 2n);
});

test("guidance follows the wallet role, deposit attempts and live permission", () => {
  const help = nextStepForCampaign;
  for (const [phase, role] of [
    ["Funding", "Sponsor"],
    ["Open", "Eligible donor"],
  ]) {
    assert.match(help(phase, role, 0n, false), /Approve spending/);
    assert.match(help(phase, role, 0n, true), /Spending is approved/);
    assert.match(help(phase, role, 1n, false), /Check/);
  }
  assert.match(help("Open", "Sponsor", 0n, false), /no match/);
  assert.match(help("Funding", "Eligible donor", 0n, false), /Wait/);
  assert.match(help("Finalized", "Recipient", 0n, false), /payout/);
  assert.match(help("Finalized", "Sponsor", 1n, false), /refund/);
  assert.match(help("Finalized", "Eligible donor", 2n, false), /receipts/);
  assert.match(
    help("Finalized", "Eligible donor", 0n, false),
    /no gift receipts/,
  );
  for (const phase of ["Funding", "Open", "Ready to close", "Finalized"]) {
    assert.doesNotMatch(
      help(phase, "Observer", 0n, false),
      /Approve spending|Send your gift|Check your private/,
    );
  }
});

test("the last write check reads fresh account, network and pending records", async () => {
  const records = new Map();
  const storage = { getItem: (key) => records.get(key) ?? null };
  const wallet = {
    request: async ({ method }) => (method === "eth_chainId" ? "0x61" : [s]),
  };
  records.set(pendingKey(b), "other wallet");
  await verifyWrite(wallet, s, storage);
  await assert.rejects(
    verifyWrite(wallet, b, storage),
    /Wallet or network changed/,
  );
  for (const key of [pendingKey(s), "ml-pending"]) {
    records.set(key, "wait");
    await assert.rejects(verifyWrite(wallet, s, storage), /pending/);
    records.delete(key);
  }
  await assert.rejects(
    verifyWrite(
      {
        request: async ({ method }) => (method === "eth_chainId" ? "0x1" : [s]),
      },
      s,
      storage,
    ),
    /network changed/,
  );
});
