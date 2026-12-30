# When confidential matching earns its cost

## Evidence and limits

| Primary source | What happened | What this establishes |
| --- | --- | --- |
| [Funding the Commons, Funding Internet Freedom retrospective, sections 7 and 8](https://www.fundingthecommons.io/funding-internet-freedom/) | Monero accounted for 27% of direct donation value. Projects exported wallet records to verify those contributions. Some initial payouts mixed up total funds and matching funds and were corrected. | People actually used private rails, and reconciliation required work. The report does not attribute the payout errors to privacy. |
| [Zcash sponsor, May 2020](https://forum.zcashcommunity.com/t/announcing-a-crowd-funding-campaign-for-a-gitcoin-zcash-pilot/36457/12) | A sponsor asked how to calculate the amount owed without matching earlier sponsor contributions again. | There is a concrete need to separate gifts from reserve funding. |
| [Zcash Community Grants minutes, December 2026](https://forum.zcashcommunity.com/t/zcash-community-grants-zcg-meeting-minutes-12-8-2026/60015/1) | Committee members questioned a $6,000 offline payout checker. One preferred a spreadsheet. | Additional reporting alone has a weak case. This was a different proposal. |

Matchlock targets a small grant campaign with one known sponsor, one recipient, an agreed donor list and a capped one-for-one match. The original campaign used multiple assets, multiple recipients and quadratic allocation. Matchlock cannot settle that historical round or check donations sent outside its vault.

## Alternatives

| Approach | Why choose it | What to check before switching |
| --- | --- | --- |
| [Charitable Impact](https://help.charitableimpact.com/article/205-matching-gifts-to-giving-groups-and-campaigns) | Hosted matching, optional sponsor anonymity and unused funds returned for a dated match. | If its account model and privacy policy suffice, use it. Sponsor anonymity is distinct from calculating on encrypted contribution amounts. |
| [Funding the Commons workflow](https://www.fundingthecommons.io/funding-internet-freedom/) | Multiple assets, donor choice, direct donations and human reconciliation. | Prefer this flexibility when funds cannot go into one vault. |
| Private spreadsheet and multisig | Keep records off-chain and require multiple approvals. | Usually simpler when a trusted reconciler may see amounts and the approvers can check payments. |
| Transparent escrow | Enforces the same cap and prevents duplicate payment in our [local comparison](protocol.md). | Choose it if public gift amounts are acceptable. |
| Matchlock | The vault settles from encrypted credits and fixes both destinations before funding. | Requires a supported asset, pre-funding, public account links and acceptance of contract and decryption-service risk. |

## Interview and walkthrough

Start with the last campaign the organiser closed. Ask what information they had to reconcile, who could see each donation, how they verified the payout and what happened to unused funds. Record their answers before showing Matchlock.

| Task | What to observe |
| --- | --- |
| [Try the organiser example](https://matchlock-esde.onrender.com/#trial) | Can they predict the payout and refund and complete both without help? |
| [Inspect a completed campaign](https://matchlock-esde.onrender.com/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8) | Can they explain why a sponsor deposit attempt does not guarantee a match and why calculated payments may still be unpaid? |
| Discuss a second campaign | Would they pre-fund the budget, fix the recipient and invite named wallets before opening? What would prevent that? |

Keep the answer key out of the task prompt. For the default example, 200 in previous gifts plus 150 gives 350 in gifts. The sponsor adds 350 from a budget of 500. The recipient gets 700 and the sponsor recovers 150. The [read-only role checks](release-review.md#current-release) measure application behaviour. They provide no independent evidence of demand.

## Pilot and rejection criteria

A candidate for a research conversation is a past internet-freedom campaign operator who handled direct and matching money. No project listed here has agreed to test or endorse Matchlock. Start with a separate, synthetic single-recipient round. Do not request donor records.

Ask the operator to describe their last close, the people allowed to see amounts and who controls the reserve. Give them the [uncoached test](https://matchlock-esde.onrender.com/#trial). Record elapsed time, first hesitation, help requests, predicted payout and refund, and whether they finish both steps. Score correct unaided completion separately from a willingness to pilot. Ask for permission before quoting.

Stop pursuing this segment if operators cannot pre-fund, require unrestricted public donors or multiple assets, or have a satisfactory private ledger and approval process. A concrete next step is a named sponsor willing to rehearse a capped round with test assets. No independent completion rate, customer, willingness to pay or time saving is established.

## Independent feedback handoff

Send the invitation alone so participants do not see the answer key.

> Have you reconciled donations with a sponsor’s matching budget before? I’m testing a tool for that job and would value a critical review. Could you try this fictional campaign on your own and send me the feedback at the end? No account, money or wallet is needed. Please leave out names, financial records and wallet details. https://matchlock-esde.onrender.com/#trial

Use one private record per participant. Do not publish their response without permission.

| Record | Enter after the session |
| --- | --- |
| Experience | Role, last matching campaign and existing reconciliation method |
| Observation | Device, time taken, first hesitation, help needed and whether both payments were completed |
| Comprehension | Their predicted payout and refund before coaching |
| Adoption | Current alternative, reason to switch or stay, willingness to pre-fund and specific pilot commitment if any |
| Decision | Change to make, evidence for it and how to retest |
| Permission | Private only, anonymised summary or approved quotation |

A general usability tester can help identify confusion. Count organiser validation separately and record negative feedback even when the participant finishes successfully.
