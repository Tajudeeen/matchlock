import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Interface, ZeroAddress } from "ethers";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { wrapper, mock } from "../src/tokenSetup.ts";
import {
  checkDeployment,
  confirmsRecipient,
  hosts,
  validatePreset,
} from "../src/deployment.ts";
const abi = new Interface([
  "function symbol() view returns(string)",
  "function decimals() view returns(uint8)",
  "function underlying() view returns(address)",
  "function rate() view returns(uint256)",
]);
const good = async () =>
  Response.json({
    status: "succeeded",
    response: {
      fheKeyInfo: [{ fhePublicKey: { urls: ["https://example.org/key"] } }],
    },
  });
function rpc(overrides = {}) {
  return {
    getNetwork: async () => ({ chainId: 97n }),
    getBlockNumber: async () => 123,
    getCode: async () => "0x6000",
    call: async ({ to, data }) => {
      const f = abi.parseTransaction({ data });
      const values = {
        symbol: to === wrapper ? "cUSDCMock" : "USDCMock",
        decimals: 6,
        underlying: mock,
        rate: 1,
        ...overrides,
      };
      return abi.encodeFunctionResult(f.name, [values[f.name]]);
    },
  };
}
test("recipient confirmation compares full addresses and validates checksums", () => {
  assert.ok(confirmsRecipient(wrapper, " " + wrapper.toLowerCase() + " "));
  for (const raw of ["", wrapper.slice(-6), mock, wrapper.replace("D", "d")])
    assert.equal(confirmsRecipient(wrapper, raw), false);
});
test("chain constants stay aligned with the vault and SDK", () => {
  const source = readFileSync("chain/contracts/MatchVault.sol", "utf8");
  for (const a of [wrapper, hosts.ACL, hosts.executor, hosts.KMS])
    assert.ok(source.includes(a));
  validatePreset(bscTestnet);
  for (const key of [
    "id",
    "gatewayChainId",
    "aclContractAddress",
    "kmsContractAddress",
    "inputVerifierContractAddress",
    "relayerUrl",
  ])
    assert.throws(
      () => validatePreset({ ...bscTestnet, [key]: null }),
      /configuration changed/,
    );
});
test("checks require chain 97, RPC response and deployed code at every host", async () => {
  assert.equal(await checkDeployment(rpc(), good), 123);
  await assert.rejects(
    checkDeployment(
      { ...rpc(), getNetwork: async () => ({ chainId: 56n }) },
      good,
    ),
    /97/,
  );
  await assert.rejects(
    checkDeployment(
      {
        ...rpc(),
        getBlockNumber: async () => {
          throw Error("RPC down");
        },
      },
      good,
    ),
    /RPC down/,
  );
  for (const addr of [wrapper, mock, ...Object.values(hosts)])
    await assert.rejects(
      checkDeployment(
        { ...rpc(), getCode: async (a) => (a === addr ? "0x" : "0x1234") },
        good,
      ),
      /No contract code/,
    );
});
test("unexpected token and rate fail before deployment", async () => {
  for (const change of [
    { symbol: "wrong" },
    { decimals: 18 },
    { underlying: ZeroAddress },
    { rate: 2 },
  ])
    await assert.rejects(
      checkDeployment(rpc(change), good),
      /Unexpected token/,
    );
});
test("relay failures, incomplete key metadata and stalled RPC fail closed", async () => {
  for (const fetcher of [
    async () => Response.error(),
    async () => Response.json({ status: "succeeded" }),
    async () => {
      throw Error("offline");
    },
  ])
    await assert.rejects(
      checkDeployment(rpc(), fetcher),
      /key service unavailable/,
    );
  await assert.rejects(
    checkDeployment(
      { ...rpc(), getNetwork: () => new Promise(() => {}) },
      good,
      30,
    ),
    /timed out/,
  );
});
