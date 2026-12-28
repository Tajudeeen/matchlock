// Read only. Verify historical encrypted references and event links against
// the three documented testnet rounds. No signatures or decryption.
import assert from "node:assert/strict";
import { JsonRpcProvider, Contract } from "ethers";
import { readFileSync } from "node:fs";
import { readHistory } from "../src/settlement.ts";
const abi = JSON.parse(
  readFileSync(new URL("../src/vault.json", import.meta.url)),
).abi;
const doc = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const rounds = doc.split(/^## Round \d+ ·/m).slice(1);
assert.equal(rounds.length, 3);
const rpc = process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com";
const provider = new JsonRpcProvider(rpc, undefined, { batchMaxCount: 1 });
try {
  assert.equal((await provider.getNetwork()).chainId, 97n);
  await Promise.all(
    rounds.map(async (section, i) => {
      const rows = [
        ...section
          .split(/^## /m)[0]
          .matchAll(
            /^\| ([^|]+) \| (\d+) \| .*?bscscan.com\/tx\/(0x[a-fA-F0-9]{64})/gm,
          ),
      ];
      const receipt = await provider.getTransactionReceipt(rows[0][3]);
      assert.ok(receipt?.contractAddress && receipt.status === 1);
      const vault = new Contract(receipt.contractAddress, abi, provider);
      for (const role of ["beneficiary", "sponsor"]) {
        const h = await readHistory(
          provider,
          vault,
          await vault[role](),
          receipt.blockNumber,
        );
        const claims = rows.filter((row) =>
          (role === "beneficiary"
            ? /^Beneficiary (claim|retry)/
            : /^Sponsor refund/
          ).test(row[1]),
        );
        assert.equal(
          h.frozen,
          rows.find((row) => row[1] === "Round finalization")[3],
        );
        assert.equal(h.first, claims[0]?.[3] ?? null);
        assert.equal(h.attempt?.hash, claims.at(-1)?.[3]);
        console.log(
          "Round",
          i + 1,
          role,
          "finalization and claim references verified.",
        );
      }
    }),
  );
} finally {
  provider.destroy();
}
