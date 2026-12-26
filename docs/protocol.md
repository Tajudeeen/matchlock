# Settlement comparison v1

Frozen before the comparative run against the unchanged vault at 714ef9a. Some patterns overlap prior tests. This is a regression comparison on six designed cases, not an independent holdout or a user study.

Use the integer units and expected payments in [benchmark.json](../chain/benchmark.json). Give the same valid, fully credited reserve and gifts to a spreadsheet formula, a public one-to-one escrow model with separate single-use payout and refund flags, and the actual MatchVault under Hardhat mock FHE. Use one account per gift. No token fees or partial transfers. The spreadsheet uses SUM and MIN, with an operator seeing individual cells. The public model records public gifts. Neither comparator is a deployed product.

For each case measure exact payout and refund against the fixture, then submit both claims twice to each escrow and compare final recipient balances. Count gift values visible to a non-contributing reconciler in the spreadsheet and model and directly readable through the vault receipt API by an unrelated signer. Check every donor can read their own receipt as a positive control. One discrepancy fails the relevant test. Report numerators and denominators. Do not treat the spreadsheet as a payment engine or assume human errors. Do not compare local mock gas or elapsed time with live transactions. The comparison makes no claim about inference, anonymous identities, cost, adoption or speed.

## Recorded results

[Fixtures committed before the run](https://github.com/Tajudeeen/matchlock/commit/f7228689c8a1a5ae4117baa8a6361d7d3808ef51) · [Test output](../evidence/tests.log) · [Implementation](../chain/test/vault.js)

Run `npm test` after installing both sets of dependencies.

| Measurement | Spreadsheet formula | Public escrow model | MatchVault with mock FHE |
| --- | --- | --- | --- |
| Correct payout and refund pairs | 6/6 | 6/6 | 6/6 |
| Correct final balances after repeated claims | No payment mechanism | 6/6 | 6/6 |
| Individual amounts directly visible to the specified reader | 10/10 | 10/10 | 0/10 |
| Own receipt read by contributor | Outside model | Public | 10/10 |

Both escrow designs prevented duplicate settlement in these cases. The reason to choose Matchlock is narrower. An organiser who can settle from encrypted gifts can avoid maintaining a plaintext donation list. The two baselines expose inputs by construction. A trusted third party could also keep a spreadsheet confidential from outsiders. These cases do not establish that an organiser would accept custody by the vault.

## Separate live permission check

Run `node scripts/observer.mjs` with network access after installing dependencies. A new disposable wallet signs its own off-chain viewing permit. The [recorded SDK response](../evidence/observer.log) was NotEntitledError for pilot 2, donor receipt 0. No payment was sent. This tests the ordinary SDK permission path for one account and handle. It does not establish where downstream enforcement occurs, cover every handle, or exclude inference from public data. A timeout or generic error fails the check.
