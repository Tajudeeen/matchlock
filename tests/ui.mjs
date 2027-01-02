import portable from "@sparticuz/chromium";
import { chromium } from "playwright";
import { preview } from "vite";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4181, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME || (await portable.executablePath()),
  args: portable.args,
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  const click = (t) => page.getByText(t, { exact: true }).first().click();
  const see = (t) => page.getByText(t, { exact: false }).first().waitFor();
  const fits = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  for (const [width, url] of [
    [1300, "http://127.0.0.1:4181/"],
    [360, "http://127.0.0.1:4181/"],
    [390, pathToFileURL("offline/Matchlock.html").href],
  ]) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto(url);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await see("Give privately");
    if (width < 810) {
      await page.getByRole("button", { name: "Menu" }).click();
      await page.waitForSelector("#primary-nav a:focus");
      await page.keyboard.press("Escape");
      await page.waitForSelector("#toggle-nav:focus");
    }
    await page.waitForTimeout(950);
    await fits();
    assert.equal(
      await page.locator('.proofStrip a[href$="observer-matrix.log"]').count(),
      1,
    );
    if (!url.startsWith("file:")) {
      assert.match(
        await page.locator(".hero .ghost").getAttribute("href"),
        /^#testnet\/0x[a-f0-9]{64}$/,
      );
    }
    await page.screenshot({
      path: "evidence/home" + width + ".png",
      fullPage: true,
    });
    await click("Compare public and confidential gifts");
    const privacy = page.locator(".visibility");
    for (const [name, count] of [
      ["Donor A", 4],
      ["Sponsor", 3],
      ["Recipient", 4],
      ["Public", 5],
    ]) {
      await privacy.getByRole("button", { name, exact: true }).click();
      assert.equal(
        await privacy.getByText("Encrypted", { exact: true }).count(),
        count,
      );
      await fits();
    }
    await click("Compare public and confidential gifts");
    const slider = page.getByRole("slider", { name: /sample gifts/i });
    await slider.press("End");
    await see("1,500");
    await slider.press("Home");
    assert.deepEqual(await page.locator(".totals strong").allTextContents(), [
      "0",
      "0",
      "500",
    ]);
    await page.evaluate(() => (location.hash = "evidence"));
    await see("Three matching rounds");
    await see("Donor receipts · 3 denied");
    assert.equal(await page.locator(".history[open]").count(), 0);
    for (const [index, count] of [8, 5, 7].entries()) {
      const history = page.locator(".history").nth(index);
      await history.locator("summary").click();
      assert.equal(await history.locator("a:visible").count(), count);
      await fits();
      await history.locator("summary").click();
    }
    const links = await page
      .locator(".timeline a")
      .evaluateAll((nodes) => nodes.map((n) => n.href));
    assert.equal(new Set(links).size, 20);
    assert.equal(links.length, 20);
    assert.ok(
      links.every((link) =>
        /^https:\/\/testnet\.bscscan\.com\/tx\/0x[a-f0-9]{64}$/.test(link),
      ),
    );
    await fits();
    await page.evaluate(() => (location.hash = "home"));
    await page.locator(".hero a[href='#round']").click();
    await see("Make a sample gift");
    await click("How it works · Who pays whom?");
    await see("If donors give 8");
    await fits();
    await click("How it works · Who pays whom?");
    await fits();
    await page.getByLabel("Gift amount").fill("0");
    await click("Review gift");
    await see("above zero");
    await page.getByLabel("Gift amount").fill("150");
    await click("Review gift");
    await page.getByRole("dialog", { name: "Confirm sample gift" }).waitFor();
    await page.keyboard.press("Escape");
    await page.waitForSelector("button:focus");
    assert.match(
      await page.evaluate(() => document.activeElement.innerText),
      /Review gift/,
    );
    await click("Review gift");
    await click("Confirm gift");
    await see("Sample receipt");
    await click("Close sample round");
    await click("Close and calculate");
    await click("Pay recipient · 700");
    await click("Return unused · 150");
    await see("Refund settled");
    await page.reload();
    await see("Payout settled");
    await page.waitForTimeout(900);
    await fits();
    await page.screenshot({
      path: "evidence/settled" + width + ".png",
      fullPage: true,
    });
    await click("Reset example");
    await page.locator("dialog button.wide").click();
    await see("Example restored");
    await click("New sample");
    await page.getByLabel("Round name").fill("School books");
    await page.getByLabel("Sponsor", { exact: true }).fill("Alice");
    await page.getByLabel("Recipient").fill("Local school");
    await page.getByLabel("Matching budget").fill("20");
    await click("Create sample round");
    await see("School books");
    await page.locator('main a[href="#verify"]').click();
    await see("Follow the money");
    await fits();
    await page.evaluate(() => (location.hash = "trial"));
    await see("Organiser feedback");
    await click("Review gift");
    await click("Confirm gift");
    await click("Close sample round");
    await click("Close and calculate");
    await see("Gifts exceeded the sponsor’s budget");
    await click("Pay recipient · 1,200");
    await see("No refund due");
    await see("Round settled");
    await fits();
    await page.getByLabel("Your notes").fill("private trial note");
    assert.equal(
      await page.evaluate(() =>
        JSON.stringify(localStorage).includes("private trial note"),
      ),
      false,
    );
    await page.evaluate(() => (location.hash = "round"));
    await see("School books");
    await page.evaluate(() => {
      const key = "ml-example-v1";
      const round = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(
        key,
        JSON.stringify({ ...round, deadline: Date.now() - 1000 }),
      );
    });
    await page.reload();
    await see("No donations were received");
    assert.equal(await page.getByLabel("Gift amount").count(), 0);
    assert.equal(await page.getByText("Pay recipient · 0").count(), 0);
    await click("Return unused · 20");
    await see("Round settled");
    await page.locator('footer a[href="#privacy"]').click();
    await page.getByRole("heading", { name: "Privacy notice" }).waitFor();
    await fits();
    await page.locator('footer a[href="#terms"]').click();
    await page.getByRole("heading", { name: "Terms of use" }).waitFor();
    await page.waitForFunction(() => document.title.startsWith("Terms of use"));
    await fits();
    await page.locator('header a[href="#testnet"]').click();
    await page.waitForURL(/#testnet$/);
    await page
      .locator('header a[href="#testnet"]')
      .waitFor({ state: "detached" });
    assert.equal(await page.locator('header a[href="#testnet"]').count(), 0);
    assert.equal(
      await page
        .locator('footer a[href="https://github.com/Tajudeeen/matchlock"]')
        .count(),
      1,
    );
    if (url.startsWith("file:")) await see("Offline walkthrough");
    else {
      await see("Campaign dashboard");
      await page.getByRole("link", { name: /View campaign/ }).waitFor();
      await fits();
      assert.equal(await page.locator(".campaignDraft").count(), 0);
      await page.getByRole("button", { name: "Start a campaign" }).click();
      await see("Only invited wallets can give");
      await page.waitForSelector(".campaignScope:focus");
      assert.equal(await page.locator(".openCampaign").count(), 0);
      assert.ok(await page.getByLabel("Recipient address").isEditable());
      assert.ok(
        await page
          .getByRole("button", { name: "Review campaign", exact: true })
          .isDisabled(),
      );
      await click("How it works · Wallets, tokens and payments");
      await see("Gas is the fee");
      await fits();
      await click("How it works · Wallets, tokens and payments");
      const recipient = page.getByLabel("Recipient address");
      await recipient.fill("0x" + "2".repeat(40));
      await page.getByLabel("Funding window").fill("12");
      await page.locator('footer a[href="#evidence"]').click();
      await page.waitForURL(/#evidence$/);
      await see("Three matching rounds");
      await page.goBack();
      await see("Draft restored");
      assert.equal(await recipient.inputValue(), "0x" + "2".repeat(40));
      await page.reload();
      await see("Draft restored");
      assert.equal(await page.getByLabel("Funding window").inputValue(), "12");
      await click("Clear draft");
      assert.equal(await recipient.inputValue(), "");
      assert.equal(await page.getByLabel("Funding window").inputValue(), "15");
      const deployment = page.getByLabel("Paste campaign link");
      await page
        .getByRole("button", { name: "Open a campaign", exact: true })
        .click();
      assert.ok(
        await deployment.evaluate((el) => document.activeElement === el),
      );
      await deployment.fill("bad link");
      await click("Open campaign →");
      assert.ok(await deployment.evaluate((el) => !el.validity.valid));
      await page.route(
        /^https:\/\/(bsc-testnet-rpc\.publicnode\.com|data-seed-prebsc-1-s1\.bnbchain\.org:8545)\//,
        (route) =>
          route.fulfill({
            contentType: "application/json",
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: route.request().postDataJSON().id,
              result:
                route.request().postDataJSON().method === "eth_chainId"
                  ? "0x61"
                  : null,
            }),
          }),
      );
      const id = "0x" + "a".repeat(64);
      await deployment.fill(page.url() + "/" + id);
      await click("Open campaign →");
      await see("Campaign workspace");
      await see("This link could not be verified");
      assert.equal(await page.locator(".walletPanel").count(), 0);
      await fits();
      assert.equal(await page.getByText("Launch app").count(), 0);
      await click("All campaigns");
      await see("Campaign dashboard");
      await page.getByRole("link", { name: /View campaign/ }).waitFor();
      await click("Connect wallet");
      await see("Open this page in your wallet’s browser");
    }
    await page.evaluate(() => {
      localStorage.setItem("ml-example-v1", "{}");
      location.hash = "round";
    });
    await page.reload();
    await see("Saved sample was unreadable");
    await see("Open Library Fund");
    await fits();
    console.log(width, "passed");
  }
  assert.deepEqual(errors, []);
  // A broken lazy import must preserve the campaign URL and a way back.
  const recovery = await browser.newPage({
    viewport: { width: 360, height: 800 },
  });
  recovery.setDefaultTimeout(12000);
  await recovery.addInitScript(() => {
    window.walletCalls = [];
    window.ethereum = {
      request: async ({ method }) => {
        window.walletCalls.push(method);
        throw Error("Unexpected wallet request");
      },
    };
  });
  const base = "http://127.0.0.1:4181/#testnet/";
  await recovery.route("**/Lab-*.js", (route) => route.abort());
  await recovery.goto(base + "bad-link");
  await recovery.getByRole("button", { name: "Reload workspace" }).waitFor();
  assert.equal(await recovery.locator('main a[href="#round"]').count(), 1);
  await recovery.unroute("**/Lab-*.js");
  await recovery.getByRole("button", { name: "Reload workspace" }).click();
  await recovery.getByText(/Invalid campaign link/).waitFor();
  assert.equal(recovery.url(), base + "bad-link");
  assert.equal(await recovery.locator(".walletPanel").count(), 0);
  const id = "0x" + "a".repeat(64);
  await recovery.goto(base + id + "/extra");
  await recovery.getByText(/Invalid campaign link/).waitFor();
  assert.equal(await recovery.locator(".walletPanel").count(), 0);
  await recovery.route(
    /^https:\/\/(bsc-testnet-rpc\.publicnode\.com|data-seed-prebsc-1-s1\.bnbchain\.org:8545)\//,
    (route) => route.fulfill({ status: 503, body: "unavailable" }),
  );
  await recovery.goto(base + id);
  await recovery.getByText(/test network did not return/).waitFor();
  assert.equal(await recovery.locator(".walletPanel").count(), 0);
  assert.deepEqual(await recovery.evaluate(() => window.walletCalls), []);
  await recovery.getByText("Enter a different campaign link →").click();
  await recovery.getByLabel("Paste campaign link").waitFor();
  console.log(
    "Dashboard recovery, bad links and RPC outage passed with zero wallet requests.",
  );
} finally {
  await browser.close();
  await server.close();
}
