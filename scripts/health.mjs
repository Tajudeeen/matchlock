import { JsonRpcProvider } from "ethers";
import { checkDeployment } from "../src/deployment.ts";
const provider = new JsonRpcProvider(
  process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com",
  undefined,
  { batchMaxCount: 1 },
);
try {
  const block = await checkDeployment(provider);
  console.log("BSC testnet (97) block", block);
  console.log(
    "Verified contract code presence for both tokens and four Zama hosts, token metadata, wrapper underlying and rate, SDK preset and relayer public key metadata. No signing or transfers.",
  );
} finally {
  provider.destroy();
}
