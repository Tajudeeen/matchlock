import { useEffect, useState } from "react";
import {
  BrowserProvider,
  Contract,
  getAddress,
  getCreateAddress,
  type Signer,
} from "ethers";
import { campaignPhase, isHash } from "./roundSafety";
import { wrapper } from "./tokenSetup";
import vault from "./vault.json";
import { LinkOut } from "./common";

export const phaseLabel: Record<string, string> = {
  Funding: "Sponsor funding",
  Open: "Donations open",
  "Ready to close": "Donations closed",
  Finalized: "Payments calculated",
};
class InvalidCampaign extends Error {}
// Connected actions repeat these checks through the participant's wallet.
// Public preview data never authorises a signature or determines an amount.
export async function checkedCampaign(
  provider: BrowserProvider,
  hash: string,
  signer?: Signer,
) {
  if (!isHash(hash))
    throw new InvalidCampaign(
      "Invalid campaign link. Ask the sponsor for the full link.",
    );
  const [network, deploy, receipt] = await Promise.all([
    provider.getNetwork(),
    provider.getTransaction(hash),
    provider.getTransactionReceipt(hash),
  ]);
  if (
    network.chainId !== 97n ||
    !deploy ||
    deploy.to !== null ||
    !receipt?.contractAddress ||
    receipt.status !== 1 ||
    deploy.hash.toLowerCase() !== hash.toLowerCase() ||
    receipt.hash.toLowerCase() !== hash.toLowerCase() ||
    receipt.contractAddress !== getCreateAddress(deploy) ||
    !deploy.data.startsWith(vault.bytecode)
  ) {
    throw new InvalidCampaign(
      "This link could not be verified as a Matchlock campaign. Check the link with the sponsor before signing.",
    );
  }
  const round = new Contract(
    receipt.contractAddress,
    vault.abi,
    signer ?? provider,
  );
  if (getAddress(await round.asset()) !== wrapper)
    throw new InvalidCampaign(
      "This campaign uses a different token. Do not send funds.",
    );
  return { round, receipt };
}

const primaryRpc = "https://bsc-testnet-rpc.publicnode.com";
const fallbackRpc = "https://data-seed-prebsc-1-s1.bnbchain.org:8545/";

async function loadPublic(hash: string, signal: AbortSignal) {
  // Reserve part of the 25s preview deadline for a second independent read.
  const primary = new AbortController();
  const timer = setTimeout(() => primary.abort(), 9000);
  const cancel = () => primary.abort();
  signal.addEventListener("abort", cancel);
  try {
    return await readPublic(primaryRpc, hash, primary.signal);
  } catch (error) {
    if (signal.aborted || error instanceof InvalidCampaign) throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
    primary.abort();
  }
  // Never combine deployment or block data from different providers.
  return readPublic(fallbackRpc, hash, signal);
}

async function readPublic(url: string, hash: string, signal: AbortSignal) {
  let id = 0;
  const provider = new BrowserProvider({
    async request({ method, params }) {
      if (
        ![
          "eth_chainId",
          "eth_getTransactionByHash",
          "eth_getTransactionReceipt",
          "eth_call",
          "eth_getBlockByNumber",
        ].includes(method)
      )
        throw Error("Unsupported preview request");
      const response = await fetch(url, {
        method: "POST",
        signal,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: ++id,
          method,
          params: params ?? [],
        }),
      });
      if (!response.ok) throw Error("Network unavailable");
      const data = await response.json();
      if (data.error) throw Error("Network read failed");
      // Some nodes return HTTP 200 with a null result for older deployments.
      if (
        url === primaryRpc &&
        data.result == null &&
        (method === "eth_getTransactionByHash" ||
          method === "eth_getTransactionReceipt")
      )
        throw Error("Missing deployment record");
      return data.result;
    },
  });
  try {
    const { round, receipt } = await checkedCampaign(provider, hash);
    const block = await provider.getBlock("latest");
    if (!block || block.number < receipt.blockNumber)
      throw Error("Waiting for network");
    const at = { blockTag: block.number };
    const [sponsor, recipient, start, end, frozen] = await Promise.all([
      round.sponsor(at),
      round.beneficiary(at),
      round.start(at),
      round.end(at),
      round.finalized(at),
    ]);
    return {
      attempted: (await round.next(sponsor, at)) > 0n,
      sponsor: String(sponsor),
      recipient: String(recipient),
      start: Number(start),
      end: Number(end),
      block: block.number,
      time: block.timestamp,
      phase: campaignPhase(block.timestamp, Number(start), Number(end), frozen),
    };
  } finally {
    provider.destroy();
  }
}

export function PublicCampaign({
  hash,
  onVerified,
}: {
  hash: string;
  onVerified: (verified: boolean) => void;
}) {
  const [data, set] = useState<Awaited<ReturnType<typeof loadPublic>>>();
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    onVerified(false);
    set(undefined);
    fail("");
    const timeout = setTimeout(() => controller.abort(), 25000);
    loadPublic(hash, controller.signal)
      .then((value) => {
        if (active) {
          set(value);
          onVerified(true);
        }
      })
      .catch((err) => {
        if (active)
          fail(
            err instanceof InvalidCampaign
              ? err.message
              : "The test network did not return the campaign details. Retry or check the creation transaction below.",
          );
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [hash, attempt, onVerified]);
  return (
    <section
      className="card publicCampaign"
      aria-label="Public campaign preview"
    >
      <div className="row">
        <h2>Campaign details</h2>
        {isHash(hash) && (error || data) && (
          <button
            className="link"
            onClick={() => {
              onVerified(false);
              retry((n) => n + 1);
            }}
          >
            {error ? "Retry" : "Refresh details"}
          </button>
        )}
      </div>
      <div role="status">
        {error ||
          (!data ? (
            "Checking public records on BNB Smart Chain…"
          ) : (
            <strong>{phaseLabel[data.phase]}</strong>
          ))}
      </div>
      {error && (
        <p>
          <a href="#testnet">Enter a different campaign link →</a>
        </p>
      )}
      {data && (
        <>
          <dl>
            <div>
              <dt>Sponsor</dt>
              <dd>{data.sponsor}</dd>
            </div>
            <div>
              <dt>Recipient</dt>
              <dd>{data.recipient}</dd>
            </div>
            <div>
              <dt>Donations open</dt>
              <dd>{new Date(data.start * 1000).toLocaleString()}</dd>
            </div>
            <div>
              <dt>Donations close</dt>
              <dd>{new Date(data.end * 1000).toLocaleString()}</dd>
            </div>
          </dl>
          <p>
            Each token donated can earn one matching token, up to the sponsor’s
            budget.{" "}
            {data.attempted
              ? "The sponsor submitted a deposit. The amount is private and may be zero."
              : data.phase === "Funding"
                ? "No sponsor deposit yet. Funding is still open."
                : "No sponsor deposit was recorded. Gifts receive no match."}
          </p>
          {data.phase === "Finalized" && (
            <p>
              The amounts have been calculated. This does not confirm a
              transfer. The recipient can check the payout and the sponsor can
              check the refund with their own wallets.
            </p>
          )}
          <small>
            As of {new Date(data.time * 1000).toLocaleString()} · Block{" "}
            {data.block}. Check both addresses with the organiser.
          </small>
        </>
      )}
      {isHash(hash) && (
        <LinkOut href={"https://testnet.bscscan.com/tx/" + hash}>
          View creation transaction
        </LinkOut>
      )}
    </section>
  );
}
