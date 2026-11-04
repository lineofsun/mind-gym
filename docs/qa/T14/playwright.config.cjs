const {createRequire} = require('node:module');
const {resolve} = require('node:path');
const web = resolve(__dirname, '../../../web');
const {defineConfig, devices} = createRequire(resolve(web, 'package.json'))('@playwright/test');
const baseURL = 'http://127.0.0.1:3714';
module.exports = defineConfig({
  testDir: resolve(__dirname, 'e2e'),
  outputDir: resolve(__dirname, 'e2e-results'),
  fullyParallel:false, workers:1, retries:0, timeout:240000,
  expect:{timeout:30000}, reporter:[['list']],
  use:{baseURL,trace:'retain-on-failure',screenshot:'only-on-failure',launchOptions:{args:['--use-angle=d3d11','--enable-webgl','--ignore-gpu-blocklist']}},
  projects:[
    {name:'desktop-chromium',use:{...devices['Desktop Chrome'],viewport:{width:1440,height:900}}},
    {name:'mobile-chromium',use:{...devices['Pixel 7'],viewport:{width:375,height:812},deviceScaleFactor:1}},
  ],
  webServer:{command:'pnpm dev --hostname 127.0.0.1 --port 3714',cwd:web,url:baseURL,reuseExistingServer:false,timeout:120000,env:{NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_API_MODE:'mock'}},
});
