import { ContractFactory, Interface } from "ethers";
import { readFileSync } from "node:fs";
const { abi, bytecode } = JSON.parse(readFileSync("src/vault.json"));
const url =
  process.env.BSC_RPC || "https://data-seed-prebsc-1-s1.bnbchain.org:8545/";
const token = "0xbD875FBC6048461f703691793049Da082CeF9e78";
const [from, to, user] = [17, 34, 51].map(
  (x) => "0x" + x.toString(16).padStart(40, "0"),
);
const rpc = async (method, params = []) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(20000),
  });
  const { result, error } = await res.json();
  if (error) throw new Error(error.message);
  return result;
};
const id = await rpc("eth_chainId");
if (Number(id) !== 97) throw Error("Wrong network");
const b = await rpc("eth_getBlockByNumber", ["latest", false]);
const start = Number(b.timestamp) + 7200;
const { data } = await new ContractFactory(abi, bytecode).getDeployTransaction(
  token,
  to,
  [user],
  start,
  start + 7200,
);
console.log("Chain", Number(id), "block", Number(b.number));
const i = new Interface([
  "function symbol() view returns(string)",
  "function decimals() view returns(uint8)",
  "function setOperator(address,uint48)",
]);
for (const [f, args] of [
  ["symbol", []],
  ["decimals", []],
  ["setOperator", [to, 0]],
]) {
  const out = await rpc("eth_call", [
    { to: token, from, data: i.encodeFunctionData(f, args) },
    b.number,
  ]);
  console.log(f, i.decodeFunctionResult(f, out).toString());
}
const out = await rpc("eth_call", [{ from, data }, b.number]);
if (!out || out === "0x") throw Error("No runtime bytecode");
console.log(
  "eth_call deployment simulation returned",
  (out.length - 2) / 2,
  "bytes. No transaction broadcast.",
);

const probe = JSON.parse(
  readFileSync(
    "chain/artifacts/contracts/checks/CompatibilityProbe.sol/CompatibilityProbe.json",
  ),
);
for (const transfer of [false, true]) {
  const call = await new ContractFactory(
    probe.abi,
    probe.bytecode,
  ).getDeployTransaction(transfer);
  const result = await rpc("eth_call", [{ from, data: call.data }, b.number]);
  if (!result || result === "0x") throw Error("Empty probe response");
  console.log(
    transfer
      ? "Zero-value confidential transfer + returned handle"
      : "FHE min/add/sub + access permissions",
    "accepted by eth_call",
  );
}

const setup = JSON.parse(
  readFileSync(
    "chain/artifacts/contracts/checks/TokenSetupProbe.sol/TokenSetupProbe.json",
  ),
);
const wrapped = await rpc("eth_call", [
  { from, data: setup.bytecode },
  b.number,
]);
if (!wrapped || wrapped === "0x") throw Error("Empty token setup simulation");
console.log(
  "10 USDCMock minted, approved and wrapped in eth_call. Nonzero handle, zero remaining allowance. No broadcast.",
);
