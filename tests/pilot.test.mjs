import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pilotRecords } from "../scripts/pilot-records.mjs";
test("pilot reports preserve recipient retries and distinguish a missing refund from a missing row", () => {
  const doc = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const records = pilotRecords(doc);
  assert.deepEqual(
    records.map((r) => [r.beneficiary.length, r.sponsor.length]),
    [
      [3, 1],
      [1, 0],
      [1, 1],
    ],
  );
  assert.deepEqual(
    pilotRecords(doc.replaceAll("Recipient ", "Beneficiary ")),
    records,
  );
  assert.throws(
    () => pilotRecords(doc.replace("Recipient retry 1", "Unknown operation")),
    /Missing recipient/,
  );
});
