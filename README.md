# Matchlock

> **For judges:** [Try the sample, no wallet](https://matchlock-esde.onrender.com/#round) · [Preview a real testnet campaign](https://matchlock-esde.onrender.com/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8) · [Evidence](https://matchlock-esde.onrender.com/#evidence)
>
> **Evidence:** 9/9 unauthorised viewing requests denied · 13 encrypted references checked · 20 public transaction records (30 Dec 2026).
>
> **Limits, plainly:** BSC testnet, test tokens only. Amounts encrypted; addresses, timing and participation public. Small campaigns can reveal amounts by inference. One sponsor, one recipient, 1–50 invited donors, one-for-one match. Only vault-credited funds count. Gifts are final and the match can be zero.

A sponsor can match donations without publishing individual gifts. On BNB Smart Chain testnet, Matchlock uses Zama FHE to calculate a one-for-one match, recipient payout and unused sponsor refund while amounts stay encrypted.

**Who it fits** · One sponsor, one recipient and 1–50 invited donor wallets. The sponsor funds the budget before donations open. Addresses and deadlines are fixed at creation. Public sign-ups, multiple recipients and quadratic matching are outside this version.

[**Try the sample**](https://matchlock-esde.onrender.com/#round) · [**Preview a real testnet campaign**](https://matchlock-esde.onrender.com/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8) · [**Dashboard**](https://matchlock-esde.onrender.com/#testnet)

**Recorded checks · 30 December 2026** · [9 of 9 unauthorised viewing requests denied across two campaigns](evidence/observer-matrix.log) · [13 encrypted references checked across three campaigns](evidence/pilot-review.log) · [20 public transaction records](https://matchlock-esde.onrender.com/#evidence). These tests cover direct access. They cannot rule out inference from public information.

**BNB Privacy Hackathon · Zama track · Test tokens only.** Built with Solidity, Zama FHE, React and TypeScript. The sample uses fictional numbers. The public preview checks campaign details without connecting a wallet. Neither a deposit attempt nor a payment request proves a positive transfer. Addresses, timing and token conversions are public. Small campaigns can reveal individual amounts by inference.

[How the vault works](docs/architecture.md) · [Comparison with a public escrow](docs/protocol.md) · [Latest release checks](docs/release-review.md#current-release) · [Run locally](#local-setup)

## Try one payout

1. Open the sample above. If you have tried it before, reset the example. The library already has 200 in gifts and a sponsor has reserved 500.
2. Enter **150**, choose **Review gift**, then **Confirm gift**.
3. Choose **Close sample round** and **Close and calculate**. Pay the library **700** and return **150** to the sponsor. Refresh to see both payments marked settled.

The sample runs locally with fictional, visible amounts. The separate [organiser walkthrough](https://matchlock-esde.onrender.com/#trial) uses a suggested gift that takes donations above the cap and resets on exit. Copy feedback and paste it into a private reply before leaving. The live app uses Zama on BSC testnet with test tokens and a browser wallet. Never use real funds.

![Matchlock home page and matching calculator showing 350 in gifts, a 350 match, a 700 payout and a 150 refund](evidence/overview.webp)

[See the settled example](evidence/settled1300.png) · [Mobile homepage](evidence/home360.png) · [Mobile settlement](evidence/settled360.png)

## Use the dashboard

- **Sponsor** — Select **Start a campaign**. Enter the recipient and invited donor addresses. Connect a separate test wallet to review the campaign and fund it before donations open.
- **Donor or recipient** — Select **Open a campaign** and paste the sponsor’s link. Check the addresses before connecting. Gifts are final and the match can be zero.
- **Reviewer** — Choose **View campaign** on the homepage or dashboard. No wallet is needed. [Inspect three completed rounds](https://matchlock-esde.onrender.com/#evidence) or [try the organiser walkthrough](https://matchlock-esde.onrender.com/#trial).

[Problem and alternatives](docs/field-guide.md) · [Settlement diagrams and production limits](docs/production.md) · [Internal review](docs/release-review.md)

## Why use a contract?

The [Funding the Commons retrospective](https://www.fundingthecommons.io/funding-internet-freedom/) describes how reconciling donations and matching funds went wrong. Matchlock handles a narrower case. It only settles money credited to its own vault. It cannot verify external pledges or recreate that campaign’s quadratic allocation.

A spreadsheet, a public escrow model and Matchlock all got [six payout and refund pairs](docs/protocol.md) right. Both escrow designs handled repeat claims. In local mock-FHE tests, donors could read all ten of their own receipts across the cases. An unrelated wallet could read none.

On BSC testnet, the [SDK denied all nine requests](evidence/observer-matrix.log) from two disposable observers across two campaigns. These checks cover three gift receipts, two sponsor budgets and four remaining payment amounts. Addresses and timing remain public. Wrapping and single-donor totals can reveal amounts by inference. The [20 transaction links](https://matchlock-esde.onrender.com/#evidence) show activity, not plaintext amounts.

[Architecture and risks](docs/architecture.md) · [Run locally](#local-setup) · [Test tokens](#get-test-tokens) · [Earlier test output](evidence/tests.log) · [Earlier accessibility checks](evidence/accessibility.log)

## Who can check the amounts?

On the [evidence page](https://matchlock-esde.onrender.com/#evidence), choose a viewer under **Who can read the amounts?** The interactive table uses fictional values. To check actual wallet permissions, use the read-only tests below.

| Data | Direct access in Matchlock |
| --- | --- |
| Individual credited contribution | Its sender |
| Reserve and remaining refund | Sponsor |
| Remaining payout | Recipient |
| Addresses, timing, participation and wrapping | Public |

The [recorded testnet checks](evidence/third-stress.log) covered both donor accounts, the sponsor, the recipient and an unrelated address. A sponsor can infer the earned match from the reserve and refund. A single donor's amount can sometimes be inferred. Matchlock provides amount confidentiality, not anonymity.

## Test the workflow with a campaign organiser

[Open the organiser test](https://matchlock-esde.onrender.com/#trial) on a phone or desktop. The test uses fictional units, needs no wallet and leaves the saved sample alone. Refreshing restarts it.

Ask someone who handled a matching round to complete the task without coaching. Ask them to explain the payout and refund before discussing the formula. Record where they needed help, their last reconciliation method and whether they would trust a contract with the reserve. A completed task measures usability. A willingness to pilot with a real sponsor is stronger evidence of demand.

Notes are temporary. Participants can copy a reply privately or choose to post public feedback on GitHub. Nothing is sent automatically. Never include identifying donor information.

## Try a second outcome

1. Start the Open Library Fund sample. Its sponsor budget is 500 and prior gifts are 80 and 120. Choose the suggested 150 gift.
2. Review and confirm. Reveal example entries if desired. Close the round, pay the recipient and return the unused funds. Expect 700 for the library and 150 for the sponsor.
3. Choose **Check the math**. Reset the example and give 500 instead. The original 200 plus 500 in new gifts earns the full 500 match. The library gets 1,200. No refund is due.
4. Choose **New sample** to create a separate round with custom names and a matching budget. Creating or resetting replaces this device's previous fictional round. No sample data is used for onchain execution.

## Local setup

Use a desktop browser with an injected wallet for the testnet workspace. The sample also runs from the generated `offline/Matchlock.html` file without a wallet or network connection.

Node 24 and npm 11 were used. The Solidity project has its own lockfile. From the project root run

    npm ci
    npm --prefix chain ci
    npm run contracts
    npm test
    npm run build
    npm run offline
    npm run ui
    npm run preview

Use `npm run dev` for Vite development. The UI suite starts preview servers on ports 4181 and 4182. It uses headless Chromium on Linux and refreshes the sample screenshots in `evidence/`. Set CHROME to a compatible executable if needed. The offline build emits offline/Matchlock.html. Run npm run contracts after Solidity edits to refresh the bytecode and ABI in src/vault.json. A different bytecode build rejects links from older builds. Serve dist over HTTPS or use localhost. Hash routes need no rewrite rules. Do not expose private keys in Vite.

## Testnet experiment

The full build uses React, TypeScript, Vite, ethers, the Zama SDK and its chain 97 preset. It uses CSS and original SVG artwork. The contract uses Solidity, FHE and ERC-7984. No backend, AI, privileged payout operator or wallet secret is required in the source. BlackBox and Headroom informed interaction patterns only. No old deployment addresses were reused.

Run npm run check for read-only metadata and constructor simulation. BSC_RPC can specify another public BSC testnet endpoint. No keys are needed. This is not a deployment.

### Check a shared link

[Preview a completed campaign without a wallet](https://matchlock-esde.onrender.com/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8). Check both addresses with the organiser. A sponsor deposit attempt can credit zero tokens. Calculated payouts can still be unclaimed. The preview queries PublicNode first and retries through BNB Chain if records are unavailable. Each service contacted receives the public query and network metadata. [Privacy](https://matchlock-esde.onrender.com/#privacy) · [Test terms](https://matchlock-esde.onrender.com/#terms)

Open the full web app at `/#testnet` with an injected EVM wallet. Use separate disposable accounts on BSC testnet (chain 97). The offline walkthrough has no wallet access.

Embedded pages offer a read-only preview. Choose **Open Matchlock in a new tab** to use your wallet. Verify the site address and campaign details before connecting.

If the link fails validation, choose **Enter a different campaign link**. For a temporary network error, choose **Retry**. Wallet controls stay hidden until the preview succeeds. On the dashboard, you can connect separately to find campaigns saved on this device.

### Get test tokens

1. Use **Get test tokens** on the dashboard or while preparing to fund or donate. Request tBNB from the [BNB Chain faucet](https://www.bnbchain.org/en/testnet-faucet) for accounts that will send transactions. Return and choose **Refresh state**. A recipient can receive a payout without paying gas if someone else initiates it. After the campaign ends, **Check token balance** shows wallet-wide balances. Use campaign receipts to check one campaign.
2. For the sponsor and donor, check **Reveal balance** first if you already have cUSDCMock. Skip setup if sufficient.
3. Review each wallet request separately. Mint the public USDCMock shortfall up to 10, approve exactly 10 for the wrapper and wrap 10 to the connected account. An existing mismatched allowance requires a reset. Mint and wrap amounts are public.
4. After confirmation, use **Reveal balance** to verify the confidential credit. The value hides after 30 seconds. If decryption is delayed, retry the balance check before minting more. Wrapping does not contribute to a round.

### Run a testnet campaign

Connect a disposable sponsor wallet. Open **Network and service checks → Check connection** for a read-only check. New deployments repeat the check before asking for a signature, even if an earlier check passed. The app checks BSC testnet, the two token contracts, wrapper settings, Zama host code presence, the SDK preset and the relayer key metadata endpoint. An unavailable service, timeout or mismatch stops this attempt. Check the selected network, retry the connection check and review again. Existing campaign access and claims do not depend on this new deployment check.

To reproduce the [recorded check](evidence/deployment-check.log) without a wallet, run `node scripts/health.mjs` with Node 24. Optionally set `BSC_RPC` to a trusted chain 97 endpoint. This is a point-in-time availability check. It cannot certify contract implementations, future service availability or successful decryption.

1. Choose **Start a campaign**, connect the sponsor wallet and enter the recipient and 1–50 donor addresses. Set how long the sponsor has to fund the campaign and how long donors have to give. Verify the recipient address independently. The addresses and times become public and permanent when you sign.
2. Before donations open, choose **Approve spending**, then **Add matching funds**. These are separate wallet actions. **Check matching funds** shows what arrived. A confirmed transaction can move zero. Choose **Copy round link** and share it with participants.
3. During the donation window, a listed donor opens the link, checks the recipient, approves spending and selects **Send gift**. Choose **View my contribution** to check what arrived. The app keeps the amount you entered through spending approval in the current session. Review it again before signing. Each new gift is separate and final. Never send tokens directly to the campaign address.
4. After donations close, anyone can select **Calculate payouts** once. This step fixes the amounts. Use **Pay recipient** and **Refund sponsor** to send any money owed. For donors and observers these actions are optional. Expand **Help calculate payments (optional)** or **Help send payments (optional)** when available. Destinations are fixed at creation. Each transaction costs a test network fee.
5. Check the private receipt before repeating a payment. If confirmation is delayed, check the saved transaction link and wallet history. Never publish personal donor records, secret keys or viewing credentials.

### What should I see when a campaign ends?

| Connected wallet | What to check |
| --- | --- |
| Sponsor | Check your remaining refund. Return unused funds only if a balance remains. |
| Recipient | Check your remaining payout. If it is zero, open the private settlement receipt to distinguish a completed payment from an original amount of zero. |
| Invited donor | Check each contribution receipt. A recorded deposit can credit zero. |
| Other wallet | Review public transactions. Helping calculate or send payments is optional and costs a network fee. |

**Payments calculated** means the payout and refund were fixed. A payment request alone cannot confirm how much arrived. When your private view shows zero remaining, the app replaces your payment button with a completion message. Hiding the private result clears that hint too. Check again before retrying.

### Check spending permission renewal

Use a fresh test campaign with a donation window of at least 20 minutes. A completed campaign cannot reopen. As an approved donor, select **Approve spending** near the start of the donation window. Wait over ten minutes without sending a gift. Choose **Refresh state** while donations are still open. **Approve spending** should return. Approve again, send a single small test gift and check the receipt. The two approvals must not record gifts. Only the one signed gift should appear. Record the public transaction links and whether the test passed. Keep private amounts off public reports.

## Recover a draft

Open the [campaign dashboard](https://matchlock-esde.onrender.com/#testnet), select **Start a campaign** and enter addresses and time windows before connecting. Matchlock stores these fields in this tab’s session storage. They survive refresh, navigation and a network switch. Treat the draft as visible to anyone using that tab, including a different wallet holder. Choose **Clear draft** before handing over a shared device. Decrypted amounts and signing credentials are excluded. A blocked storage policy can prevent recovery.

Opening and closing times are estimates until deployment. Check the sponsor wallet and re-enter the recipient at review. Compare the full addresses with a trusted source. Selecting a shortened campaign address expands it.

## Verify a private settlement receipt

1. Open [round three](https://matchlock-esde.onrender.com/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8) with its original sponsor or recipient on chain 97.
2. Choose **View private settlement receipt**. The app checks historical state and event logs before requesting a Zama viewing permit. It never needs a transfer or token approval to read history.
3. Check the original entitlement, cumulative amount paid and remaining balance at the displayed block. The receipt hides after 30 seconds or when the page becomes hidden. Use the linked claim attempts to inspect execution. A later retry can move zero.

The client subtracts two authorised decrypted balances locally. It trusts the connected RPC for historical chain data. The result is a private reconciliation view, not a transferable proof or a public statement of the amount. If a claim occurred in the finalization block or the RPC lacks history, use the existing remaining balance check. Never infer that a zero balance alone proves a specific past payment.

Run `node scripts/settlement-check.mjs` with Node 24 and a historical BSC testnet RPC to check both roles across all three campaigns. Set `BSC_RPC` to override the default. This read-only test checks event references and encrypted state transitions without requesting signatures. The local FHE simulation checks decryption after retries. Live receipt decryption still requires an authorised participant.

## Returning to a campaign

Open a verified round and expand **My campaigns** to save a local name. The shared link contains only the deployment transaction hash. Labels and bookmarks stay in this browser, grouped by account, and are readable by other users of the device. Keep the original link as a backup. On the dashboard, the sponsor can also return to the last campaign created with the connected wallet on this device.

The timer estimates block time. When the visible campaign is idle, read-only checks update the phase and spending permission. Checks pause during token setup, signing, pending operations and private viewing. Use Refresh state if a change is delayed. The contract uses block time. At settlement, the sponsor and recipient should reveal their remaining entitlement before requesting a claim. Anyone may submit the transaction, but the recipient is fixed.

## Safety review and recovery

This is a developer review of the pilot, not an independent audit.

- **Deposits.** Sponsor funding ends at opening. Only listed donors can deposit during the gift window. Each sender has a nonce. An overdraw can produce a zero receipt. Decrypt the receipt before retrying. Expired operator access affects new deposits only.
- **Custody.** Use **Add matching funds** or **Send gift**. Direct transfers are outside the ledger and may remain stuck permanently. There is no early refund or emergency recovery. A valid but inaccessible recipient address cannot be corrected after deployment. Check every address in the wallet and review screen.
- **Settlement.** Anyone can finalize after close. Claims subtract the amount actually moved. A mined claim alone cannot establish the amount. Recheck the remaining entitlement and recipient balance. A zero entitlement requires no further claim.
- **Recovery.** Reconnect the original wallet and use Check pending transaction. A missing receipt is inconclusive. Check wallet history and the explorer for replacements. Clearing a local reminder never cancels a transaction. Legacy pending records created before account isolation can appear across accounts until resolved. Avoid concurrent writes from multiple tabs.
- **Trust.** The browser relies on the wallet RPC for chain state and deployment verification, and the configured confidential token and Zama infrastructure for computation and access. A matching bytecode prefix is a compatibility check. No off-chain identity or donor independence is verified. Avoid real assets.

## Financial rules

Before close only actual token receipts enter the relevant encrypted ledger. Match is the smaller of gifts and reserve. Recipient receives gifts plus match. Sponsor receives reserve less match. Both claims reduce liabilities by actual movement. Replay protection is per sender and deposit nonce. Only a single asset is accepted. The demo relies on the confidential token supply fitting uint64 and having standard transfer semantics.

## Round 1 · Unused reserve · 26 December 2026

[Vault on BscScan](https://testnet.bscscan.com/address/0x853cf8fd9f1415e8cb46a086c42e11cf9475b1a1) · [Source revision](https://github.com/Tajudeeen/matchlock/tree/20c79234af4a627e8461efc0145ed4e2f88c7e89)

All eight chain 97 receipts returned status 1. The sponsor and recipient reported the expected final balances after two extra recipient claims. Public receipts confirm execution. They cannot show the encrypted amounts or prove how much each claim transferred. This single round does not establish replay safety for all cases.

| Action | Block | Receipt |
| --- | ---: | --- |
| Vault deployment | 150751283 | [0x555e7b5b…](https://testnet.bscscan.com/tx/0x555e7b5be116089159004476cbd5873b01dfeabd6217242e0e78eed94fbf7195) |
| Sponsor deposit | 150752023 | [0xc8f93465…](https://testnet.bscscan.com/tx/0xc8f93465e88eaef2583fa7cad1e9ca6eb353fefc103d8a2ebad8f115c09a75cd) |
| Donor deposit | 150756211 | [0xe4cd3afc…](https://testnet.bscscan.com/tx/0xe4cd3afca4da931da3b1d391811b318d05b77b9fd75ee613bf22d98e1a76aa8f) |
| Round finalization | 150758008 | [0xcc8eace4…](https://testnet.bscscan.com/tx/0xcc8eace4a60af22f7a01a23ea6aa6120fbdfcb4f5972f1f822b466a28fd4aa79) |
| Recipient claim | 150758831 | [0xa47af79d…](https://testnet.bscscan.com/tx/0xa47af79d388a83c44b3739da5e188862410fb66df6c3bc6d30c0556ded3fbaed) |
| Sponsor refund claim | 150759398 | [0x0a6ed4d6…](https://testnet.bscscan.com/tx/0x0a6ed4d6f365679e538a42d2951de202782d0457053522ae4acd54357217eb02) |
| Recipient retry 1 | 150759779 | [0x395b54e0…](https://testnet.bscscan.com/tx/0x395b54e0d6a9b443877898b4b04558aba5974b17b44f6b828efd1da2461de17b) |
| Recipient retry 2 | 150760266 | [0x864d39ff…](https://testnet.bscscan.com/tx/0x864d39ff5cc7eda820190da858578fc0678461baaad97a8d7aa40a8676b8fee7) |

## Round 2 · Full reserve used · 26 December 2026

[Second vault](https://testnet.bscscan.com/address/0x90d801c49d1d042c135a4e72d788ad4334f438ad) · [Open all timelines](https://matchlock-esde.onrender.com/#evidence)

The gift exceeded the sponsor’s reserve. The tester reported that the full gift plus the capped match reached the recipient and no refund was due. The five public receipts confirm execution. Amounts were checked privately in the wallet. All five receipts returned status 1.

| Action | Block | Receipt |
| --- | ---: | --- |
| Vault deployment | 150767168 | [0x297db70a…](https://testnet.bscscan.com/tx/0x297db70a45b6db2e3258ad1373f5493bcd8afdacafb1bccde1bbd547af3f85d1) |
| Sponsor deposit | 150767913 | [0xccfe12aa…](https://testnet.bscscan.com/tx/0xccfe12aa611c93b1fc17fce4373c223151e0f607d897b5d16d57a26c707a52b1) |
| Donor deposit | 150770850 | [0x50901d71…](https://testnet.bscscan.com/tx/0x50901d717eb22a0e3d8c9aa0f1c7152b094fad47e1298f4920e6365d15c28faf) |
| Round finalization | 150772092 | [0x01d5da33…](https://testnet.bscscan.com/tx/0x01d5da331f8e3c362ef90672ffdd476efef39bcda416559716472370479a1c88) |
| Recipient claim | 150772773 | [0x8e973488…](https://testnet.bscscan.com/tx/0x8e97348854dc275a025b395c168f12acb4f99b2ddf7a3dd74995f5fc2e746389) |

## Round 3 · Two donors · 26 December 2026

Two donor wallets each recorded one gift. The tester checked both private receipts, confirmed the recipient received the payout and the sponsor received the unused reserve, and reported zero remaining on both claims. Public receipts confirm execution. Amounts were checked privately. Both donor accounts were controlled by the tester. This checks account separation, not independent adoption.

| Action | Block | Transaction |
| --- | --- | --- |
| Vault deployment | 150801823 | [0xaac34fb2…](https://testnet.bscscan.com/tx/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8) |
| Sponsor deposit | 150802403 | [0x461c7afc…](https://testnet.bscscan.com/tx/0x461c7afc6e8c89ca85d2005071148e5150be627abfda78f8eb8ecc47bd8a9618) |
| First donor deposit | 150803611 | [0x66da5f6d…](https://testnet.bscscan.com/tx/0x66da5f6da55052462772ebf1677c6ff9a601d3ad54f248852a620eaafcb11ea7) |
| Second donor deposit | 150804366 | [0xd6a5c8dc…](https://testnet.bscscan.com/tx/0xd6a5c8dc540f7c7f447b92683b1ead8255f8c443c9cfec40e52cd594191b16af) |
| Round finalization | 150804957 | [0x838e985c…](https://testnet.bscscan.com/tx/0x838e985cfd55f4ad84f6e994e0b5dbe1d60449dc991eed1c369ac186db012dbc) |
| Recipient claim | 150805485 | [0x50f974d0…](https://testnet.bscscan.com/tx/0x50f974d061bf786024e637b69c4c6b59329c09d327c2c709549df3f3fd78f9ee) |
| Sponsor refund | 150806098 | [0xbf7e5b67…](https://testnet.bscscan.com/tx/0xbf7e5b671fcc07c1c1f530dd610e2396d48a25f7b53111c96d0b3126d17948ed) |

Run `node scripts/expiry.mjs` with a historical BSC testnet RPC to reproduce the [operator checks](evidence/expiry.log). All three permissions were active at approval and inactive after their deadlines. The donation window closed at the same time as donor permissions expired, so this does not test reauthorisation during an open campaign.

## Read-only stress checks

Run `npm --prefix chain run compile` then `node scripts/stress.mjs`. The script pins one live BSC testnet block and reads the first campaign by default. Add `--second` for the second vault or `--third` for the [two-donor checks](evidence/third-stress.log). It checks the access list for four encrypted values across the sponsor, donor, recipient and an unrelated address. Public decryption must be disabled. It simulates late deposits, repeated finalization and both claim paths using eth_call. No key is required. See [the recorded run](evidence/stress.log).

A separate constructor simulation uses synthetic inputs and the configured wrapper to exercise an above-cap payout, retry and refund. This checks that the chain accepts those operations. Only local mock-FHE tests assert the resulting amounts. A read of the access list does not test a live decryption request.

## Reproduce the release checks

Run from the repository root after local setup. Only `scripts/observer.mjs` signs a disposable viewing permit in this group. No user key is required.

    node scripts/gas.mjs
    node scripts/stress.mjs --third
    node scripts/expiry.mjs
    node scripts/observer.mjs
    node scripts/observer.mjs --third
    node tests/public-round.mjs

The [20 vault receipts](evidence/gas.csv) cost 0.0012902109 tBNB in total. Setup and service costs are excluded. The last command loads the third vault at mobile width using a read-only provider. It checks the public preview before account access, then simulates the observer, sponsor, recipient and both donor addresses. It checks which controls appear without signing, decrypting or proving ownership of any wallet. Historical checks need an RPC with historical state.

## Evidence and limits

[30 December internal review](docs/release-review.md#current-release) · [Nine SDK denials](evidence/observer-matrix.log) · [Permission and settlement checks](evidence/pilot-review.log)

If another tab has already recorded a pending transaction for your account, use **Refresh state** and **Check pending transaction** before signing another request. Use one tab at a time. A local reminder cannot coordinate separate devices or simultaneous wallet prompts.

Run `npm test` for the current 26 Node tests and 20 Hardhat cases. The browser suite also covers draft recovery, clearing a draft, simulated wallet switching, explicit sponsor confirmation and recovery when a dashboard download fails. The older evidence files below record the earlier release.

- evidence/tests.log records 19 local Hardhat mock-FHE cases and 17 Node tests covering ledger, wallet, roster, countdown, local storage and token setup. The 10,201 arithmetic pairs are plaintext examples, not encrypted network executions.
- evidence/browser.log covers desktop and mobile-width Chromium runs including the offline file, input validation, both settlements, refresh, reset, new sample, verification and missing-wallet fallback for web builds. An injected test provider simulated zero gas and a declined mint after a partial balance. The synthetic provider also checks donor review, per-account pending records, local link removal and recovery after a missing receipt. It cannot establish real wallet behavior.
- evidence/preflight.log records chain 97, block 150545690, decimals, symbol, simulated setOperator and 4666 bytes of vault runtime. A second read-only constructor checked min, addition, subtraction, permissions and a zero-value confidential transfer with its returned handle. A third simulated mint, approval and wrapping of 10 USDCMock and checked the handle and spent allowance. These eth_call checks verify host acceptance only. They do not exercise a user input proof, asynchronous coprocessor, nonzero transfer or decryption.
- A local mock-FHE test checks two gifts above the cap, a repeated payout, and access restrictions for receipts and entitlements. The tester reopened the third campaign on a phone with the recipient account and confirmed its settled status and expected private balance. See the [release review](docs/release-review.md). See the [observer test scope](docs/protocol.md#separate-live-permission-check) for the scope of the live denial. The browser build reports optional Node URL externalization in the SDK, library directives and large crypto chunks. Check browser WASM loading before signing.
- No audit, mainnet support, externally verified identity, anti-collusion guarantee, emergency withdrawal, pause or upgrade. A zero reserve still permits gifts. Testnet only. Sponsored wallets can be related. Timing, account links, wrapping amounts, and a single donor's inferred amount can be visible. Individual amounts are intentionally visible in the simulation. Never enter sensitive data there.
- No independent adoption claims. The fictional scenario uses a capped 1:1 match. The historical campaign used quadratic allocation.

## Primary references

[Matching sponsor](https://forum.zcashcommunity.com/t/announcing-a-crowd-funding-campaign-for-a-gitcoin-zcash-pilot/36457/12) · [Campaign retrospective](https://www.fundingthecommons.io/funding-internet-freedom/) · [Zama registry](https://github.com/zama-ai/protocol-registry/blob/main/testnet.md) · [ERC-7984](https://eips.ethereum.org/EIPS/eip-7984)

Font, React and icon licenses are included in licenses/. Preserve third-party notices when redistributing.

## Testnet input verification

After compiling the contracts run `npm run check:input`. The Node SDK prepares a synthetic two-unit euint64, gets an input proof from the Zama testnet relayer and runs a read-only constructor call against chain 97 with the same input verification function as MatchVault. The generated public address is disposable. Nothing is signed or broadcast. The test sends synthetic ciphertext and public addresses to the testnet relayer and RPC. It requires network access. The test result in evidence/input-proof.log is separate from the compatibility checks above.

The web workspace reads the connected wallet's public gas balance and operator permission. It rechecks the authority, deadline and expected deposit nonce after encryption. A wallet signature is still required for each write. The SDK proof check used Node, not the browser wallet flow.

### Reproducing the first round

Use a disposable sponsor, donor and recipient, each with test gas. The sponsor needs 5 cUSDCMock, and the donor needs 2 cUSDCMock, both shielded using the setup above or acquired separately. Confirm the wallet and testnet address before every signature. Use the full web build, never the offline walkthrough. Save the deployment link.

1. Deposit 5 before opening. Decrypt the sponsor receipt and check the reserve is 5. Choose **Remove spending permission** if it is still active.
2. After opening, deposit 2 from the approved donor. Check that donor receipt 0 reveals 2. Choose **Remove spending permission** if it is still active. Do not treat a mined transaction with an unreadable receipt as payment.
3. At close, finalize. Use **Check remaining payout** as the recipient and **Check remaining refund** as the sponsor. Expect 4 and 3 respectively before any payments. Claim both. Check each remaining entitlement is zero and confirm recipient balance changes separately.
4. For a deliberate retry test only, get permission first and use test gas. Hide the private result to restore the action, then repeat each payment request once. Verify that neither recipient sees a second credit. Check that a different wallet cannot read the gift.
5. Record network, contract, source commit, tx links and any failures. Keep private financial inputs and wallet credentials out of the repository. If any check fails, stop before a larger round.
