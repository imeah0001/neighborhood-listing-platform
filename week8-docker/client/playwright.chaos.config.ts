import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './chaos',
  workers: 1,
  timeout: 90000,
  use: {
    baseURL: 'http://127.0.0.1:8080',
    browserName: 'chromium',
    viewport: {width:1280,height:900},
    headless: true
  }
});
