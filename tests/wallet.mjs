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
  page.setDefaultTimeout(25000);
  const coder = AbiCoder.defaultAbiCoder();
  await page.addInitScript(
    (calls) => {
      window.writes = [];
      window.ethereum = {
        on(event, fn) {
          this[event] = fn;
        },
        removeListener() {},
        request: async ({ method, params }) => {
          switch (method) {
            case "eth_accounts":
            case "eth_requestAccounts":
              return ["0x1111111111111111111111111111111111111111"];
            case "eth_chainId":
              return sessionStorage.switched ? "0x61" : "0x1";
            case "wallet_switchEthereumChain":
              sessionStorage.switched = "yes";
              window.ethereum.chainChanged("0x61");
              return null;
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
  await page.goto("http://127.0.0.1:4182/");
  await page.evaluate(() => {
    const frame = document.createElement("iframe");
    frame.src = "/#testnet";
    frame.id = "embedded";
    document.body.appendChild(frame);
  });
  const embedded = page.frameLocator("#embedded");
  await embedded.getByText("Read-only preview", { exact: true }).waitFor();
  assert.equal(
    await embedded.getByText("Connect wallet", { exact: true }).count(),
    0,
  );
  assert.equal(
    await embedded
      .getByRole("link", { name: /Open Matchlock in a new tab/ })
      .getAttribute("href"),
    "http://127.0.0.1:4182/#testnet",
  );
  await page.evaluate(() => document.querySelector("#embedded").remove());
  console.log(
    "Embedded workspace stays read-only and offers a standalone link.",
  );
  await page.goto("http://127.0.0.1:4182/#testnet");
  await page.getByRole("button", { name: "Start a campaign" }).click();
  const beneficiary = page.getByLabel("Recipient address");
  await beneficiary.fill("0x" + "2".repeat(40));
  await page.getByText("Connect wallet").click();
  await page.getByText(/No test gas/).waitFor();
  assert.equal(await beneficiary.inputValue(), "0x" + "2".repeat(40));
  await page
    .locator("textarea")
    .fill("0x3333333333333333333333333333333333333333");
  await page.locator("textarea").fill("0x" + "2".repeat(40));
  await page.getByText("Review campaign").click();
  await page
    .locator(".campaignDraft")
    .getByText(/Use separate sponsor/)
    .waitFor();
  assert.equal(await page.locator("dialog").count(), 0);
  await page.locator("textarea").fill("0x" + "3".repeat(40));
  await page.getByText("Review campaign").click();
  assert.ok(
    (await page.locator("dialog").innerText()).includes("0x" + "3".repeat(40)),
  );
  const proceed = page.getByText("Continue to wallet");
  const repeat = page.getByLabel("Confirm recipient address");
  assert.ok(await proceed.isDisabled());
  await repeat.fill("0x" + "3".repeat(40));
  assert.ok(await proceed.isDisabled());
  await repeat.fill("0x" + "2".repeat(40));
  const sponsorCheck = page.getByRole("checkbox", { name: /I confirm/ });
  assert.ok(await proceed.isDisabled());
  await sponsorCheck.check();
  assert.ok(await proceed.isEnabled());
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByText("Review campaign").click();
  assert.ok(await proceed.isDisabled());
  await repeat.fill("0x" + "2".repeat(40));
  assert.ok(!(await sponsorCheck.isChecked()));
  await sponsorCheck.check();
  await proceed.click();
  await page.getByText(/Add test gas/).waitFor();
  assert.deepEqual(await page.evaluate(() => window.writes), []);
  console.log(
    "Synthetic chain 97 wallet with no gas: deployment blocked before signing.",
  );
  await page.setViewportSize({ width: 390, height: 860 });
  await page.evaluate(
    (calls) => {
      const orig = window.ethereum.request;
      window.ethereum.request = async (args) => {
        if (args.method === "eth_getCode") return "0x6000";
        if (args.method === "eth_getBalance") return "0x12345";
        if (args.method === "eth_call") {
          const tx = args.params[0];
          const selector = tx.data.slice(0, 10);
          if (selector === "0x95d89b41" && tx.to.toLowerCase() !== calls.mock)
            return orig(args);
          if (calls[selector]) return calls[selector];
        }
        if (args.method === "eth_estimateGas") return "0x15000";
        if (args.method === "eth_sendTransaction") {
          window.writes.push(args.params[0]);
          throw Object.assign(new Error("User declined"), { code: 4001 });
        }
        return orig(args);
      };
    },
    {
      mock: "0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc",
      [id("symbol()").slice(0, 10)]: coder.encode(["string"], ["USDCMock"]),
      [id("underlying()").slice(0, 10)]: coder.encode(
        ["address"],
        ["0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc"],
      ),
      [id("rate()").slice(0, 10)]: coder.encode(["uint256"], [1]),
      [id("balanceOf(address)").slice(0, 10)]: coder.encode(
        ["uint256"],
        [2000000],
      ),
      [id("allowance(address,address)").slice(0, 10)]: coder.encode(
        ["uint256"],
        [0],
      ),
    },
  );
  await page.getByText("Refresh state").click();
  const keyUrl = "https://relayer.testnet.zama.org/v2/keyurl";
  await page.route(keyUrl, (route) =>
    route.fulfill({
      json: {
        status: "succeeded",
        response: {
          fheKeyInfo: [{ fhePublicKey: { urls: ["https://example.org/key"] } }],
        },
      },
    }),
  );
  await page.getByText("Network and service checks", { exact: true }).click();
  await page.getByText("Check connection", { exact: true }).click();
  await page.getByText(/Last check passed at block 66/).waitFor();
  await page.unroute(keyUrl);
  await page.route(keyUrl, (route) =>
    route.fulfill({ status: 503, body: "unavailable" }),
  );
  await page.getByText("Review campaign").click();
  await repeat.fill("0x" + "2".repeat(40));
  assert.ok(!(await sponsorCheck.isChecked()));
  await sponsorCheck.check();
  await proceed.click();
  await page.getByText(/Zama key service unavailable/).waitFor();
  assert.equal(await page.getByText(/Last check passed/).count(), 0);
  assert.deepEqual(await page.evaluate(() => window.writes), []);
  console.log(
    "A fresh outage after a good manual check blocked deployment with no signature or broadcast.",
  );
  await page.getByText("Get test tokens").click();
  const mint = page.getByText("Mint 8 USDCMock", { exact: true });
  await mint.click();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  // Simulate a second tab persisting a transaction after opening the review.
  await page.evaluate(() =>
    localStorage.setItem(
      "ml-pending:97:0x" + "1".repeat(40),
      "tx:0x" + "a".repeat(64),
    ),
  );
  await page.getByText("Continue to wallet").click();
  await page.getByText(/Another transaction is pending/).waitFor();
  assert.deepEqual(await page.evaluate(() => window.writes), []);
  await page.evaluate(() =>
    localStorage.removeItem("ml-pending:97:0x" + "1".repeat(40)),
  );
  console.log(
    "Cross-tab pending transaction blocked token setup before wallet submission.",
  );
  await mint.click();
  await page.getByText("Continue to wallet").click();
  await page.getByText(/Request declined/).waitFor();
  assert.equal(await mint.isEnabled(), true);
  assert.equal(await page.evaluate(() => window.writes.length), 1);
  console.log(
    "Mobile setup requested only the missing 8 USDCMock and stopped after wallet rejection.",
  );
  await page.evaluate(() => {
    const account = "0x" + "1".repeat(40);
    localStorage.setItem(
      "ml-rounds:97:" + account,
      JSON.stringify([
        {
          hash: "0x" + "a".repeat(64),
          role: "Sponsor",
          name: "Local campaign",
          end: 1800000000,
        },
      ]),
    );
    localStorage.setItem(
      "ml-pending:97:0x" + "2".repeat(40),
      "tx:0x" + "b".repeat(64),
    );
  });
  await Promise.all([
    page.waitForEvent("load"),
    page.evaluate(() => window.ethereum.accountsChanged([])),
  ]);
  assert.equal(await beneficiary.inputValue(), "0x" + "2".repeat(40));
  await page.getByText("Connect wallet").click();
  await page.getByText("Local campaign").waitFor();
  assert.equal(await page.getByText("Check pending transaction").count(), 0);
  await page
    .getByRole("button", { name: "Remove local link for Local campaign" })
    .click();
  await page.getByText(/Removed local link/).waitFor();
  await page.evaluate(() => {
    localStorage.setItem(
      "ml-pending:97:0x" + "1".repeat(40),
      "tx:0x" + "c".repeat(64),
    );
  });
  await page.getByText("Refresh state").click();
  await page.getByText("Check pending transaction").waitFor();
  await page.reload();
  await page.evaluate(() => {
    const orig = window.ethereum.request;
    window.ethereum.request = async (a) =>
      a.method === "eth_getTransactionReceipt" ? null : orig(a);
  });
  await page.getByText("Connect wallet").click();
  await page.getByText("Check pending transaction").click();
  await page.getByText(/Was this transaction dropped/).click();
  await page.getByText(/clear reminder/).click();
  await page.getByText("Connect wallet").waitFor();
  assert.equal(await page.evaluate(() => window.writes.length), 0);
  console.log(
    "Roster review, account isolation, saved link removal and missing receipt recovery passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
