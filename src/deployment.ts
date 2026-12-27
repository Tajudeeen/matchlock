import { Contract, getAddress, type Provider } from "ethers";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { mock, wrapper } from "./tokenSetup.ts";

// The chain-97 addresses in MatchVault's constructor must match these and the SDK.
export const hosts = {
  ACL: "0x9Adac873Ae2f737AF011f0778305Cff0B220ac36",
  executor: "0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08",
  KMS: "0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB",
  inputVerifier: "0xDd378841F0125656b97818d9d371e1027Df4c424",
};
export function confirmsRecipient(original: string, repeat: string) {
  try {
    return (
      getAddress(original.trim()) === getAddress(repeat.trim()) &&
      /^0x[\da-f]{40}$/i.test(repeat.trim())
    );
  } catch {
    return false;
  }
}
export function validatePreset(p: typeof bscTestnet) {
  if (
    p.id !== 97 ||
    p.gatewayChainId !== 10901 ||
    p.aclContractAddress !== hosts.ACL ||
    p.kmsContractAddress !== hosts.KMS ||
    p.inputVerifierContractAddress !== hosts.inputVerifier ||
    p.relayerUrl !== "https://relayer.testnet.zama.org" ||
    wrapper !== "0xbD875FBC6048461f703691793049Da082CeF9e78" ||
    mock.toLowerCase() !== "0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc"
  )
    throw Error(
      "Testnet configuration changed. Stop and verify the release configuration.",
    );
}
const tokenInfo = [
  "function symbol() view returns(string)",
  "function decimals() view returns(uint8)",
];
async function checkChain(provider: Provider) {
  const [network, height] = await Promise.all([
    provider.getNetwork(),
    provider.getBlockNumber(),
  ]);
  if (network.chainId !== 97n || !Number.isSafeInteger(height) || height < 1)
    throw Error("Choose BSC testnet (97) and retry the connection check.");
  await Promise.all(
    Object.entries({ ...hosts, USDCMock: mock, cUSDCMock: wrapper }).map(
      async ([label, address]) => {
        const code = await provider.getCode(address);
        if (!/^0x(?:[0-9a-f]{2})+$/i.test(code) || /^0x0+$/i.test(code))
          throw Error(
            "No contract code for " + label + ". Check BSC testnet and retry.",
          );
      },
    ),
  );
  const wrapped = new Contract(
    wrapper,
    [
      ...tokenInfo,
      "function underlying() view returns(address)",
      "function rate() view returns(uint256)",
    ],
    provider,
  );
  const base = new Contract(mock, tokenInfo, provider);
  const [symbol, decimals, underlying, rate, baseSymbol, baseDecimals] =
    await Promise.all([
      wrapped.symbol(),
      wrapped.decimals(),
      wrapped.underlying(),
      wrapped.rate(),
      base.symbol(),
      base.decimals(),
    ]);
  if (
    symbol !== "cUSDCMock" ||
    decimals !== 6n ||
    underlying !== mock ||
    rate !== 1n ||
    baseSymbol !== "USDCMock" ||
    baseDecimals !== 6n
  )
    throw Error(
      "Unexpected token, decimals or conversion rate. Stop and check the testnet configuration.",
    );
  return height;
}
async function relayer(request: typeof fetch, signal: AbortSignal) {
  try {
    const res = await request(bscTestnet.relayerUrl + "/v2/keyurl", {
      signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    const keys = data?.response?.fheKeyInfo;
    if (
      data?.status !== "succeeded" ||
      !Array.isArray(keys) ||
      !keys.some(
        (k) =>
          Array.isArray(k?.fhePublicKey?.urls) &&
          k.fhePublicKey.urls.some(
            (u: unknown) => typeof u === "string" && u.startsWith("https://"),
          ),
      )
    )
      throw Error();
  } catch {
    throw Error(
      "Zama key service unavailable. Check your connection and retry before creating a campaign.",
    );
  }
}
export async function checkDeployment(
  provider: Provider,
  request: typeof fetch = fetch,
  timeout = 30000,
) {
  validatePreset(bscTestnet);
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const [height] = await Promise.race([
      Promise.all([checkChain(provider), relayer(request, abort.signal)]),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              Error(
                "Connection check timed out. Check your network and retry.",
              ),
            ),
          timeout,
        );
      }),
    ]);
    return height;
  } finally {
    clearTimeout(timer);
    abort.abort();
  }
}
