import { defineConfig } from '@playwright/test';

const port=Number(process.env.PORT??4360);
const baseURL='http://127.0.0.1:'+port;
export default defineConfig({
  testDir:'./tests',
  // Independent test servers should never clear one another's saved traces.
  outputDir:'test-results/'+port,
  timeout:45_000,
  expect:{timeout:4000},
  workers:2,
  reporter:[['list']],
  use:{baseURL,viewport:{width:1440,height:900},reducedMotion:'reduce',trace:'retain-on-failure'},
  projects:[
    {name:'chromium',use:{browserName:'chromium',launchOptions:{executablePath:process.env.CHROME_PATH}}},
    {name:'firefox',testIgnore:/accessibility\.spec\.ts$/,use:{browserName:'firefox'}},
    {name:'webkit',testIgnore:/accessibility\.spec\.ts$/,use:{browserName:'webkit',launchOptions:{executablePath:process.env.WEBKIT_PATH}}},
  ],
  webServer:{
    command:'node scripts/serve.mjs',
    url:baseURL,
    reuseExistingServer:!process.env.CI,
    timeout:15000
  }
});
