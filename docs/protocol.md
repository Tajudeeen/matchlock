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

Run `node scripts/observer.mjs` for campaign two and `node scripts/observer.mjs --third` for campaign three. Each run creates a disposable observer, signs an off-chain viewing permit for that campaign, reads the encrypted references at a pinned block and asks the ordinary SDK for access. The test expects an explicit `NotEntitledError` for each request. A missing reference, timeout, unrelated error or unexpected success fails the run. It prints no decrypted amounts or signatures.

| Campaign | Block | Requested values | Denied |
| --- | ---: | --- | ---: |
| 2 | 151517325 | One donor receipt, budget, remaining payout and refund | 4/4 |
| 3 | 151517334 | Two donor receipts, budget, remaining payout and refund | 5/5 |

[30 December results](../evidence/observer-matrix.log) · [Earlier single-receipt run](../evidence/observer.log) · [Role permission checks](../evidence/pilot-review.log)

The contract access checks compare each participant with the intended reader. The SDK tests above use unrelated observers. They cannot establish which downstream service denied access, confirm successful live viewing by the owners or exclude inference from timing and public conversions.

## Role checks

The six settlement fixtures above remain unchanged. The following checks ask a different question. Does the application show each wallet the right actions at the right time?

Run `npm run build` followed by `node tests/public-round.mjs` from the repository root. The [test](../tests/public-round.mjs) queries the deployed third campaign at 360 pixels wide. It checks that the preview makes no account requests, then supplies public addresses through a simulated provider that cannot sign. The campaign has already closed.

| Address simulated | Expected interface |
| --- | --- |
| Observer | Public summary, no personal payout or refund checks, optional payments collapsed |
| Sponsor | Remaining refund and private settlement receipt, no recipient payout check |
| Recipient | Remaining payout and private settlement receipt, no sponsor refund check |
| Each of two invited donors | Own contribution controls, no sponsor or recipient settlement receipt |

The [guidance tests](../tests/safety.test.mjs) also exercise funding, open donations, closed donations and calculated payments. They distinguish a spending permission from a credited deposit. The [settlement history tests](../tests/settlement.test.mjs) distinguish an original zero award, a fully paid amount, a partial payment and an outstanding amount.

These are interface and accounting checks. The address simulation cannot show that an individual controls a wallet, decrypt a receipt or prove a particular transfer amount. Use the [original-wallet procedure](../README.md#verify-a-private-settlement-receipt) for that check.
