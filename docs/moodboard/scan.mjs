import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({headless:true,channel:'msedge'});
try {
 const page = await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto('https://quangcaosangtaovietnam.com/',{waitUntil:'domcontentloaded'});
 await page.screenshot({path:'docs/moodboard/reference.png'});
 await page.evaluate(()=>scrollTo(0,950));
 await page.waitForTimeout(800);
 await page.screenshot({path:'docs/moodboard/reference-details.png'});
 const evidence=await page.evaluate(()=>({url:location.href,headings:[...document.querySelectorAll('h2,h3')].slice(0,10).map(e=>({text:e.textContent.trim(),font:getComputedStyle(e).fontFamily,weight:getComputedStyle(e).fontWeight,color:getComputedStyle(e).color})),colors:[...new Set([...document.querySelectorAll('body *')].flatMap(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor]}))].filter(x=>x!=='rgba(0, 0, 0, 0)').slice(0,60)}));
 await writeFile('docs/moodboard/source.json',JSON.stringify(evidence,null,2));
 console.log(JSON.stringify(evidence));
} finally {await browser.close();}
