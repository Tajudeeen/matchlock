// Negative permission check for Matchlock's own BSC test deployment.
// No existing wallet, stored keys, transactions or disclosed amounts.
import { Wallet, Interface, ZeroHash } from "ethers";
import { ZamaSDK } from "@zama-fhe/sdk";
import { node, bscTestnet } from "@zama-fhe/sdk/node";
import { createConfig } from "@zama-fhe/sdk/ethers";
import assert from "node:assert/strict";
const third = process.argv.includes("--third");
const vault = third
  ? "0xdbcdc58c221bf40e343690d406ee040fdb1e7787"
  : "0x90d801c49d1d042c135a4e72d788ad4334f438ad";
const donor = "0x62fe319e3f9310db07414e0f1ccaa2f8db06f1c7";
const url = "https://bsc-testnet-rpc.publicnode.com";
const wallet = Wallet.createRandom();
const rpc = async (method, params = []) => {
  if (
    ![
      "eth_call",
      "eth_chainId",
      "eth_getBlockByNumber",
      "eth_blockNumber",
      "eth_getCode",
    ].includes(method)
  )
    throw Error("Unsupported RPC " + method);
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: 1, jsonrpc: "2.0", method, params }),
    signal: AbortSignal.timeout(25000),
  });
  const { result, error } = await response.json();
  if (error || !response.ok) throw Error("RPC failure");
  return result;
};
let signed = false;
const ethereum = {
  on() {},
  removeListener() {},
  request: async ({ method, params }) => {
    if (["eth_accounts", "eth_requestAccounts"].includes(method))
      return [wallet.address];
    if (method === "eth_signTypedData_v4") {
      const [account, payload] = params;
      const { domain, types, message } =
        typeof payload === "string" ? JSON.parse(payload) : payload;
      assert.equal(account.toLowerCase(), wallet.address.toLowerCase());
      assert.ok(JSON.stringify(message).toLowerCase().includes(vault));
      delete types.EIP712Domain;
      const signature = await wallet.signTypedData(domain, types, message);
      signed = true;
      return signature;
    }
    return rpc(method, params);
  },
};
assert.equal(Number(await rpc("eth_chainId")), 97);
const abi = new Interface([
  "function receipt(address,uint256) view returns(bytes32)",
  "function reserve() view returns(bytes32)",
  "function due() view returns(bytes32)",
  "function unused() view returns(bytes32)",
]);
const block = await rpc("eth_blockNumber");
const cases = [
  ["donor 1 receipt 0", "receipt", [donor, 0]],
  ...(third
    ? [
        [
          "donor 2 receipt 0",
          "receipt",
          ["0x1e28e3d7abe8ff43d2ea39ac45dfea37b90b71bb", 0],
        ],
      ]
    : []),
  ["sponsor budget", "reserve", []],
  ["recipient remainder", "due", []],
  ["sponsor remainder", "unused", []],
];
console.log(
  "BSC testnet, pilot",
  third ? 3 : 2,
  "block",
  Number(block),
  "disposable observer",
);
const sdk = new ZamaSDK(
  createConfig({
    ethereum,
    chains: [{ ...bscTestnet, network: url }],
    relayers: { 97: node() },
  }),
);
try {
  await sdk.permits.grantPermit([vault]);
  assert.ok(signed);
  console.log("Observer signed its own viewing permit.");
  for (const [label, method, args] of cases) {
    const handle = await rpc("eth_call", [
      { to: vault, data: abi.encodeFunctionData(method, args) },
      block,
    ]);
    assert.ok(/^0x[0-9a-f]{64}$/i.test(handle) && handle !== ZeroHash);
    try {
      await sdk.decryption.decryptValues([
        { encryptedValue: handle, contractAddress: vault },
      ]);
      console.error(label, "FAIL: unexpected completion. No value logged.");
      process.exitCode = 1;
      break;
    } catch (e) {
      if (
        e.name !== "NotEntitledError" ||
        !String(e.message).includes("not entitled to decrypt")
      ) {
        console.error(
          label,
          "INCONCLUSIVE: expected an explicit permission denial.",
        );
        process.exitCode = 1;
        break;
      }
      console.log(label, "DENIED: NotEntitledError");
    }
  }
} catch {
  console.error(
    "INCONCLUSIVE: failed to verify permit or read campaign state.",
  );
  process.exitCode = 1;
} finally {
  sdk.terminate();
}
