# Matchlock testnet release review · 29 December 2026

## Current release

[Application revision 91ef515](https://github.com/Tajudeeen/matchlock/commit/91ef515c4467b8241f5028f4dd14acfded340e97) · [Dashboard](https://matchlock-esde.onrender.com/#testnet) · [Public testnet results](https://matchlock-esde.onrender.com/#evidence)

The dashboard separates opening a campaign from starting one. The app checks a shared campaign before enabling wallet access. Once connected, the instructions depend on role, timing, deposit attempts and spending permission. A completed campaign offers balance checks. Only an authorised private view can tell the user whether a payment remains.

| Check on 29 December | Result | Scope |
| --- | --- | --- |
| `npm test` | 23 Node and 20 Hardhat tests passed | Includes guidance, accounting, receipt access and local mock FHE |
| `npm run build` and `npm run offline` | Passed | Web build and standalone sample |
| `npm run ui` | Passed at 1300, 360 and 390 pixels | Chromium, simulated wallets, interrupted load, malformed links and network outage. The 390-pixel run uses the offline file. |
| [Read-only role checks](protocol.md#role-checks) | Observer, sponsor, recipient and two donor addresses passed | Simulated accounts on the deployed third campaign. No private values read. |
| `npm run check` | BSC testnet block 151282474 | Read-only simulations of deployment, encrypted arithmetic, permissions and token conversion |
| [Stress checks](../README.md#read-only-stress-checks) | All three vaults at block 151282573 | Access lists, late deposits, repeat calculation and both payment paths simulated |
| Contract compatibility | Browser ABI and creation bytecode matched the compiled vault | No contract redeployment or change in custody |
| Deployment smoke test | Served dashboard bytes matched the local build | Third campaign preview and sponsor draft opened |

### Open checks

- Reopen the [private settlement receipt](../README.md#verify-a-private-settlement-receipt) with the original sponsor and recipient wallets. The earlier mobile balance report does not cover the full historical receipt.
- Complete [permission expiry and renewal](../README.md#check-spending-permission-renewal) while donations remain open.
- Obtain an [independent organiser walkthrough](field-guide.md#interview-and-walkthrough). Record confusion separately from willingness to pilot.
- Complete the [production gates](production.md#release-gates), including independent review, before considering real assets.

## Historical checks · 26 December 2026

Internal checks on the BSC testnet prototype. No independent audit or mainnet approval.

The tester reopened [round three](https://matchlock-esde.onrender.com/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8) in a mobile wallet after settlement on desktop. They reported the recipient role, finalized campaign, zero outstanding payout and expected updated private balance. The device recovered the campaign from its public URL with the same recipient account. This does not test a lost key, a replaced transaction or recovery of a pending operation. No wallet secrets or private balances are published.

## Dependency and build checks

The browser production dependency scan reported zero findings. The chain tooling audit originally reported two high, three moderate and fourteen low. The isolated build pins tmp 0.2.7 and serialize-javascript 7.1.6. The clean installation reported zero critical or high, three moderate and thirteen low findings. Audit results can change over time. Review glob, minimatch and their upstream tooling before production. Do not run untrusted test files.

The clean build did not always render the expired allowance error by name. The regression test checks the exact ABI-encoded error including the expected donor and vault addresses, then verifies that the failed request preserved the nonce and reserve. Renewal succeeded in simulation. The live round established expiry only. Both donor approvals expired at the round deadline.

Reproduce with Node 24 from the repository root before regenerating the frontend artifact.

    npm ci
    npm --prefix chain ci
    npm test
    node -e "const a=require('./chain/artifacts/contracts/MatchVault.sol/MatchVault.json'),b=require('./src/vault.json'),assert=require('node:assert/strict');assert.equal(a.bytecode,b.bytecode);assert.deepEqual(a.abi,b.abi)"
    npm audit --omit=dev
    npm --prefix chain audit --audit-level=high

All 19 contract and 17 application tests passed in the reviewed build. The compiled creation bytecode and ABI matched the browser artifact exactly. No contract redeployment was required.

## Follow-up checks · 28 December 2026

The updated contract tooling pins cookie, diff, glob and minimatch in the development environment. A clean installation passed 21 application tests and 20 contract cases. The vault creation bytecode and ABI still match the browser artifact. No deployment change was needed.

The frontend production scan reported zero findings. The contract toolchain scan dropped from 16 findings to 10 low findings, with none moderate or higher. They share a dependency path through elliptic. The proposed Hardhat 3 upgrade conflicts with the Hardhat 2 requirement of @fhevm/hardhat-plugin 0.4.2. Recheck the plugin’s declared peer dependencies before migrating. Use only isolated test keys with the development tools. This scan does not establish an independent audit.

The remaining human checks are [private receipt viewing](../README.md#verify-a-private-settlement-receipt), [permission renewal during an open campaign](../README.md#check-spending-permission-renewal), and [an independent organiser walkthrough](../README.md#test-the-workflow-with-a-campaign-organiser). An external reviewer should inspect the vault, operator permissions, role checks, settlement accounting and recovery limits before any use with real assets.

## Remaining risks

The sponsor selects the recipient and donor list. Account separation cannot prove different people control the accounts. The sponsor can leave a reserve unfunded. Direct transfers are outside accounting. Claims remain tied to the original wallet addresses. Small rounds, public wrapping and timing can expose amounts by inference. Never use real funds. See [architecture](architecture.md) for custody, operator and liveness assumptions.
