// Read only. Verify historical encrypted references and event links against
// the three documented testnet rounds. No signatures or decryption.
import assert from "node:assert/strict";
import { JsonRpcProvider, Contract } from "ethers";
import { readFileSync } from "node:fs";
import { pilotRecords } from "./pilot-records.mjs";
import { readHistory } from "../src/settlement.ts";
const abi = JSON.parse(
  readFileSync(new URL("../src/vault.json", import.meta.url)),
).abi;
const doc = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const rounds = pilotRecords(doc);
const rpc = process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com";
const provider = new JsonRpcProvider(rpc, undefined, { batchMaxCount: 1 });
try {
  assert.equal((await provider.getNetwork()).chainId, 97n);
  await Promise.all(
    rounds.map(async (section, i) => {
      const receipt = await provider.getTransactionReceipt(section.deployment);
      assert.ok(receipt?.contractAddress && receipt.status === 1);
      const vault = new Contract(receipt.contractAddress, abi, provider);
      for (const role of ["beneficiary", "sponsor"]) {
        const h = await retryRead(async () =>
          readHistory(
            provider,
            vault,
            await vault[role](),
            receipt.blockNumber,
          ),
        );
        const claims = section[role];
        assert.equal(h.frozen, section.frozen);
        assert.equal(h.first, claims[0] ?? null);
        assert.equal(h.attempt?.hash, claims.at(-1));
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

// Historical lookups require many RPC reads. Retry a transport timeout once,
// never an assertion failure, a contract error or a transaction.
async function retryRead(read) {
  try {
    return await read();
  } catch (error) {
    if (error.code !== "TIMEOUT") throw error;
    console.warn(
      "History request timed out. Retrying read-only verification once.",
    );
    return read();
  }
}
