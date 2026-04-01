import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { describe, it, before, after } from "mocha";

describe("Offers Page E2E Test", function () {
   this.timeout(40000); // wait for 40 seconds to fetch data and avoid timeout

   let driver;

   before(async function () {
      const options = new chrome.Options();
      options.addArguments("--no-sandbox", "--disable-dev-shm-usage");
      // options.headless(); // uncomment utk headless
      const remoteUrl = process.env.SELENIUM_REMOTE_URL;
      const builder = new Builder()
         .forBrowser("chrome")
         .setChromeOptions(options);
      driver = remoteUrl
         ? builder.usingServer(remoteUrl).build()
         : builder.build();

      // need to login first
      const APP_URL = process.env.APP_URL || "{import.meta.env.API_BASE}/login";
      await driver.get(APP_URL);

      const emailEl = await driver.wait(
         until.elementLocated(By.id("email")),
         10000
      );
      await emailEl.sendKeys("oliver.skiles@hotmail.com");

      const passEl = await driver.findElement(By.id("password"));
      await passEl.sendKeys("*9umAt39Z$C");

      const btn = await driver.findElement(
         By.xpath("//button[contains(text(), 'Login')]")
      );
      await btn.click();

      await driver.wait(until.urlContains("/dashboard"), 15000);
   });

   after(async function () {
      if (driver) await driver.quit();
   });

   it("should display Offers Dashboard", async function () {
      const offersUrl =
         process.env.APP_URL || "{import.meta.env.API_BASE}/offers";
      await driver.get(offersUrl);

      // wait for the header to load
      const header = await driver.wait(
         until.elementLocated(
            By.xpath("//h1[contains(text(), 'Offers Dashboard')]")
         ),
         15000
      );
      const headerText = await header.getText();
      if (headerText !== "Offers Dashboard")
         throw new Error("Offers Dashboard header not found");
   });

   it("should display KPI boxes", async function () {
      const kpiBox = await driver.wait(
         until.elementLocated(By.xpath("//div[contains(@class, 'p-5')]")),
         10000
      );
      const text = await kpiBox.getText();
      if (!text.includes("Total Value")) throw new Error("KPI box missing");
   });

   it("should display offers table", async function () {
      const tableBody = await driver.wait(
         until.elementLocated(By.css("table tbody")),
         10000
      );

      const rows = await tableBody.findElements(By.css("tr"));
      if (rows.length === 0) throw new Error("No table rows found");
   });
});
