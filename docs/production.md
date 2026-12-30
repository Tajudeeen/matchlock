# Production gates and incident handling

BSC testnet only. The current contract constrains its chain and token. Production would require a separate reviewed build and new deployment. The existing testnet links must stay tied to their original bytecode.

## Architecture

```mermaid
flowchart TD
  UI[React and wallet] -->|Encrypt locally| SDK[Zama SDK]
  SDK -->|Encrypted input and proof via signed transaction| V[MatchVault on BSC testnet]
  V <-->|Actual transfer amounts| T[Confidential token]
  V -->|Encrypted arithmetic and access grants| F[Zama protocol]
  UI -->|Signed viewing request| F
  F -->|Permitted values| UI
```

## Settlement

```mermaid
flowchart TD
  A[Sponsor reserve before opening] --> C[Freeze after deadline]
  B[Eligible gifts during window] --> C
  C --> D[Encrypted minimum of gifts and reserve]
  D --> E[Recipient due = gifts plus match]
  D --> F[Sponsor refund = reserve less match]
  E --> G[Transfer to fixed recipient]
  F --> H[Transfer to fixed sponsor]
  G --> I[Reduce due by amount actually moved]
  H --> J[Reduce refund by amount actually moved]
```

The initial input is visible to its sender on their device. The wallet submits encrypted data. The contract records actual encrypted credits, not promises. Individual receipt handles are readable publicly but SDK viewing is permissioned. Settlement can be triggered by anyone. Each recipient checks their own remaining amount and wallet delta privately. Revealing a result creates plaintext on the viewing device. Hiding it cannot revoke a screenshot. No global viewing key is issued by this app.

## Release gates

| Owner | Evidence required before production | Block launch if |
| --- | --- | --- |
| Operator | Verify recipient control out of band, roster, close time, jurisdictional requirements and reserve policy. Rehearse with a real operator using test assets. | An incorrect destination, abandoned sponsor or zero match has no accepted remedy. |
| Contract reviewer | Independent review of token restrictions, numeric bounds, replay protection, operator expiry, actual credit accounting, claim retries, roles and the access list. Reproduce the build from lockfiles. | Any material defect remains or deployed creation code and parameters differ from review. |
| Integrator | Confirm production token, wrapper, RPC, relayer, decryption availability, custody assumptions and service costs against current registries. | Only mock assets are available or a critical service has no recovery procedure. |
| QA | Test two donors, live expiry and reauthorisation while open, direct transfers, repeated claims, lost connections, replaced transactions, wrong accounts and mobile recovery on a release candidate. | A failed attempt can cause accidental duplicate spending or reveal someone else's receipt. |
| Operations | Document incident ownership, alerts, limits, support and production budget. Start with a capped pilot after all gates pass. | No incident response owner, no operating budget or no sponsor consent. |

## Recovery

- **No wallet confirmation yet.** Check chain, account and destination. A rejected wallet request can be reviewed again. An unknown broadcast requires a transaction-history check first.
- **Pending or replaced transaction.** Keep the original hash, check the wallet activity and explorer for a replacement, reconnect the original wallet and use Check pending transaction. Do not repeat a deposit until the latest receipt and nonce are reconciled.
- **Expired permission.** Confirm the window is still open. Refresh state, check for a prior receipt, approve again, then submit once. The simulated test covers renewal. Live expiry coincided with closing.
- **Delayed private view.** Retry viewing only. A mined receipt proves execution. Check the actual credit before sending again.
- **Claim interruption.** Check the authorised remainder and before/after balance. If nothing remains, stop. A repeat can still consume gas.
- **Wrong recipient, lost keys or direct transfer.** Stop new activity, preserve public transaction references and notify the operator privately. There is no administrator, pause, recovery transfer or cancellation in this vault. A new deployment cannot recover locked funds.

## Testnet cost measurement

Run `node scripts/gas.mjs` after installing the app dependencies. Compare output with [20 receipts](../evidence/gas.csv). Each successful receipt is checked against its hash and vault on chain 97. Fee in wei equals gas used times effective gas price.

| Round | Receipts | Recorded gas fees in tBNB |
| --- | ---: | ---: |
| Partial reserve with repeat claims | 8 | 0.0004860135 |
| Full reserve used | 5 | 0.0003431788 |
| Two donor wallets | 7 | 0.0004610186 |
| Total | 20 | 0.0012902109 |

This is the cost of the listed vault transactions only. It excludes minting, wrapping, approvals, failed attempts, hosting, RPC and protocol service charges. No mainnet or fiat cost is inferred. Before pricing a pilot, record these separately and budget for retries, support and independent review.

## Hosting and dependency checks

The testnet workspace switches to a read-only preview when embedded. Before production, restrict embedding at the host too. Apply a Content-Security-Policy response header with `frame-ancestors 'self'` on all HTML responses and verify the served header and a cross-origin frame refusal. Test a direct campaign link again. The application alone cannot set this response header.

Run `npm audit` and `npm --prefix chain audit` separately. Recheck the Hardhat plugin's peer range before accepting a major toolchain update. After any compiler or Hardhat change compare the compiled vault artifact with the deployed version and rerun the contract and browser suites.

## Release and rollback checks

The [latest internal review](release-review.md#current-release) covers the deployed testnet interface. The vault and its fixed payment destinations did not change. The following checks apply to future frontend releases too.

| Scenario | Required behaviour | If the check fails |
| --- | --- | --- |
| Dashboard download interrupted | Reload preserves the campaign URL. The sample remains reachable. | Check the deployed asset names and restore the last working frontend. |
| Invalid link or unavailable public RPC | Keep campaign wallet controls hidden. Show either a corrected link path or a retry. | Verify the creation transaction and provider availability before connecting. |
| Donor approves spending | Keep the entered amount for review. Sending still needs a separate signature. | Check the previous receipt and permission before another attempt. |
| Another wallet calculates the payout first | Refresh the campaign. Do not treat calculation as a transfer. | Read the latest state and look for a payment request before signing. |
| Private result shows zero remaining | Hide the wallet’s payment action while that result is visible. A hidden result clears the hint. | Recheck the remaining amount. A repeat transaction can cost gas. |
| Recipient or observer opens a completed campaign | Offer balance inspection without asking for new test tokens. | Check the account, campaign phase and network before taking action. |

Redeploying the frontend cannot reverse a transaction or change a vault. Preserve the original deployment links, transaction hashes and compatible browser artifact. After rollback, verify the [public preview](https://matchlock-esde.onrender.com/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8) and run the [role checks](protocol.md#role-checks) before resuming a rehearsal.
