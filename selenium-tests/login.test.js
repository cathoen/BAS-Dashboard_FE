import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { describe, it } from "mocha";

describe("Login Page E2E Test", function() {
   this.timeout(30000); // global timeout untuk suite

   it("should login successfully and redirect to /dashboard", async function() {
      const options = new chrome.Options();
      options.addArguments("--no-sandbox", "--disable-dev-shm-usage");
      // options.headless(); // uncomment untuk headless

      const remoteUrl = process.env.SELENIUM_REMOTE_URL;
      const builder = new Builder().forBrowser("chrome").setChromeOptions(options);
      const driver = remoteUrl ? builder.usingServer(remoteUrl).build() : builder.build();

      // const APP_URL = process.env.APP_URL || { import.meta.env.API_BASE };
      const BASE_URL = import.meta.env.VITE_BASE_URL;
      try {
         await driver.get(BASE_URL);

         // wait for the login page to load
         const emailEl = await driver.wait(until.elementLocated(By.id("email")), 10000);
         await emailEl.sendKeys("oliver.skiles@hotmail.com");

         const passEl = await driver.findElement(By.id("password"));
         await passEl.sendKeys("*9umAt39Z$C");

         const btn = await driver.findElement(By.xpath("//button[contains(text(), 'Login')]"));
         await btn.click();

         // wait for navigate to /dashboard
         await driver.wait(until.urlContains("/dashboard"), 10000);

         console.log("Login test passed");
      } finally {
         await driver.quit();
      }
   });
});
