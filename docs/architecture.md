# How a matching round settles

One sponsor opens a vault for one beneficiary and up to 50 approved wallet addresses. The sponsor and beneficiary cannot be on the donor roster. Addresses are public. The same person could control multiple accounts.

```mermaid
flowchart TD
  A[React campaign page] --> B[Wallet on BSC testnet]
  A --> C[Zama SDK encrypts amount]
  C --> D[Encrypted input and proof]
  D --> B
  B --> E[MatchVault]
  E --> F[cUSDCMock transfer]
  F --> G[Actual encrypted credit]
  G --> H[Reserve or gift total]
  H --> I[Encrypted minimum at close]
  I --> J[Beneficiary entitlement]
  I --> K[Sponsor refund]
  J --> L[Claim to fixed address]
  K --> L
  L --> M[Subtract actual moved amount]
```

## Trust boundaries

- The [sample](https://matchlock-esde.onrender.com/#round) uses local plaintext values. The [organiser trial](https://matchlock-esde.onrender.com/#trial) uses separate in-memory state. Neither is evidence of encryption.
- The [wallet workspace](../src/Lab.tsx) reads network, account, deployment transaction and receipt via the injected provider. It checks the creation bytecode prefix and asset. Users still need to verify destinations. A compromised browser or RPC can mislead them.
- The [SDK adapter](../src/privacy.ts) handles encryption and authorised viewing. Inputs and revealed values are visible to the client. Never collect private keys, recovery phrases, signed permits or decrypted amounts in feedback.
- The [vault](../chain/contracts/MatchVault.sol) applies deterministic rules. It relies on the configured token, its supply bounds, Zama permissions, coprocessor and key services. No server determines the payout. If viewing fails, wait for synchronisation and recheck the existing receipt before sending again.

## Money and permissions

Before opening, only the sponsor can fund. From opening until just before closing, only rostered donors can give. A deposit increments the sender nonce on success. The contract adds the encrypted **actual transfer** to the ledger. Overdraw can produce a zero credit. A reverted operation rolls back the nonce.

At close anyone can finalize once. With total credited gifts G and sponsor reserve R, match M is min(G,R). The beneficiary gets G + M. The sponsor gets R − M. Their sum equals G + R. Any caller may initiate either payment, but cannot redirect it. Each claim reduces the remaining entitlement by the actual transfer. A successful transaction alone says nothing about how much moved.

| Data | Intended readers among participants |
| --- | --- |
| Roster, addresses, timing, sender receipt count, claim attempts | Public |
| Minting, approval and wrapping inputs | Public |
| Individual credited gift | Its donor |
| Original reserve and remaining refund | Sponsor |
| Remaining payout | Beneficiary |

Contracts also need handle permissions for computation. An authorised viewer can share a decrypted value. In small rounds, a sponsor may infer gifts from reserve and refund. Wrapping the exact gift shortly before depositing can reveal the amount. Never promise anonymity. A simple public escrow suffices when everyone accepts public amounts.

## Reproduce and challenge

Follow [setup](../README.md#local-setup), then run these from the repository root.

| Check | Command | Interpretation |
| --- | --- | --- |
| Replays, zero gifts, multiple donors, expired operator, exact and excess gifts | `npm test` | Local mock FHE and Node tests |
| Mobile and desktop flows, unavailable wallet, cancellation, recovery | `npm run build && npm run offline && npm run ui` | Browser and injected provider simulations |
| First round permissions and late calls | `node scripts/stress.mjs` | Public reads and eth_call, no wallet writes |
| Second round permissions and late calls | `node scripts/stress.mjs --second` | Same checks on the second deployment |

Use a chain 97 RPC with historical state support via BSC_RPC if needed. Each stress run chooses a fresh block. The ACL check reads four encrypted handles, tests four roles per handle and checks that public decryption is off. It cannot demonstrate live key-service denial. The separate constructor probe uses synthetic values and checks host acceptance only.

## Before mainnet

1. Commission an independent review of the vault, allowance scope, wrapper assumptions, access grants and browser signing path. Resolve critical findings and publish retest results.
2. Agree with operators on verified beneficiary enrolment and how to handle incorrect addresses, direct transfers, stalled services and cancellation before commitments. The present vault has no recovery mechanism. Adding one would change its trust model.
3. Confirm production asset support, audited addresses, decryption availability, provider reliability, costs, applicable legal obligations and incident ownership. A testnet wrapper does not establish mainnet availability.
4. Rehearse service outages, replaced transactions and real-device recovery. Test private receipts with consenting participants. Obtain an organiser willing to pilot a capped round and document which records they require.

Keep real assets out until those decisions are resolved.
