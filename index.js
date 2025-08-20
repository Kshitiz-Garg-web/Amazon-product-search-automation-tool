import puppeteer from "puppeteer";
import readline from "readline";
import fs from "fs";
import path from "path";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Enter item to search on Amazon -> ", async (searchItem) => {
  rl.close();

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ["--start-maximized"]
  });

  const page = await browser.newPage();

  try {
    await page.goto("https://www.amazon.in", { waitUntil: "domcontentloaded" });

    await page.type("#twotabsearchtextbox", searchItem, { delay: 200 });

    let suggestions = [];
    try {
      await page.waitForSelector(".s-suggestion-container", { timeout: 7000 });
      suggestions = await page.$$(".s-suggestion-container");
    } catch (e) {
      console.log("No suggestions found for -> ", searchItem);
    }

    if (suggestions.length >= 3) {
      await suggestions[2].click();
      await page.waitForNavigation({ waitUntil: "domcontentloaded" });
    } else {
      console.log(`Item "${searchItem}" not found or suggestions too few...`);
      await browser.close();
      return;
    }

    const noResults = await page.evaluate(() => {
      return document.body.innerText.includes("No results for");
    });

    if (noResults) {
      console.log(`No results found for "${searchItem}"`);
      await browser.close();
      return;
    }


    const screenshotPath = path.join("assets", "images");
    if (!fs.existsSync(screenshotPath)) {
      fs.mkdirSync(screenshotPath, { recursive: true });
    }

    await page.screenshot({ path: path.join(screenshotPath, "amazon-search.png"), fullPage: true });
    console.log(`Screenshot saved for "${searchItem}"`)

  } catch (err) {
    console.error("Unexpected error:", err.message);
  } finally {
    setTimeout(async () => {
      await browser.close();
    }, 3000);
  }
});
