// Read-only regression check for the public Matchlock pilots.
import { Interface, ZeroHash } from "ethers";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const url = process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com";
const third = process.argv.includes("--third");
const donor2 = "0x1e28E3D7aBE8ff43D2eA39aC45dfEA37b90B71bB";
const vault = third
  ? "0xdbcdc58c221bf40e343690d406ee040fdb1e7787"
  : process.argv.includes("--second")
    ? "0x90d801c49d1d042c135a4e72d788ad4334f438ad"
    : "0x853cf8fd9f1415e8cb46a086c42e11cf9475b1a1";
const donor = "0x62fe319e3f9310db07414e0f1ccaa2f8db06f1c7";
const observer = "0x1111111111111111111111111111111111111111";
const acl = "0x9Adac873Ae2f737AF011f0778305Cff0B220ac36";
const vi = new Interface(JSON.parse(readFileSync("src/vault.json")).abi);
const ai = new Interface([
  "function isAllowed(bytes32,address) view returns(bool)",
  "function isAllowedForDecryption(bytes32) view returns(bool)",
]);
async function rpc(method, params = []) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw Error("RPC HTTP " + r.status);
  const { result, error } = await r.json();
  if (error) throw Error(error.message);
  return result;
}
assert.equal(Number(await rpc("eth_chainId")), 97);
const block = await rpc("eth_blockNumber");
console.log("BSC testnet", Number(block), vault);
async function call(name, args = [], from = observer, to = vault) {
  const abi = to === vault ? vi : ai;
  const out = await rpc("eth_call", [
    { from, to, data: abi.encodeFunctionData(name, args) },
    block,
  ]);
  const decoded = abi.decodeFunctionResult(name, out);
  return decoded.length ? decoded[0] : undefined;
}
const [
  sponsor,
  recipient,
  finalized,
  registered,
  receipt,
  reserve,
  due,
  unused,
] = await Promise.all([
  call("sponsor"),
  call("beneficiary"),
  call("finalized"),
  call("eligible", [donor]),
  call("receipt", [donor, 0]),
  call("reserve"),
  call("due"),
  call("unused"),
]);
assert.ok(finalized && registered);
for (const [name, handle, reader] of [
  ["gift receipt", receipt, donor],
  ...(third
    ? [["second gift receipt", await call("receipt", [donor2, 0]), donor2]]
    : []),
  ["reserve", reserve, sponsor],
  ["beneficiary remainder", due, recipient],
  ["sponsor remainder", unused, sponsor],
]) {
  assert.notEqual(handle, ZeroHash);
  const accounts = [
    sponsor,
    recipient,
    donor,
    ...(third ? [donor2] : []),
    observer,
  ];
  const checks = await Promise.all([
    ...accounts.map((a) => call("isAllowed", [handle, a], observer, acl)),
    call("isAllowedForDecryption", [handle], observer, acl),
  ]);
  assert.deepEqual(
    checks,
    [...accounts.map((a) => a.toLowerCase() === reader.toLowerCase()), false],
    name,
  );
  console.log(
    name,
    "ACL passed for all",
    accounts.length,
    "tested accounts. Public decryption disabled.",
  );
}
await assert.rejects(call("finalize"), /not closable/);
for (const a of [sponsor, donor, observer])
  await assert.rejects(call("deposit", [ZeroHash, "0x", 0], a), /role or time/);
console.log(
  "Repeated finalization and late sponsor, donor and observer deposits rejected before proof processing.",
);
await Promise.all([call("claim", [false]), call("claim", [true])]);
console.log(
  "Both claim paths simulated successfully. No signature, broadcast, decryption or balance change.",
);
const probe = JSON.parse(
  readFileSync("chain/artifacts/contracts/checks/CapProbe.sol/CapProbe.json"),
);
const runtime = await rpc("eth_call", [
  { from: observer, data: probe.bytecode },
  block,
]);
assert.ok(runtime && runtime !== "0x");
console.log(
  "Separate synthetic probe accepted: wrap 7, reserve 2, gifts 5, encrypted min/add/sub, payout, retry and refund. Host acceptance only. No decrypted outputs.",
);
