import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'tests',timeout:60000,
 use:{baseURL:'http://127.0.0.1:5000',viewport:{width:1360,height:820},
 launchOptions:process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}}
});
