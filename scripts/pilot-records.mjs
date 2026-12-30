import assert from "node:assert/strict";

export function pilotRecords(doc) {
  const rounds = doc.split(/^## Round \d+ ·/m).slice(1);
  assert.equal(rounds.length, 3, "Expected all three pilot reports");
  return rounds.map((section, i) => {
    const rows = [
      ...section
        .split(/^## /m)[0]
        .matchAll(
          /^\| ([^|]+) \| (\d+) \| .*?bscscan\.com\/tx\/(0x[a-fA-F0-9]{64})/gm,
        ),
    ];
    assert.equal(rows.length, [8, 5, 7][i], "Missing pilot transactions");
    const matching = (pattern) =>
      rows.filter((row) => pattern.test(row[1])).map((row) => row[3]);
    const beneficiary = matching(/^(?:Recipient|Beneficiary) (?:claim|retry)/);
    const sponsor = matching(/^Sponsor refund/);
    const frozen = matching(/^Round finalization$/);
    assert.equal(beneficiary.length, [3, 1, 1][i], "Missing recipient claims");
    assert.equal(sponsor.length, [1, 0, 1][i], "Missing sponsor claims");
    assert.equal(frozen.length, 1, "Missing finalization");
    return { deployment: rows[0][3], frozen: frozen[0], beneficiary, sponsor };
  });
}
