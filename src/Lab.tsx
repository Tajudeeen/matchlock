import { PublicCampaign, checkedCampaign, phaseLabel } from "./PublicCampaign";
import { Guide } from "./Guide";
import { readHistory, reconcile } from "./settlement";
import { useDraft } from "./useDraft";
import { useEffect, useState, useRef } from "react";
import {
  BrowserProvider,
  Contract,
  ContractFactory,
  formatEther,
  ZeroHash,
  type ContractTransactionResponse,
} from "ethers";
import { Note, LinkOut, Dialog, completedCampaign } from "./common";
import { checkDeployment, confirmsRecipient } from "./deployment";
import vault from "./vault.json";
import { parse, fmt, inferenceRisk } from "./domain";
import { Landscape } from "./Landscape";
import TestTokens from "./TestTokens";
import { wrapper as token, faucet } from "./tokenSetup";
const tokenAbi = [
  "function setOperator(address,uint48)",
  "function isOperator(address,address) view returns(bool)",
  "function decimals() view returns(uint8)",
  "function symbol() view returns(string)",
];
const etherscan = "https://testnet.bscscan.com/";
type Session = {
  account: string;
  provider: BrowserProvider;
  asset: Contract;
  round?: Contract;
  deployed?: number;
  owner?: string;
  sponsorAttempts?: bigint;
  to?: string;
  start?: number;
  end?: number;
  gas: bigint;
  authorized?: boolean;
  eligible?: boolean;
  phase?: string;
  clock?: number;
  n?: bigint;
};
const eth = () => (window as any).ethereum;
const now = async (p: BrowserProvider) =>
  (await p.getBlock("latest"))!.timestamp;
const recentKey = "ml-deployment";
import {
  campaignPhase,
  receiptIndex,
  pendingKey as pendingFor,
  terms,
  verifyAccount,
  verifyWrite,
  isHash,
  nextStepForCampaign,
} from "./roundSafety";
import { Countdown, RoundShelf } from "./RoundTools";
const txlink = (hash: string) => (
  <LinkOut href={etherscan + "tx/" + hash}>View transaction</LinkOut>
);
function Address({ value }: { value: string }) {
  const [full, toggle] = useState(false);
  const [copied, copy] = useState(false);
  return (
    <span className="address">
      <button
        type="button"
        className="link"
        aria-expanded={full}
        onClick={() => toggle(!full)}
      >
        {full ? value : value.slice(0, 8) + "…" + value.slice(-6)}
      </button>{" "}
      <button
        type="button"
        className="link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            copy(true);
            setTimeout(() => copy(false), 1800);
          } catch {
            toggle(true);
          }
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
function Schedule({ delay, duration }: { delay: string; duration: string }) {
  const [clock, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const a = Number(delay),
    b = Number(duration);
  if (
    !Number.isInteger(a) ||
    a < 2 ||
    a > 1440 ||
    !Number.isInteger(b) ||
    b < 1 ||
    b > 43200
  )
    return null;
  const date = (minutes: number) =>
    new Date(clock + minutes * 60000).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  return (
    <div className="schedule">
      <strong>Estimated local times</strong>
      <div>Opens {date(a)}</div>
      <div>Closes {date(a + b)}</div>
      <small>
        The network sets the exact times when you create the campaign.
      </small>
    </div>
  );
}
export default function Lab({ address }: { address?: string }) {
  if (window.self === window.top) return <WalletWorkspace address={address} />;
  // Embedded previews never mount the wallet, account listeners or signing controls.
  const route = address && isHash(address) ? "#testnet/" + address : "#testnet";
  return (
    <div className="slim">
      <section className="intro">
        <h1>Read-only preview</h1>
        <p>
          Open Matchlock in its own tab to connect a wallet or create a
          campaign. Check the site address before signing.
        </p>
        <LinkOut href={location.origin + location.pathname + route}>
          Open Matchlock in a new tab
        </LinkOut>
      </section>
      {address && <PublicCampaign hash={address} onVerified={ignorePreview} />}
    </div>
  );
}
function ignorePreview() {}
function WalletWorkspace({ address: hash }: { address?: string }) {
  // A zero remainder can only be known during an authorised private view.
  // Hide the hint along with the amount, including on tab switches.
  const [nothingDue, setNothingDue] = useState(false);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const [repeat, repeatAddress] = useState("");
  const [draftError, setDraftError] = useState("");
  const [health, setHealth] = useState("");
  const [setup, setSetup] = useState(false);
  const [session, setSession] = useState<Session>(),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [amount, setAmount] = useState(""),
    [result, reveal] = useState<React.ReactNode>(""),
    [tx, setTx] = useState(""),
    [confirm, review] = useState(""),
    [missing, setMissing] = useState(""),
    [pending, setPending] = useState("");
  useEffect(() => {
    if (error && !busy) errorBox.current?.focus();
  }, [error, busy]);
  const draft = useDraft();
  const [start, chooseStart] = useState(() => !!draft.notice);
  const [linkInput, setLinkInput] = useState("");
  const [verified, setVerified] = useState(false);
  const canConnect = !hash || (isHash(hash) && verified);
  function chooseTask(create: boolean) {
    chooseStart(create);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(
          create ? ".campaignScope" : ".openCampaign input",
        )
        ?.focus(),
    );
  }
  const { to, list, delay, duration } = draft;
  const [index, setIndex] = useState("");
  const [accepted, accept] = useState(false);
  const active = useRef(false);
  const s = session,
    r = s?.round,
    owner = s?.owner === s?.account,
    recipient = s?.account === s?.to;
  useEffect(() => {
    if (!result) return;
    const hide = () => {
      setNothingDue(false);
      reveal("");
    };
    const timer = setTimeout(hide, 30000);
    const onVisibility = () => {
      if (document.hidden) hide();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [result]);
  const pendingKey = s ? pendingFor(s.account) : "";
  const role = owner
    ? "Sponsor"
    : recipient
      ? "Recipient"
      : s?.eligible
        ? "Eligible donor"
        : "Observer";
  const latest = s && localStorage.getItem(recentKey + ":" + s.account);
  useEffect(() => {
    // The first connection can itself trigger both events. Verify the resulting
    // signer before attaching the session. Drop all private state on later changes.
    const clear = () => {
      if (active.current) location.reload();
    };
    eth()?.on?.("accountsChanged", clear);
    eth()?.on?.("chainChanged", clear);
    return () => {
      eth()?.removeListener?.("accountsChanged", clear);
      eth()?.removeListener?.("chainChanged", clear);
    };
  }, []);
  const [syncWarning, warn] = useState("");
  const selected = receiptIndex(index, s?.n ?? 0n);
  function chooseReceipt(n: bigint) {
    reveal("");
    setIndex(String(n));
  }
  // Read-only boundary checks. Never open a wallet prompt in the background.
  useEffect(() => {
    if (
      !s ||
      !r ||
      busy ||
      pending ||
      confirm ||
      result ||
      setup ||
      s.phase === "Finalized"
    )
      return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const boundary = s.phase === "Funding" ? s.start! : s.end!;
    async function sync() {
      if (document.visibilityState === "visible") {
        try {
          await verifyAccount(eth(), s!.account);
          const [time, frozen, authorized, n, sponsorAttempts] =
            await Promise.all([
              now(s!.provider),
              r!.finalized(),
              s!.asset.isOperator(s!.account, r!.target),
              r!.next(s!.account),
              r!.next(s!.owner),
            ]);
          if (cancelled) return;
          const phase = campaignPhase(Number(time), s!.start!, s!.end!, frozen);
          warn("");
          if (
            phase !== s!.phase ||
            authorized !== s!.authorized ||
            n !== s!.n ||
            sponsorAttempts !== s!.sponsorAttempts
          ) {
            setSession((prev) =>
              prev === s
                ? {
                    ...s!,
                    phase,
                    authorized,
                    sponsorAttempts,
                    n,
                    clock: Number(time) * 1000 - Date.now(),
                  }
                : prev,
            );
            if (n !== s!.n) setIndex(n ? String(n - 1n) : "");
            return;
          }
        } catch {
          if (!cancelled)
            warn(
              "Automatic update paused. Use Refresh state before continuing.",
            );
        }
      }
      if (!cancelled) timer = setTimeout(sync, 15000);
    }
    timer = setTimeout(
      sync,
      s.phase === "Ready to close"
        ? 15000
        : Math.max(
            1200,
            Math.min(30000, boundary * 1000 - Date.now() - s.clock! + 800),
          ),
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [s, r, busy, pending, confirm, result, setup]);
  async function run(fn: () => Promise<void>) {
    setError("");
    setStatus("");
    setNothingDue(false);
    setBusy("Checking wallet…");
    reveal("");
    try {
      await fn();
    } catch (e: any) {
      setError(
        e.code === 4001 || e.code === "ACTION_REJECTED"
          ? "Request declined. Check your wallet before retrying."
          : e.code
            ? "Could not verify this step. Check the network, wallet permissions and transaction history before retrying."
            : e.message?.slice(0, 200) ||
              "Action failed. Refresh before retrying.",
      );
    } finally {
      setBusy("");
    }
  }
  async function checkServices(session: Session) {
    setHealth("");
    setBusy("Checking BSC, test tokens and Zama key service…");
    try {
      const block = await checkDeployment(session.provider);
      setHealth(
        "Last check passed at block " +
          block +
          ". The network, test tokens and Zama privacy service responded.",
      );
    } catch (e: any) {
      const message =
        e?.code || !(e instanceof Error)
          ? "BSC read failed. Check your wallet network and retry."
          : e.message.slice(0, 190);
      throw Error(message + " No transaction was sent by this check.");
    }
  }
  async function connect() {
    if (!canConnect) throw Error("Check the campaign link before connecting.");
    try {
      localStorage.getItem("ml-pending");
    } catch {
      throw Error(
        "Enable site storage for pending transaction recovery before connecting.",
      );
    }
    setHealth("");
    if (!eth())
      throw Error(
        "Open this page in your wallet’s browser or install a compatible browser wallet such as MetaMask. You can try the sample without a wallet.",
      );
    if (Number(await eth().request({ method: "eth_chainId" })) !== 97) {
      await eth().request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x61" }],
      });
    }
    await eth().request({ method: "eth_requestAccounts" });
    const provider = new BrowserProvider(eth()),
      signer = await provider.getSigner();
    if ((await provider.getNetwork()).chainId !== 97n)
      throw Error("Choose BSC testnet (97).");
    const asset = new Contract(token, tokenAbi, signer);
    if (
      (await asset.decimals()) !== 6n ||
      (await asset.symbol()) !== "cUSDCMock"
    )
      throw Error(
        "This is not the expected test token. Stop and check the network.",
      );
    const next: Session = {
      provider,
      account: signer.address,
      asset,
      gas: await provider.getBalance(signer.address),
    };
    if (hash) {
      const { round, receipt } = await checkedCampaign(provider, hash, signer);
      const [a, b, start, end, eligible, n, frozen, time] = await Promise.all([
        round.sponsor(),
        round.beneficiary(),
        round.start(),
        round.end(),
        round.eligible(signer.address),
        round.next(signer.address),
        round.finalized(),
        now(provider),
      ]);
      Object.assign(next, {
        round,
        deployed: receipt.blockNumber,
        owner: a,
        sponsorAttempts: await round.next(a),
        to: b,
        start: Number(start),
        end: Number(end),
        eligible,
        authorized: await asset.isOperator(signer.address, round.target),
        n,
        clock: Number(time) * 1000 - Date.now(),
        phase: campaignPhase(Number(time), Number(start), Number(end), frozen),
      });
      setIndex(n ? String(n - 1n) : "");
    }
    warn("");
    setDraftError("");
    await verifyAccount(eth(), next.account);
    active.current = true;
    setSession(next);
    setPending(
      localStorage.getItem(pendingFor(next.account)) ||
        localStorage.getItem("ml-pending") ||
        "",
    );
  }
  async function track(
    t: ContractTransactionResponse,
    deployment = false,
    step = "",
    action = "",
  ) {
    const key = (deployment ? "new:" : step ? step + ":" : "tx:") + t.hash;
    setTx(t.hash);
    setPending(key);
    try {
      localStorage.setItem(pendingKey, key);
    } catch {
      setStatus(
        "Storage unavailable. Save the transaction link before leaving.",
      );
    }
    setBusy("Sent to BSC testnet. Waiting for confirmation. Do not resend.");
    let receipt;
    try {
      receipt = await t.wait(1, 90000);
    } catch (e: any) {
      if (e.code === "TRANSACTION_REPLACED" && e.receipt) {
        setTx(e.receipt.hash);
        if (e.cancelled || e.receipt.status !== 1) {
          clearPending(key);
          throw Error(
            "Wallet replaced or cancelled this action. Inspect the replacement before continuing.",
          );
        }
        return complete(key, e.receipt.hash, action);
      }
      if (e.receipt?.status === 0) {
        clearPending(key);
        throw Error(
          "Transaction reverted. Refresh the round and review the failed transaction.",
        );
      }
      throw Error(
        "Confirmation still unknown. Check the pending transaction below before sending anything else.",
      );
    }
    if (!receipt?.status) throw Error("Not confirmed. Check the transaction.");
    await complete(key, t.hash, action);
  }
  function clearPending(key: string) {
    for (const k of [pendingKey, "ml-pending"])
      if (localStorage.getItem(k) === key) localStorage.removeItem(k);
    setPending(
      localStorage.getItem(pendingKey) ||
        localStorage.getItem("ml-pending") ||
        "",
    );
  }
  async function complete(
    key: string,
    confirmed = key.split(":")[1],
    action = "",
  ) {
    clearPending(key);
    setTx(confirmed);
    if (key.startsWith("new:")) {
      try {
        localStorage.setItem(recentKey + ":" + s!.account, confirmed);
      } catch {
        /* The deployment URL is still usable. */
      }
      if (!hash && !pending) draft.clearIfUnchanged();
      location.hash = "testnet/" + confirmed;
      return;
    }
    if (action !== "Authorize") setAmount("");
    try {
      await connect();
    } catch {
      active.current = false;
      setSession(undefined);
      setError(
        "Transaction confirmed, but refresh failed. Do not resend. Reconnect to check the receipt.",
      );
      return;
    }
    if (!key.startsWith("tx:")) {
      setSetup(true);
      setStatus(
        key.startsWith("Wrap:")
          ? "Wrap confirmed. Reveal your private balance to verify the credit before minting again."
          : key.split(":")[0] +
              " confirmed. Check the refreshed token balances.",
      );
      return;
    }
    const message: Record<string, string> = {
      Authorize:
        "Spending approved. No tokens moved. Check the amount and sign your deposit before permission expires.",
      Revoke:
        "Spending permission removed. Earlier deposits stay in the campaign.",
      Deposit: owner
        ? "Deposit processed. Select Check matching funds to verify the amount."
        : "Gift processed. Select View my contribution to check what arrived.",
      Finalize:
        "Amounts calculated. The payout and any refund still need separate payments.",
      "Pay beneficiary":
        "Payment request confirmed. The recipient can check the private receipt for the amount paid.",
      "Return reserve":
        "Refund request confirmed. The sponsor can check the private receipt for the amount returned.",
    };
    setStatus(
      message[action] ??
        "Transaction confirmed. Check the original campaign and its receipt before repeating an action.",
    );
  }
  async function check() {
    const receipt = await s!.provider.getTransactionReceipt(
      pending.split(":")[1],
    );
    if (!receipt) {
      setMissing(pending);
      throw Error(
        "Transaction not found or pending. Check your wallet and explorer. Do not resend.",
      );
    }
    setMissing("");
    if (receipt.status === 0) {
      clearPending(pending);
      throw Error("Transaction reverted. Refresh before retrying.");
    }
    await complete(pending);
  }
  async function act(kind: string) {
    review("");
    if (!s || pending) throw Error("Resolve pending transactions first.");
    if (s.gas === 0n) throw Error("Add test gas and refresh before signing.");
    const ready = () => verifyWrite(eth(), s.account, localStorage);
    await ready();
    if (kind === "Deploy") {
      if (!accepted || !confirmsRecipient(to, repeat))
        throw Error("Confirm the full recipient address before deploying.");
      await checkServices(s);
    }
    const time = await now(s.provider);
    await ready();
    setBusy("Review the request in your wallet…");
    if (kind === "Deploy") {
      const { donors, recipient } = terms(s.account, token, to, list);
      const start = time + Number(delay) * 60;
      const factory = new ContractFactory(
        vault.abi,
        vault.bytecode,
        await s.provider.getSigner(s.account),
      );
      await ready();
      const deployed = await factory.deploy(
        token,
        recipient,
        donors,
        start,
        start + Number(duration) * 60,
      );
      return track(deployed.deploymentTransaction()!, true);
    }
    if (!r) throw Error("Open a campaign first.");
    if (
      kind === "Authorize" &&
      (time >= (owner ? s.start! : s.end!) ||
        (!owner && (time < s.start! || !s.eligible)))
    )
      throw Error(
        "This deposit window is not active. Refresh the campaign before approving.",
      );
    if (kind === "Authorize" || kind === "Revoke")
      return track(
        await s.asset.setOperator(
          r.target,
          kind === "Revoke"
            ? 0
            : Math.min(time + 600, owner ? s.start! : s.end!),
        ),
        false,
        "",
        kind,
      );
    if (kind === "Finalize") {
      if (time < s.end! || (await r.finalized())) {
        throw Error(
          "The campaign is still open or payments were already calculated. Refresh state to see the next step.",
        );
      }
      await ready();
      return track(await r.finalize(), false, "", kind);
    }
    if (kind === "Pay beneficiary" || kind === "Return reserve")
      return track(await r.claim(kind === "Return reserve"), false, "", kind);
    if (kind !== "Deposit") throw Error("Unknown action");
    const checkPermission = async () => {
      await verifyAccount(eth(), s.account);
      if (!(await s.asset.isOperator(s.account, r.target))) {
        setSession((current) =>
          current === s ? { ...s, authorized: false } : current,
        );
        throw Error(
          "Permission missing or expired. Select Approve spending again while donations or funding are open.",
        );
      }
      if ((await r.next(s.account)) !== s.n)
        throw Error(
          "Another deposit was recorded. Refresh and review the latest receipt first.",
        );
      const blockTime = await now(s.provider);
      if (blockTime >= (owner ? s.start! : s.end!))
        throw Error("Deposit window closed. Refresh the round.");
    };
    await checkPermission();
    const n = parse(amount);
    const sdk = (await import("./privacy")).makeSDK(eth());
    try {
      setBusy("Encrypting your amount locally. A signature request follows…");
      const { encryptedValues, inputProof } = await sdk.encrypt({
        values: [{ type: "euint64", value: n }],
        userAddress: s.account as `0x${string}`,
        contractAddress: r.target as `0x${string}`,
      });
      await checkPermission();
      await ready();
      setBusy("Sign the encrypted deposit…");
      await track(
        await r.deposit(encryptedValues[0], inputProof, s.n),
        false,
        "",
        kind,
      );
    } finally {
      sdk.terminate();
    }
  }
  async function historyReceipt() {
    if (!s?.deployed || !r || (!owner && !recipient)) return;
    await verifyAccount(eth(), s.account);
    setBusy("Checking the original amounts and payment history…");
    const history = await readHistory(
      s.provider,
      r,
      s.account,
      s.deployed,
    ).catch(() => {
      throw Error(
        "We couldn’t verify the original amount. Your wallet may lack older records, or a payment may have happened in the same block as the calculation. You can still check what is left to pay.",
      );
    });
    await verifyAccount(eth(), s.account);
    const address = r.target as `0x${string}`;
    const handles = [...new Set([history.original, history.remaining])];
    setBusy("Approve private receipt viewing in your wallet…");
    const sdk = (await import("./privacy")).makeSDK(eth());
    try {
      await sdk.permits.grantPermit([address]);
      const values = await sdk.decryption.decryptValues(
        handles.map((encryptedValue) => ({
          encryptedValue,
          contractAddress: address,
        })),
      );
      await verifyAccount(eth(), s.account);
      const original = values[history.original],
        remaining = values[history.remaining];
      if (typeof original !== "bigint" || typeof remaining !== "bigint")
        throw Error("Receipt could not be decrypted.");
      const { paid, status } = reconcile(original, remaining);
      if (!history.attempt && paid !== 0n)
        throw Error("Could not confirm claim activity.");
      if (document.hidden)
        throw Error(
          "Receipt hidden while you were away. Open it again to view it.",
        );
      setNothingDue(remaining === 0n);
      reveal(
        <section className="historyReceipt">
          <h3>
            {owner ? "Sponsor refund" : "Recipient payout"} · {status}
          </h3>
          <small>
            Campaign {address} · Block {history.block}
          </small>
          <div>
            Originally due <b>{fmt(original)} cUSDCMock</b>
          </div>
          <div>
            Paid to date <b>{fmt(paid)} cUSDCMock</b>
          </div>
          <div>
            Remaining <b>{fmt(remaining)} cUSDCMock</b>
          </div>
          <LinkOut href={etherscan + "tx/" + history.frozen}>
            See when the amounts were calculated
          </LinkOut>
          {history.first && history.first !== history.attempt?.hash && (
            <LinkOut href={etherscan + "tx/" + history.first}>
              First payment request
            </LinkOut>
          )}
          {history.attempt ? (
            <LinkOut href={etherscan + "tx/" + history.attempt.hash}>
              Latest payment request ·{" "}
              {new Date(history.attempt.when * 1000).toLocaleString()}
            </LinkOut>
          ) : (
            <span>No payment request recorded</span>
          )}
          <small>
            Paid to date equals the original amount minus what remains. A
            payment request alone does not prove money moved. This receipt hides
            after 30 seconds.
          </small>
        </section>,
      );
    } finally {
      sdk.terminate();
    }
  }
  async function unlock(kind: string) {
    if (!s || !r) return;
    await verifyAccount(eth(), s.account);
    if (kind === "receipt" && selected === null)
      throw Error("Choose a recorded receipt.");
    const handle =
      kind === "receipt"
        ? await r.receipt(s.account, BigInt(index))
        : await r[kind]();
    if (handle === ZeroHash)
      throw Error("No receipt or balance recorded here.");
    setBusy("Approve private viewing in your wallet…");
    const sdk = (await import("./privacy")).makeSDK(eth());
    try {
      const address = r.target as `0x${string}`;
      await sdk.permits.grantPermit([address]);
      const values = await sdk.decryption.decryptValues([
        { encryptedValue: handle, contractAddress: address },
      ]);
      await verifyAccount(eth(), s.account);
      const n = values[handle];
      if (typeof n !== "bigint")
        throw Error("Amount not verified. Try again after synchronization.");
      if (document.hidden)
        throw Error("Amount hidden while you were away. View it again.");
      setNothingDue((kind === "due" || kind === "unused") && n === 0n);
      reveal(
        ((
          {
            unused: "Remaining refund",
            due: "Remaining payout",
            receipt: "Your receipt #" + index,
            reserve: "Matching funds deposited",
          } as Record<string, string>
        )[kind] ?? kind) +
          " · " +
          fmt(n) +
          " cUSDCMock" +
          (kind === "receipt" && n === 0n ? " · No funds moved" : ""),
      );
    } finally {
      sdk.terminate();
    }
  }
  const actionLabel = (kind: string) =>
    (
      ({
        Authorize: "Approve spending",
        Deposit: owner ? "Add matching funds" : "Send gift",
        Finalize: "Calculate payouts",
        "Pay beneficiary": "Pay recipient",
        "Return reserve": "Refund sponsor",
        Revoke: "Remove spending permission",
        Deploy: "Create campaign",
      }) as Record<string, string>
    )[kind] ?? kind;
  const btn = (kind: string) => (
    <button
      type="button"
      className="wide"
      disabled={!!busy || !!pending}
      onClick={() => {
        try {
          if (kind === "Deposit") parse(amount);
          setError("");
          review(kind);
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      {actionLabel(kind)}
    </button>
  );
  const balanceOnly =
    !!r &&
    !(owner
      ? s?.phase === "Funding"
      : s?.eligible && (s.phase === "Funding" || s.phase === "Open"));
  const deposit = owner
    ? s?.phase === "Funding"
    : s?.eligible && s.phase === "Open";
  return (
    <div className={hash ? "slim" : "dashboard"}>
      <div className="intro vista">
        <Landscape />
        <div className="eyebrow">BNB Smart Chain · Test network 97</div>
        <h1>
          {hash
            ? s?.phase
              ? (phaseLabel[s.phase] ?? s.phase)
              : "Campaign workspace"
            : "Campaign dashboard"}
        </h1>
        <p>
          {hash
            ? s
              ? "Check your role below. Only sign actions you understand. All amounts use test tokens."
              : verified
                ? "Check both addresses before connecting your wallet to see your role and receipts."
                : "We check the campaign link before asking you to connect a wallet."
            : "One sponsor, one recipient and 1–50 invited donors. Explore a completed campaign without a wallet."}
        </p>
        <div className="actions dashLinks">
          {!hash && <a href={completedCampaign}>View campaign →</a>}
          <a href="#round">Try the sample →</a>
        </div>
      </div>
      {!hash && (
        <div
          className="dashboardChoices"
          role="group"
          aria-label="Campaign task"
        >
          <button
            className={start ? "ghost" : ""}
            aria-pressed={!start}
            onClick={() => chooseTask(false)}
          >
            Open a campaign
          </button>
          <button
            className={!start ? "ghost" : ""}
            aria-pressed={start}
            onClick={() => chooseTask(true)}
          >
            Start a campaign
          </button>
        </div>
      )}
      {hash && (
        <a className="backCampaigns" href="#testnet">
          All campaigns
        </a>
      )}
      {hash && !s && <PublicCampaign hash={hash} onVerified={setVerified} />}
      <Guide testnet />
      <div
        className={hash ? undefined : start ? "dashGrid creating" : "dashGrid"}
      >
        {!hash && !start && (
          <section className="card openCampaign" id="open-campaign">
            <h2>Open a campaign</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const field = e.currentTarget.elements.namedItem(
                  "deployment",
                ) as HTMLInputElement;
                const value = field.value.trim();
                const id = value.replace(
                  /^(?:https?:\/\/[^#\s]+)?#testnet\//,
                  "",
                );
                if (!isHash(id)) {
                  field.setCustomValidity(
                    "Paste the complete Matchlock campaign link. A wallet address cannot open a campaign.",
                  );
                  field.reportValidity();
                  return;
                }
                location.hash = "testnet/" + id;
              }}
            >
              <label>
                Paste campaign link
                <input
                  name="deployment"
                  required
                  placeholder="https://…/#testnet/0x…"
                  value={linkInput}
                  onChange={(e) => {
                    setLinkInput(e.target.value);
                    e.target.setCustomValidity("");
                  }}
                />
              </label>
              <small>
                You can also paste the 0x ID from the transaction that created
                the campaign.
              </small>
              <button className="ghost">Open campaign →</button>
            </form>
          </section>
        )}
        {canConnect && (
          <section className="card walletPanel" id="wallet-panel">
            <div className="row">
              <h2 className="minorTitle">Wallet</h2>
              <button
                className="small"
                disabled={!!busy}
                onClick={() => run(connect)}
              >
                {s ? "Refresh state" : "Connect wallet"}
              </button>
            </div>
            {!s && (
              <div>
                <p>
                  {hash
                    ? "Connect the wallet invited to this campaign. Viewing public details requires no wallet."
                    : start
                      ? "Connect the sponsor wallet when you’re ready to review the campaign."
                      : "You can preview a link above without connecting. Connect to find campaigns saved on this device."}
                </p>
                <small>
                  Use a separate test wallet. Only transactions require tBNB for
                  fees. Never send real money.
                </small>
              </div>
            )}
            {s && (
              <details className="shelf">
                <summary>Network and service checks</summary>
                <p>
                  Check whether your wallet, test tokens and the Zama privacy
                  service are ready. This check needs no signature and moves no
                  funds.
                </p>
                <button
                  type="button"
                  className="ghost"
                  disabled={!!busy || !!pending}
                  onClick={() => run(() => checkServices(s))}
                >
                  Check connection
                </button>
              </details>
            )}
            {health && <p role="status">{health}</p>}
            <div className="tokenPanel">
              <div className="row">
                <button
                  className="ghost"
                  aria-expanded={setup}
                  onClick={() => setSetup(!setup)}
                >
                  {balanceOnly
                    ? setup
                      ? "Hide balance tools"
                      : "Check token balance"
                    : setup
                      ? "Hide token setup"
                      : "Get test tokens"}
                </button>
                <LinkOut href={faucet}>tBNB faucet</LinkOut>
              </div>
              {setup && (
                <p>
                  If the faucet requires a mainnet balance, check the
                  alternatives before buying anything. The sample is free.{" "}
                  <LinkOut href="https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/">
                    See official support options
                  </LinkOut>
                </p>
              )}
              {setup &&
                (s ? (
                  <TestTokens
                    key={s.account}
                    wallet={s}
                    balanceOnly={balanceOnly}
                    run={run}
                    track={track}
                    disabled={!!pending || !!busy}
                  />
                ) : (
                  <p>
                    Connect your test wallet first. If you plan to give or match
                    donations, we’ll guide you through creating private test
                    tokens here.
                  </p>
                ))}
            </div>
            {pending && (
              <p>
                {txlink(pending.split(":")[1])}{" "}
                {s && (
                  <button
                    className="link"
                    disabled={!!busy}
                    onClick={() => run(check)}
                  >
                    Check pending transaction
                  </button>
                )}
              </p>
            )}
            {pending && missing === pending && (
              <details className="shelf">
                <summary>Was this transaction dropped or replaced?</summary>
                <p>
                  Check the wallet activity and explorer first. A missing
                  receipt can still arrive. Clearing this reminder cannot cancel
                  a transfer. Never repeat a deposit until you know its result.
                </p>
                <button
                  disabled={!!busy}
                  className="ghost"
                  onClick={() => {
                    clearPending(pending);
                    setMissing("");
                    setError("");
                    active.current = false;
                    setSession(undefined);
                    setStatus(
                      "Reminder cleared. Reconnect and check the latest receipt before signing again.",
                    );
                  }}
                >
                  I checked the wallet · clear reminder
                </button>
              </details>
            )}
            <div role="status" className={busy ? "working" : undefined}>
              {busy || status}
              {busy && <progress aria-label="Processing wallet action" />}
            </div>
            {syncWarning && <p role="status">{syncWarning}</p>}
            {error && (
              <p ref={errorBox} tabIndex={-1} role="alert">
                {error}
              </p>
            )}
            {tx && !pending && txlink(tx)}
            {s && hash && isHash(hash) && (
              <p>Campaign creation · {txlink(hash)}</p>
            )}
            {latest && isHash(latest) && !hash && (
              <p>
                <a href={"#testnet/" + latest}>
                  Open the last campaign you created →
                </a>
              </p>
            )}
            {s && (
              <>
                <small>Connected · {s.account}</small>
                <ul className="readiness">
                  <li>BSC testnet connected</li>
                  <li>
                    {s.gas > 0n ? "Test gas available" : "Get tBNB for gas"}
                  </li>
                  <li>
                    {health.startsWith("Last check passed")
                      ? "Service check passed"
                      : "Check services before signing"}
                  </li>
                </ul>
                <div className="line">
                  Test gas balance <b>{formatEther(s.gas)} tBNB</b>
                </div>
                {s.gas === 0n && (
                  <Note>
                    No test gas. This wallet can read the round but cannot pay
                    for transactions.
                  </Note>
                )}
                <LinkOut href={etherscan + "address/" + token}>
                  Inspect cUSDCMock
                </LinkOut>
                <RoundShelf
                  key={s.account}
                  account={s.account}
                  hash={hash}
                  role={role}
                  end={s.end}
                />
                {hash && r && (
                  <>
                    <h2>{phaseLabel[s.phase!] ?? s.phase}</h2>
                    {(s.phase === "Funding" || s.phase === "Open") && (
                      <Countdown
                        target={s.phase === "Funding" ? s.start! : s.end!}
                        opening={s.phase === "Funding"}
                        clock={s.clock!}
                      />
                    )}
                    <Note>
                      {nextStepForCampaign(
                        s.phase!,
                        role,
                        s.n ?? 0n,
                        !!s.authorized,
                      )}
                    </Note>
                    <p>Role · {role}</p>
                    <p>
                      {owner
                        ? "You provide the matching funds and get back any amount left over."
                        : recipient
                          ? "You receive donations and the sponsor’s match. You do not need to deposit anything."
                          : s.eligible
                            ? "You can give while donations are open and review your own gifts."
                            : "This wallet is not on the campaign list. You can check public records. If you expected another role, switch to the wallet the sponsor listed."}
                    </p>
                    {s.phase === "Finalized" && (
                      <section className="phaseBox">
                        <h3>Settlement summary</h3>
                        <p>
                          The recipient gets donations plus the sponsor’s match.
                          The sponsor gets back any remaining matching funds.
                        </p>
                        <p>
                          {owner
                            ? "Check your remaining refund before claiming."
                            : recipient
                              ? "Check your remaining payout before claiming."
                              : s.eligible
                                ? "You can check your own receipts. Only the recipients can check the amounts still due."
                                : "The amounts due are private to their recipients."}{" "}
                          “Calculated” means the amounts are fixed. Payment is a
                          separate step.
                        </p>
                      </section>
                    )}
                    <details className="shelf">
                      <summary>Who can see what?</summary>
                      <p>
                        Addresses, deadlines, participation and wrapping amounts
                        are public. Each contributor can read their own receipt.
                        The sponsor can see their deposit and refund. The
                        recipient can read their payout. Totals can reveal an
                        individual gift in a small round.
                      </p>
                      <LinkOut href={etherscan + "address/" + String(r.target)}>
                        See this campaign’s transactions
                      </LinkOut>
                    </details>
                    <small>
                      Campaign address · <Address value={String(r.target)} />
                      <br />
                      Sponsor · <Address value={s.owner!} />
                      <br />
                      Recipient · <Address value={s.to!} />
                      <br />
                      Opens {new Date(s.start! * 1000).toLocaleString()}
                      <br />
                      Closes {new Date(s.end! * 1000).toLocaleString()}
                    </small>
                    <button
                      className="link"
                      onClick={() =>
                        run(async () => {
                          try {
                            await navigator.clipboard.writeText(location.href);
                          } catch {
                            setStatus(
                              "Copy the full round URL from your browser address bar.",
                            );
                            return;
                          }
                          setStatus(
                            "Link copied. Recipients should verify the terms.",
                          );
                        })
                      }
                    >
                      Copy round link
                    </button>
                    {deposit && (
                      <Note>
                        The sponsor adds up to one token per token donated. The
                        match can be zero. Use the buttons here. Tokens sent
                        directly to the campaign address may be lost.
                      </Note>
                    )}
                    {deposit && (
                      <>
                        <p>
                          {!owner && (
                            <strong>
                              {s.sponsorAttempts === 0n
                                ? "No sponsor deposit was recorded. This gift will receive no match."
                                : "A sponsor deposit was attempted. Its value is private and could be zero."}{" "}
                              Your whole gift goes to the recipient even if the
                              match is zero. You cannot take it back.{" "}
                            </strong>
                          )}
                          Approval lets this campaign accept your next signed
                          deposit. It does not send your tokens. Spending
                          permission lasts up to ten minutes. If it expires,
                          refresh and renew before the window closes.
                        </p>
                        {s.authorized ? (
                          <Note>
                            Permission was active at the last refresh. We check
                            again before sending.
                          </Note>
                        ) : (
                          btn("Authorize")
                        )}
                        <label>
                          Amount · cUSDCMock
                          <input
                            disabled={!!busy || !!pending}
                            autoComplete="off"
                            value={amount}
                            inputMode="decimal"
                            onChange={(e) => setAmount(e.target.value)}
                          />
                        </label>
                        {s.authorized ? (
                          btn("Deposit")
                        ) : (
                          <small>
                            Approve spending first. The button to send tokens
                            will appear here after approval.
                          </small>
                        )}
                      </>
                    )}
                    {(owner || s.eligible) && s.authorized && (
                      <button
                        disabled={!!pending || !!busy}
                        className="link"
                        onClick={() => review("Revoke")}
                      >
                        Remove spending permission
                      </button>
                    )}
                    {s.phase === "Ready to close" &&
                      (owner || recipient ? (
                        btn("Finalize")
                      ) : (
                        <details className="shelf">
                          <summary>Help calculate payments (optional)</summary>
                          <p>
                            You pay a network fee. The campaign rules determine
                            both amounts.
                          </p>
                          {btn("Finalize")}
                        </details>
                      ))}
                    {s.n! > 0n && (
                      <>
                        <label>
                          My receipt number · 0 to {String(s.n! - 1n)}
                          <input
                            value={index}
                            disabled={!!busy}
                            inputMode="numeric"
                            onChange={(e) => {
                              reveal("");
                              setIndex(e.target.value);
                            }}
                          />
                        </label>
                        {s.n! > 1n && (
                          <div className="receiptNav">
                            <button
                              disabled={
                                !!busy || selected === null || selected === 0n
                              }
                              onClick={() => chooseReceipt(selected! - 1n)}
                            >
                              Previous
                            </button>
                            <button
                              disabled={
                                !!busy ||
                                selected === null ||
                                selected + 1n >= s.n!
                              }
                              onClick={() => chooseReceipt(selected! + 1n)}
                            >
                              Next
                            </button>
                            <button
                              disabled={!!busy || selected === s.n! - 1n}
                              onClick={() => chooseReceipt(s.n! - 1n)}
                            >
                              Latest
                            </button>
                          </div>
                        )}
                        {selected === null && (
                          <small>
                            Enter a whole receipt number from 0 to{" "}
                            {String(s.n! - 1n)}.
                          </small>
                        )}
                        <button
                          disabled={!!busy || selected === null}
                          onClick={() => run(() => unlock("receipt"))}
                        >
                          {owner ? "View my deposit" : "View my contribution"}
                        </button>
                      </>
                    )}
                    {owner && s.n! > 0n && (
                      <button
                        className="ghost wide"
                        disabled={!!busy}
                        onClick={() => run(() => unlock("reserve"))}
                      >
                        Check matching funds
                      </button>
                    )}
                    {s.phase === "Finalized" && (owner || recipient) && (
                      <button
                        className="ghost wide"
                        disabled={!!busy}
                        onClick={() =>
                          run(() => unlock(owner ? "unused" : "due"))
                        }
                      >
                        {owner
                          ? "Check remaining refund"
                          : "Check remaining payout"}
                      </button>
                    )}
                    {s.phase === "Finalized" && (owner || recipient) && (
                      <p>
                        Want to check a past payment? Your private receipt shows
                        the original amount, what was paid and what remains.
                        Your wallet may ask for a viewing signature. No tokens
                        are sent.
                      </p>
                    )}
                    {s.phase === "Finalized" && (owner || recipient) && (
                      <button
                        className="wide"
                        disabled={!!busy}
                        onClick={() => run(historyReceipt)}
                      >
                        View private settlement receipt
                      </button>
                    )}
                    {result && (
                      <div className="liveResult" role="status">
                        {result}{" "}
                        <button
                          className="link"
                          onClick={() => {
                            setNothingDue(false);
                            reveal("");
                          }}
                        >
                          Hide
                        </button>
                      </div>
                    )}
                    {s.phase === "Finalized" && (
                      <details
                        open={owner || recipient}
                        className="claimPanel"
                        key={tx}
                      >
                        <summary>
                          {owner
                            ? "Return my unused matching funds"
                            : recipient
                              ? "Send my payout"
                              : "Help send payments (optional)"}
                        </summary>
                        <p>
                          Anyone can start these payments. The money always goes
                          to the wallets chosen at the start. Check what is
                          still owed before repeating a payment.
                        </p>
                        {result && nothingDue ? (
                          <p role="status">
                            {owner
                              ? "No refund remains."
                              : "No payout remains."}{" "}
                            No further payment is needed for your wallet.
                          </p>
                        ) : (
                          <>
                            {recipient && btn("Pay beneficiary")}
                            {owner && btn("Return reserve")}
                          </>
                        )}
                        {owner || recipient ? (
                          <details>
                            <summary>
                              {owner
                                ? "Send the recipient’s payment"
                                : "Return unused funds to the sponsor"}
                            </summary>
                            {owner
                              ? btn("Pay beneficiary")
                              : btn("Return reserve")}
                          </details>
                        ) : (
                          <>
                            {btn("Pay beneficiary")}
                            {btn("Return reserve")}
                          </>
                        )}
                      </details>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        )}
        {!hash && start && (
          <>
            <section className="card campaignDraft">
              <h2>Start a campaign</h2>
              {draft.notice && (
                <div className="draftNotice">
                  <span role="status">{draft.notice}</span>
                  <button
                    type="button"
                    className="link"
                    disabled={!!busy || !!pending}
                    onClick={() => {
                      draft.clear();
                      setDraftError("");
                    }}
                  >
                    Clear draft
                  </button>
                </div>
              )}
              <div className="campaignScope" tabIndex={-1}>
                <h3>Before you start</h3>
                <p>
                  As sponsor, you match gifts one for one up to your funded
                  budget. Choose one recipient and 1–50 donors. Only invited
                  wallets can give. Use a separate wallet for each role.
                </p>
                <p>
                  Addresses and deadlines become public and cannot be edited.
                  Use cUSDCMock (private test tokens) and tBNB for fees. No real
                  money. Only funds credited to this vault count toward the
                  match; off-platform pledges are not verified or matched.
                </p>
              </div>
              <form
                onChange={() => setDraftError("")}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!s || busy || pending) return;
                  setDraftError("");
                  try {
                    terms(s.account, token, to, list);
                    setError("");
                    repeatAddress("");
                    accept(false);
                    review("Deploy");
                  } catch (e) {
                    setDraftError((e as Error).message);
                  }
                }}
              >
                <label>
                  Recipient address
                  <small>
                    The wallet that receives all gifts and matching funds.
                  </small>
                  <input
                    disabled={!!busy || !!pending}
                    maxLength={100}
                    value={to}
                    required
                    onChange={(e) => draft.change("to", e.target.value)}
                  />
                </label>
                <label>
                  Approved donors · one address per line
                  <textarea
                    required
                    disabled={!!busy || !!pending}
                    maxLength={5000}
                    value={list}
                    onChange={(e) => draft.change("list", e.target.value)}
                  />
                  <small role="status">
                    {(() => {
                      const count = list.split(/\s+/).filter(Boolean).length;
                      const risk = inferenceRisk(count);
                      return `${risk.label}: ${risk.message}`;
                    })()}
                  </small>
                </label>
                <label>
                  Funding window · minutes
                  <small>
                    Time for the sponsor to add funds before donations open.
                    Choose 2 to 1,440 minutes.
                  </small>
                  <input
                    type="number"
                    min={2}
                    max={1440}
                    required
                    disabled={!!busy || !!pending}
                    value={delay}
                    onChange={(e) => draft.change("delay", e.target.value)}
                  />
                </label>
                <label>
                  Donation window · minutes
                  <small>
                    Time donors have to give after funding ends. Choose 1 to
                    43,200 minutes (30 days).
                  </small>
                  <input
                    type="number"
                    min={1}
                    max={43200}
                    required
                    disabled={!!busy || !!pending}
                    value={duration}
                    onChange={(e) => draft.change("duration", e.target.value)}
                  />
                </label>
                <Schedule delay={delay} duration={duration} />
                {s && draftError && <p role="alert">{draftError}</p>}
                {!s && (
                  <button
                    type="button"
                    className="link"
                    onClick={() =>
                      document
                        .querySelector<HTMLButtonElement>(
                          "#wallet-panel button",
                        )
                        ?.focus()
                    }
                  >
                    Connect the sponsor wallet to continue
                  </button>
                )}
                <button className="wide" disabled={!s || !!pending || !!busy}>
                  Review campaign
                </button>
              </form>
            </section>
          </>
        )}
      </div>
      {confirm && (
        <Dialog
          title={actionLabel(confirm) + " · testnet"}
          close={() => review("")}
        >
          <p>
            {confirm === "Deploy"
              ? "The sponsor, recipient and donor wallet addresses will be public. Opens in " +
                delay +
                " minutes for " +
                duration +
                " minutes. Recipient " +
                to +
                ". Approved donors · " +
                list
                  .trim()
                  .split(/[\s,]+/)
                  .join(", ")
              : confirm === "Deposit"
                ? (owner
                    ? "Add matching funds of up to "
                    : "Your gift is final. The recipient keeps it even if the sponsor adds nothing. Send up to ") +
                  amount +
                  " cUSDCMock to " +
                  String(r?.target) +
                  " for " +
                  s?.to
                : confirm === "Authorize"
                  ? "Let this campaign move private tokens when you sign a deposit. Approval lasts up to ten minutes and ends when your window closes. This approval sends no tokens. Campaign address " +
                    String(r?.target)
                  : confirm === "Pay beneficiary"
                    ? "Send remaining payout to " + s?.to
                    : confirm === "Return reserve"
                      ? "Refund the outstanding balance to " + s?.owner
                      : confirm === "Revoke"
                        ? "Cancel this campaign’s permission to take future deposits from your wallet. Existing gifts and matching funds stay in the campaign. Campaign address " +
                          String(r?.target)
                        : "Calculate the recipient’s payout and any refund for the sponsor. This fixes both amounts. A separate payment is required to send the tokens. Campaign address " +
                          String(r?.target)}
          </p>
          {(confirm === "Pay beneficiary" || confirm === "Return reserve") && (
            <p>
              This request costs a network fee even if the balance is zero. Only
              the receiving wallet can check the private amount. Confirm what is
              still owed before proceeding.
            </p>
          )}
          {confirm === "Deploy" && (
            <>
              <label htmlFor="confirm-recipient">
                Confirm recipient address
              </label>
              <p id="recipient-note">
                The payout address cannot be changed. Enter the full address
                again from the recipient’s trusted message. Matching addresses
                do not verify who owns the wallet.
              </p>
              <input
                id="confirm-recipient"
                autoComplete="off"
                spellCheck={false}
                value={repeat}
                onChange={(e) => repeatAddress(e.target.value)}
                aria-describedby="recipient-note recipient-status"
                aria-invalid={!!repeat && !confirmsRecipient(to, repeat)}
              />
              <label className="sponsorCheck">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => accept(e.target.checked)}
                />
                I confirm {s?.account} is the sponsor.
              </label>
              <p id="recipient-status" aria-live="polite">
                {repeat
                  ? confirmsRecipient(to, repeat)
                    ? "Addresses match."
                    : "Addresses do not match. Check the full address."
                  : ""}
              </p>
            </>
          )}
          <button
            className="wide"
            disabled={
              !!busy ||
              (confirm === "Deploy" &&
                (!accepted || !confirmsRecipient(to, repeat)))
            }
            onClick={() => run(() => act(confirm))}
          >
            Continue to wallet
          </button>
        </Dialog>
      )}
    </div>
  );
}
