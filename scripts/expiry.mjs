// Read-only historical BSC testnet operator checks for the third round.
import { Interface, zeroPadValue, toQuantity } from "ethers";
import assert from "node:assert/strict";
const url = process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com";
const vault = "0xdbcdc58c221bf40e343690d406ee040fdb1e7787";
const token = "0xbD875FBC6048461f703691793049Da082CeF9e78";
const abi = new Interface([
  "event OperatorSet(address indexed holder,address indexed operator,uint48 until)",
  "function isOperator(address,address) view returns(bool)",
]);
async function rpc(method, ...params) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw Error("RPC HTTP " + r.status);
  const { result, error } = await r.json();
  if (error || result == null)
    throw Error(error?.message || "Historical state unavailable");
  return result;
}
assert.equal(Number(await rpc("eth_chainId")), 97);
const end = toQuantity(150806454);
const logs = await rpc("eth_getLogs", {
  address: token,
  topics: [
    abi.getEvent("OperatorSet").topicHash,
    null,
    zeroPadValue(vault, 32),
  ],
  fromBlock: toQuantity(150801823),
  toBlock: end,
});
assert.equal(logs.length, 3);
assert.equal(new Set(logs.map((l) => l.topics[1])).size, 3);
const block = await rpc("eth_getBlockByNumber", end, false);
const rows = await Promise.all(
  logs.map(async (l) => {
    const { holder, until } = abi.parseLog(l).args;
    assert.ok(until > 0n && BigInt(block.timestamp) > until);
    const check = async (at) =>
      abi.decodeFunctionResult(
        "isOperator",
        await rpc(
          "eth_call",
          {
            to: token,
            data: abi.encodeFunctionData("isOperator", [holder, vault]),
          },
          at,
        ),
      )[0];
    const [before, after] = await Promise.all([
      check(l.blockNumber),
      check(end),
    ]);
    assert.ok(before && !after);
    return [
      l.transactionHash,
      "active at",
      Number(l.blockNumber),
      "expiry",
      new Date(Number(until) * 1000).toISOString(),
      "inactive at",
      Number(end),
    ].join(" ");
  }),
);
console.log(rows.join("\n"));
