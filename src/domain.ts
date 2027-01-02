export type Entry = { name: string; value: string };
export type Round = {
  name: string;
  goal: string;
  sponsor: string;
  beneficiary: string;
  reserve: string;
  gifts: Entry[];
  closed: boolean;
  paid: boolean;
  returned: boolean;
  deadline: number;
};
export const parse = (v: string) => {
  if (!/^\d{1,12}(\.\d{1,6})?$/.test(v))
    throw Error("Use a positive number with up to six decimal places.");
  const [a, b = ""] = v.split(".");
  const units = BigInt(a) * 1000000n + BigInt(b.padEnd(6, "0"));
  if (units <= 0n) throw Error("Enter an amount above zero.");
  return units;
};
export function fmt(n: bigint) {
  const frac = (n % 1000000n).toString().padStart(6, "0").replace(/0+$/, "");
  return (n / 1000000n).toLocaleString("en-US") + (frac ? "." + frac : "");
}
export function amounts(r: Round) {
  const gifts = r.gifts.reduce((a, g) => a + parse(g.value), 0n);
  const reserve = parse(r.reserve),
    match = reserve < gifts ? reserve : gifts;
  return {
    reserve,
    gifts,
    match,
    payout: gifts + match,
    refund: reserve - match,
  };
}
export function sample(): Round {
  return {
    name: "Open Library Fund",
    goal: "Help stock local reading rooms with books, solar lamps and learning materials.",
    sponsor: "Grove Foundation",
    beneficiary: "Open Library Fund",
    reserve: "500",
    gifts: [
      { name: "Donor A", value: "80" },
      { name: "Donor B", value: "120" },
    ],
    closed: false,
    paid: false,
    returned: false,
    deadline: Date.now() + 7 * 86400000,
  };
}
export function sampleStatus(r: Round, now = Date.now()) {
  const totals = amounts(r);
  const closed = r.closed || now >= r.deadline;
  const payoutDone = r.paid || totals.payout === 0n;
  const refundDone = r.returned || totals.refund === 0n;
  return { closed, settled: closed && payoutDone && refundDone, totals };
}
export type Action =
  { kind: "gift"; value: string } | { kind: "close" | "paid" | "returned" };
export function update(r: Round, a: Action): Round {
  if (a.kind === "gift") {
    if (r.closed || Date.now() >= r.deadline) throw Error("Round has ended.");
    parse(a.value);
    return { ...r, gifts: [...r.gifts, { name: "You", value: a.value }] };
  }
  if (a.kind === "close") return { ...r, closed: true };
  if (!r.closed) throw Error("Close the round first.");
  const { payout, refund } = amounts(r);
  if ((a.kind === "paid" ? payout : refund) === 0n)
    throw Error("No payment is due.");
  if (r[a.kind]) throw Error("Already settled.");
  return { ...r, [a.kind]: true };
}

// Validate persisted examples before any component formats dates or amounts.
export function isSavedRound(value: unknown): value is Round {
  if (!value || typeof value !== "object") return false;
  const r = value as Round;
  const text = (s: unknown) => typeof s === "string" && !!s.trim();
  if (
    ![r.name, r.goal, r.sponsor, r.beneficiary].every(text) ||
    ![r.closed, r.returned, r.paid].every(
      (flag) => typeof flag === "boolean",
    ) ||
    (!r.closed && (r.returned || r.paid)) ||
    !Number.isSafeInteger(r.deadline) ||
    !Number.isFinite(new Date(r.deadline).getTime()) ||
    typeof r.reserve !== "string" ||
    !Array.isArray(r.gifts) ||
    !r.gifts.every((g) => g && text(g.name) && typeof g.value === "string")
  )
    return false;
  try {
    amounts(r);
    return true;
  } catch {
    return false;
  }
}

export type InferenceRisk = { level: "high" | "medium" | "lower"; label: string; message: string };
// Amounts are encrypted, but addresses, timing and participation are public.
// Small cohorts let observers infer individual gifts from totals and refunds.
export function inferenceRisk(donorCount: number): InferenceRisk {
  if (!Number.isInteger(donorCount) || donorCount < 2)
    return { level: "high", label: "High inference risk", message: "With fewer than two donors, totals and the sponsor refund can reveal the individual gift. Treat amounts as effectively public." };
  if (donorCount < 5)
    return { level: "medium", label: "Medium inference risk", message: "Small campaigns can reveal individual amounts by inference from public timing, participation and settlement totals. Invite at least five donors where possible." };
  return { level: "lower", label: "Lower inference risk", message: "Amounts stay encrypted and a larger cohort makes inference harder, but addresses, timing and participation remain public. This is amount confidentiality, not anonymity." };
}
