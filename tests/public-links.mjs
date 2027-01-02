// Opt-in browser test. No wallet, signing, or state-changing RPC calls.
import { chromium } from "playwright";
import portable from "@sparticuz/chromium";
import { preview } from "vite";
import assert from "node:assert/strict";

const links = [
  "0x555e7b5be116089159004476cbd5873b01dfeabd6217242e0e78eed94fbf7195",
  "0x297db70a45b6db2e3258ad1373f5493bcd8afdacafb1bccde1bbd547af3f85d1",
  "0xaac34fb258ea5ef922310367f2814761e2ff2ef1e47a94398cab69849fba4cf8",
];
const server = process.env.PREVIEW_URL
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4192, strictPort: true },
    });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (await portable.executablePath()),
  args: portable.args,
  ...(process.env.TEST_PROXY && {
    proxy: { server: process.env.TEST_PROXY, bypass: "127.0.0.1" },
  }),
});
const base = process.env.PREVIEW_URL || "http://127.0.0.1:4192/";
async function check(hash, forceMissing) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let missing = false;
  const methods = new Set();
  page.on("request", (req) => {
    if (req.url().includes("bnbchain.org") && req.method() === "POST")
      methods.add(req.postDataJSON().method);
  });

  page.on("pageerror", (e) => console.error(e.message));
  if (forceMissing)
    await page.route(
      "https://bsc-testnet-rpc.publicnode.com/**",
      async (route) => {
        const { id, method } = route.request().postDataJSON();
        if (method !== "eth_getTransactionReceipt") return route.continue();
        missing = true;
        await route.fulfill({ json: { id, jsonrpc: "2.0", result: null } });
      },
    );
  try {
    await page.goto(base + "#testnet/" + hash);
    const panel = page.locator(".publicCampaign");
    await panel
      .getByText(
        /Payments calculated|test network did not return|could not be verified/,
      )
      .waitFor({ timeout: 35000 });
    const status = await panel.getByRole("status").innerText();
    console.log(
      hash.slice(0, 10),
      forceMissing ? "null receipt" : "normal",
      status,
      [...methods],
    );
    assert.equal(status, "Payments calculated");
    assert.equal(await panel.locator("dd").count(), 4);
    assert.equal(
      await page.evaluate(() => typeof window.ethereum),
      "undefined",
    );
    if (forceMissing) {
      assert.ok(missing);
      for (const method of [
        "eth_chainId",
        "eth_getTransactionByHash",
        "eth_getTransactionReceipt",
        "eth_getBlockByNumber",
        "eth_call",
      ])
        assert.ok(methods.has(method));
    }
    return await panel.locator("dd").allTextContents();
  } finally {
    await page.close();
  }
}
try {
  const normal = new Map();
  for (const force of [false, true]) {
    const results = await Promise.allSettled(links.map((h) => check(h, force)));
    for (const [i, r] of results.entries()) {
      if (r.status === "rejected") {
        console.error(r.reason.message);
        process.exitCode = 1;
      } else if (!force) normal.set(i, r.value);
      else assert.deepEqual(r.value, normal.get(i));
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
