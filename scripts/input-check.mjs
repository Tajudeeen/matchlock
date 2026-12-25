import { readFileSync } from "node:fs";
import { ContractFactory } from "ethers";
// Only synthetic inputs. No signer or transaction submission.
import { ZamaSDK } from "@zama-fhe/sdk";
import { node, bscTestnet } from "@zama-fhe/sdk/node";
import { createConfig } from "@zama-fhe/sdk/ethers";
import { JsonRpcProvider, getCreateAddress, Wallet } from "ethers";
const rpc =
  process.env.BSC_RPC || "https://data-seed-prebsc-1-s1.bnbchain.org:8545/";
class Reader extends JsonRpcProvider {
  async _send(request) {
    const res = await fetch(rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw Error("BSC RPC unavailable " + res.status);
    return [await res.json()].flat();
  }
}
const provider = new Reader(rpc, 97, { batchMaxCount: 1 });
const userAddress = Wallet.createRandom().address;
const contractAddress = getCreateAddress({ from: userAddress, nonce: 0 });
const sdk = new ZamaSDK(
  createConfig({
    ethereum: {
      on() {},
      removeListener() {},
      request: async ({ method, params }) =>
        method === "eth_accounts"
          ? [userAddress]
          : provider.send(method, params ?? []),
    },
    chains: [{ ...bscTestnet, network: rpc }],
    relayers: { 97: node() },
  }),
);
try {
  console.log("Checking chain", Number((await provider.getNetwork()).chainId));
  const { encryptedValues, inputProof } = await sdk.encrypt({
    values: [{ type: "euint64", value: 2000000n }],
    userAddress,
    contractAddress,
  });
  console.log(
    "Handle bytes",
    (encryptedValues[0].length - 2) / 2,
    "proof bytes",
    (inputProof.length - 2) / 2,
  );
  const probe = JSON.parse(
    readFileSync(
      "chain/artifacts/contracts/checks/CompatibilityProbe.sol/InputProofProbe.json",
    ),
  );
  const { data } = await new ContractFactory(
    probe.abi,
    probe.bytecode,
  ).getDeployTransaction(encryptedValues[0], inputProof);
  const output = await provider.call({ from: userAddress, data });
  if (!output || output === "0x") throw Error("Missing proof check result");
  console.log(
    "BSC accepted the synthetic encrypted input in eth_call. No broadcast.",
  );
} finally {
  sdk.terminate();
  provider.destroy();
}
