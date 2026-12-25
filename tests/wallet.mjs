// Synthetic injected provider. No signing, no RPC and no network transactions.
import portable from "@sparticuz/chromium";
import { chromium } from "playwright";
import { preview } from "vite";
import { AbiCoder, id } from "ethers";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4182, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (await portable.executablePath()),
  args: portable.args,
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const coder = AbiCoder.defaultAbiCoder();
  await page.addInitScript(
    (calls) => {
      window.writes = [];
      window.ethereum = {
        on() {},
        removeListener() {},
        request: async ({ method, params }) => {
          switch (method) {
            case "eth_accounts":
            case "eth_requestAccounts":
              return ["0x1111111111111111111111111111111111111111"];
            case "eth_chainId":
              return "0x61";
            case "eth_blockNumber":
              return "0x42";
            case "eth_getBalance":
              return "0x0";
            case "eth_call":
              return calls[params[0].data];
            default:
              window.writes.push(method);
              throw Error("Unexpected method " + method);
          }
        },
      };
    },
    {
      [id("symbol()").slice(0, 10)]: coder.encode(["string"], ["cUSDCMock"]),
      [id("decimals()").slice(0, 10)]: coder.encode(["uint8"], [6]),
    },
  );
  await page.goto("http://127.0.0.1:4182/#testnet");
  await page.getByText("Connect wallet").click();
  await page.getByText(/No test gas/).waitFor();
  await page
    .locator("input")
    .nth(0)
    .fill("0x2222222222222222222222222222222222222222");
  await page
    .locator("textarea")
    .fill("0x3333333333333333333333333333333333333333");
  await page.getByText("Review deployment").click();
  await page.getByText("Continue to wallet").click();
  await page.getByText(/Add test gas/).waitFor();
  assert.deepEqual(await page.evaluate(() => window.writes), []);
  console.log(
    "Synthetic chain 97 wallet with no gas: deployment blocked before signing.",
  );
} finally {
  await browser.close();
  await server.close();
}
