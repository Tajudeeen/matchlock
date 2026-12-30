import { getAddress } from "ethers";
export const isHash = (s: string) => /^0x[a-fA-F0-9]{64}$/.test(s);
export const pendingKey = (account: string) =>
  "ml-pending:97:" + getAddress(account);
export const recentKey = (account: string) =>
  "ml-rounds:97:" + getAddress(account);
export type SavedRound = {
  hash: string;
  name: string;
  role: string;
  end: number;
};
export function readRounds(raw: string | null): SavedRound[] {
  try {
    const items = JSON.parse(raw || "[]");
    return Array.isArray(items)
      ? items
          .filter(
            (v) =>
              v &&
              typeof v.hash === "string" &&
              isHash(v.hash) &&
              typeof v.name === "string" &&
              typeof v.role === "string" &&
              Number.isSafeInteger(v.end),
          )
          .slice(0, 20)
      : [];
  } catch {
    return [];
  }
}
export function remember(items: SavedRound[], round: SavedRound) {
  return [
    round,
    ...items.filter((v) => v.hash.toLowerCase() !== round.hash.toLowerCase()),
  ].slice(0, 20);
}
export function terms(
  account: string,
  token: string,
  to: string,
  list: string,
) {
  const donors = list
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean);
  if (![to.trim(), ...donors].every((v) => /^0x[0-9a-f]{40}$/i.test(v)))
    throw Error("Enter complete 0x wallet addresses. Use one donor per line.");
  const [recipient, ...approved] = [to.trim(), ...donors].map((v) =>
    getAddress(v),
  );
  const all = [
    getAddress(account),
    token.toLowerCase(),
    "0x" + "0".repeat(40),
    recipient,
    ...approved,
  ].map((v) => v.toLowerCase());
  if (
    !approved.length ||
    approved.length > 50 ||
    new Set(all).size !== all.length
  )
    throw Error(
      "Use separate sponsor, recipient and donor accounts. Check for duplicates, zero or token addresses.",
    );
  return { recipient, donors: approved };
}
export async function verifyAccount(
  wallet: { request: (args: { method: string }) => Promise<any> },
  account: string,
) {
  const [chain, accounts] = await Promise.all(
    ["eth_chainId", "eth_accounts"].map((method) => wallet.request({ method })),
  );
  if (
    Number(chain) !== 97 ||
    accounts?.[0]?.toLowerCase() !== account.toLowerCase()
  )
    throw Error(
      "Wallet or network changed. Reconnect on BSC testnet before continuing.",
    );
}
// Check the current provider and storage again after slow RPC or SDK work.
export async function verifyWrite(
  wallet: Parameters<typeof verifyAccount>[0],
  account: string,
  storage: Pick<Storage, "getItem">,
) {
  await verifyAccount(wallet, account);
  if (storage.getItem(pendingKey(account)) || storage.getItem("ml-pending"))
    throw Error("Another transaction is pending. Refresh state first.");
}
export function deadline(target: number, now: number) {
  const seconds = Math.ceil(target - now);
  if (seconds <= 0) return "Window ended. Refresh state before continuing.";
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}

export function campaignPhase(
  time: number,
  start: number,
  end: number,
  frozen: boolean,
) {
  return frozen
    ? "Finalized"
    : time < start
      ? "Funding"
      : time < end
        ? "Open"
        : "Ready to close";
}
export function receiptIndex(raw: string, count: bigint) {
  if (!/^(0|[1-9]\d{0,77})$/.test(raw)) return null;
  const n = BigInt(raw);
  return n < count ? n : null;
}

// Use only public role and phase data for the next step. Never infer a payment
// or a positive contribution from the number of transactions.
export function nextStepForCampaign(
  phase: string,
  role: string,
  attempts: bigint,
  authorized: boolean,
) {
  const funding = phase === "Funding";
  const sponsor = role === "Sponsor";
  const donor = role === "Eligible donor";
  if (phase === "Finalized") {
    if (sponsor || role === "Recipient")
      return (
        "Check your private " +
        (sponsor ? "refund" : "payout") +
        " first. If nothing remains, you’re done. A repeat request still costs a network fee."
      );
    if (donor)
      return attempts
        ? "Check your gift receipts below. You don’t need to send another payment."
        : "Donations have closed. This wallet has no gift receipts for this campaign.";
    return "Payments have been calculated. You can inspect the public transactions without signing anything.";
  }
  if (phase === "Ready to close")
    return sponsor || role === "Recipient"
      ? "Calculate payouts once. Sending the payout and refund takes separate transactions."
      : "Donations have closed. Anyone can calculate payouts, but you don’t need to sign anything.";
  if ((funding && sponsor) || (phase === "Open" && donor)) {
    if (attempts)
      return sponsor
        ? "Check matching funds before adding more. A deposit attempt can credit zero."
        : "Check your latest receipt before giving again. Each gift is separate and final.";
    return (
      (authorized
        ? "Spending is approved. "
        : "Approve spending first. Approval moves no tokens. Then ") +
      (sponsor
        ? "Add matching funds and check your deposit."
        : "Send your gift and check your receipt.")
    );
  }
  if (sponsor)
    return attempts
      ? "Funding has ended. You can check what arrived while donations are open."
      : "The funding window closed without a deposit. Gifts will receive no match.";
  if (funding && donor)
    return "Wait for donations to open. You can prepare private test tokens now.";
  return funding
    ? "The sponsor can fund the campaign now. No action is needed from you."
    : "Donations are open. You don’t need to sign anything.";
}
