// Opt-in live reads with synthetic accounts. No wallet or signing capabilities.
import portable from "@sparticuz/chromium";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4190, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (await portable.executablePath()),
  args: portable.args,
});
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let account = "0x" + "1".repeat(40);
  const rpc = async ({ method, params = [] }) => {
    if (["eth_accounts", "eth_requestAccounts"].includes(method))
      return [account];
    assert.ok(
      [
        "eth_chainId",
        "eth_getBalance",
        "eth_getBlockByNumber",
        "eth_call",
        "eth_getTransactionByHash",
        "eth_getTransactionReceipt",
        "eth_blockNumber",
        "eth_getCode",
      ].includes(method),
      method,
    );
    const r = await fetch(
      process.env.BSC_RPC || "https://bsc-testnet-rpc.publicnode.com",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(30000),
      },
    );
    const data = await r.json();
    if (data.error) throw Error(data.error.message);
    return data.result;
  };
  await page.exposeFunction("publicRpc", rpc);
  let walletRequests = 0;
  await page.exposeFunction("walletCall", () => {
    walletRequests++;
  });
  await page.addInitScript(() => {
    window.ethereum = {
      request: async (args) => {
        await window.walletCall();
        return window.publicRpc(args);
      },
      on() {},
      removeListener() {},
    };
  });
  await page.route(
    "https://bsc-testnet-rpc.publicnode.com/**",
    async (route) => {
      const { id, method, params } = route.request().postDataJSON();
      assert.ok(
        [
          "eth_chainId",
          "eth_getTransactionByHash",
          "eth_getTransactionReceipt",
          "eth_call",
          "eth_getBlockByNumber",
        ].includes(method),
      );
      const result = await rpc({ method, params });
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ id, jsonrpc: "2.0", result }),
      });
    },
  );
  await page.goto(
    "http://127.0.0.1:4190/#testnet/0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8",
  );
  await page
    .locator(".publicCampaign")
    .getByText("Payments calculated", { exact: true })
    .waitFor({ timeout: 35000 });
  assert.equal(walletRequests, 0);
  assert.equal(await page.locator(".publicCampaign dd").count(), 4);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  assert.match(
    await page.locator(".publicCampaign").innerText(),
    /The sponsor submitted a deposit. The amount is private and may be zero/,
  );
  const [sponsor, recipient] = await page
    .locator(".publicCampaign dd")
    .allTextContents();
  console.log("Verified public preview before any wallet requests.");
  await page.getByText("Connect wallet", { exact: true }).click();
  await page
    .getByText("Settlement summary", { exact: true })
    .waitFor({ timeout: 110000 });
  await page.getByText("Role · Observer").waitFor();
  assert.equal(await page.getByText("Check remaining payout").count(), 0);
  assert.equal(await page.getByText("Check remaining refund").count(), 0);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  assert.equal(
    await page.getByText("View private settlement receipt").count(),
    0,
  );
  assert.equal(
    await page.locator(".claimPanel").evaluate((el) => el.open),
    false,
  );
  for (const [address, role, label] of [
    [sponsor, "Sponsor", "Check remaining refund"],
    [recipient, "Recipient", "Check remaining payout"],
    [
      "0x62fe319e3f9310db07414e0f1ccaa2f8db06f1c7",
      "Eligible donor",
      "View my contribution",
    ],
    [
      "0x1e28E3D7aBE8ff43D2eA39aC45dfEA37b90B71bB",
      "Eligible donor",
      "View my contribution",
    ],
  ]) {
    account = address;
    const before = walletRequests;
    await page.reload();
    const connect = page.getByRole("button", { name: "Connect wallet" });
    await connect.waitFor({ timeout: 35000 });
    assert.equal(walletRequests, before);
    await connect.click();
    await page
      .getByText("Role · " + role, { exact: true })
      .waitFor({ timeout: 75000 });
    assert.equal(
      await page.getByText("Get test tokens", { exact: true }).count(),
      0,
    );
    assert.equal(
      await page.getByRole("button", { name: "Check token balance" }).count(),
      1,
    );
    for (const option of [
      "Check remaining refund",
      "Check remaining payout",
      "View my contribution",
    ]) {
      assert.equal(
        await page.getByRole("button", { name: option, exact: true }).count(),
        Number(option === label),
      );
    }
    assert.equal(
      await page
        .getByText("View private settlement receipt", { exact: true })
        .count(),
      Number(role !== "Eligible donor"),
    );
    assert.equal(
      await page.locator(".claimPanel").evaluate((el) => el.open),
      role !== "Eligible donor",
    );
    assert.equal(await page.locator(".liveResult").count(), 0);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    console.log("Read-only role check passed:", role);
  }
  assert.deepEqual(errors, []);
  console.log(
    "360px synthetic observer loaded the real third vault. Finalized summary visible, private recipient controls absent. No signing.",
  );
} finally {
  await browser.close();
  await server.close();
}
