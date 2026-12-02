import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'.',testMatch:'cw09.spec.mjs',timeout:90000,workers:1,reporter:[['list']],use:{baseURL:'http://localhost:8080/',browserName:'chromium',channel:'chrome'},projects:[{name:'laptop',use:{viewport:{width:1440,height:900}}},{name:'phone',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}]});
