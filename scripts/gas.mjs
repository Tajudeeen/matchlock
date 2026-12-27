// Read-only receipt accounting. Does not need a wallet.
import { readFileSync } from "node:fs";
import { formatEther } from "ethers";
import assert from "node:assert/strict";
const rpc = async (method, params = []) => {
  const r = await fetch(
    process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: AbortSignal.timeout(35000),
    },
  );
  if (!r.ok) throw Error("HTTP " + r.status);
  const { result, error } = await r.json();
  if (!result) throw Error(error?.message || "Missing result");
  return result;
};
const hashes = [
  ...readFileSync("src/main.tsx", "utf8").matchAll(
    /testnet\.bscscan\.com\/tx\/(0x[a-f0-9]{64})/g,
  ),
].map((x) => x[1]);
assert.equal(hashes.length, 20);
assert.equal(new Set(hashes).size, 20);
assert.equal(Number(await rpc("eth_chainId")), 97);
const rows = ["round,block,tx,gas_used,wei_per_gas,fee_tBNB"];
const totals = [0n, 0n, 0n];
const vaults = [
  "0x853cf8fd9f1415e8cb46a086c42e11cf9475b1a1",
  "0x90d801c49d1d042c135a4e72d788ad4334f438ad",
  "0xdbcdc58c221bf40e343690d406ee040fdb1e7787",
];
for (let j = 0; j < hashes.length; j += 4) {
  const part = await Promise.all(
    hashes.slice(j, j + 4).map(async (h, k) => {
      const r = await rpc("eth_getTransactionReceipt", [h]),
        round = j + k < 8 ? 0 : j + k < 13 ? 1 : 2;
      assert.equal(r.transactionHash, h);
      assert.equal(r.status, "0x1");
      assert.equal((r.contractAddress || r.to).toLowerCase(), vaults[round]);
      const fee = BigInt(r.gasUsed) * BigInt(r.effectiveGasPrice);
      totals[round] += fee;
      return [
        round + 1,
        Number(r.blockNumber),
        h,
        BigInt(r.gasUsed),
        BigInt(r.effectiveGasPrice),
        formatEther(fee),
      ].join(",");
    }),
  );
  rows.push(...part);
}
console.log(rows.join("\n"));
console.error(
  "Round totals (tBNB)",
  totals.map((x) => formatEther(x)),
);
