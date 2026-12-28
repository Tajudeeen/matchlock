import {
  ZeroHash,
  getAddress,
  zeroPadValue,
  id,
  type Contract,
  type Provider,
} from "ethers";

// Find a transition using historical reads, without scanning an unbounded log range.
export async function firstBlock(
  lo: number,
  hi: number,
  has: (at: number) => Promise<boolean>,
) {
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (await has(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
export function reconcile(original: bigint, remaining: bigint) {
  if (remaining < 0n || original < remaining)
    throw Error("Inconsistent historical balances. Refresh and retry.");
  return {
    paid: original - remaining,
    status:
      original === 0n
        ? "Nothing owed"
        : remaining === 0n
          ? "Settled"
          : remaining === original
            ? "Outstanding"
            : "Partially settled",
  };
}

export async function readHistory(
  provider: Provider,
  round: Contract,
  account: string,
  start: number,
) {
  const vault = await round.getAddress();
  const [sponsor, beneficiary] = await Promise.all([
    round.sponsor(),
    round.beneficiary(),
  ]);
  const kind =
    getAddress(account) === sponsor
      ? "unused"
      : getAddress(account) === beneficiary
        ? "due"
        : null;
  if (!kind)
    throw Error("Only the sponsor or beneficiary can view their settlement.");
  const tip = await provider.getBlock("latest");
  if (
    !tip ||
    start > tip.number ||
    !(await round.finalized({ blockTag: tip.number }))
  )
    throw Error("This round has not finalized.");
  const frozen = await firstBlock(start, tip.number, (at) =>
    round.finalized({ blockTag: at }),
  );
  const read = (blockTag: number): Promise<`0x${string}`> =>
    round[kind]({ blockTag });
  const events = (at: number, topics: string[]) =>
    provider.getLogs({ address: vault, fromBlock: at, toBlock: at, topics });
  const claim = [id("ClaimAttempt(address)"), zeroPadValue(account, 32)];
  const [freezeLogs, early, original, remaining] = await Promise.all([
    events(frozen, [id("Frozen()")]),
    events(frozen, claim),
    read(frozen),
    read(tip.number),
  ]);
  if (
    freezeLogs.length !== 1 ||
    original === ZeroHash ||
    remaining === ZeroHash
  )
    throw Error("Cannot verify the finalization block.");
  if (early.length)
    throw Error(
      "A claim occurred in the finalization block. Original amount unavailable.",
    );
  const snapshot = {
    original,
    remaining,
    block: tip.number,
    frozen: freezeLogs[0].transactionHash,
    kind,
  };
  if (original === remaining)
    return { ...snapshot, first: null, attempt: null };
  // Each claim replaces the encrypted remainder. A claim event alone proves no amount.
  const [initial, latest] = await Promise.all([
    firstBlock(
      frozen + 1,
      tip.number,
      async (at) => (await read(at)) !== original,
    ),
    firstBlock(
      frozen + 1,
      tip.number,
      async (at) => (await read(at)) === remaining,
    ),
  ]);
  const [logs, block] = await Promise.all([
    events(latest, claim),
    provider.getBlock(latest),
  ]);
  const last = logs.at(-1);
  if (!last || !block || block.hash !== last.blockHash)
    throw Error("No matching claim found. Refresh and retry.");
  const first =
    initial === latest ? logs[0] : (await events(initial, claim))[0];
  if (!first) throw Error("Cannot verify first claim.");
  return {
    ...snapshot,
    first: first.transactionHash,
    attempt: { hash: last.transactionHash, when: block.timestamp },
  };
}
