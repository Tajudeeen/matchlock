import portable from "@sparticuz/chromium";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: await portable.executablePath(),
  args: portable.args,
});
const page = await browser.newPage();
page.on("pageerror", (e) => console.log(e.message));
page.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 220));
});
for (let width of [1300, 390]) {
  await page.setViewportSize({ width, height: 880 });
  await page.goto("http://127.0.0.1:4173/");
  await page.waitForTimeout(1100);
  await page.screenshot({ path: "/tmp/ml" + width + ".png" });
}
await browser.close();
