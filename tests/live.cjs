// Optional network smoke check: actual Hub listing + actual worker, with a
// test-only messaging bridge in place of Chrome's extension transport.
const { chromium } = require('@playwright/test');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  let listener; const storage = {};
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../background.js'),'utf8'), {
    HFPreview: require('../preview.js'), importScripts(){}, fetch, AbortSignal, TextDecoder, URL, URLSearchParams,
    chrome:{storage:{local:{async get(k){return k===null ? {...storage} : {[k]:storage[k]};},async set(v){Object.assign(storage,v);},async remove(keys){for(const k of keys)delete storage[k];}}},runtime:{onMessage:{addListener(fn){listener=fn;}}}}
  });
  const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    await page.exposeFunction('requestPreview', message=>new Promise(resolve=>listener(message,{url:'https://huggingface.co/datasets'},resolve)));
    await page.goto('https://huggingface.co/datasets?search=TinyStories',{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{
      window.chrome={storage:{local:{get(k,cb){cb({enabled:true});}},onChanged:{addListener(){}}},runtime:{sendMessage:window.requestPreview}};
    });
    await page.evaluate(fs.readFileSync(path.resolve(__dirname,'../content.js'),'utf8'));
    const link=page.locator('a[href="/datasets/roneneldan/TinyStories"]').first();
    await link.hover();
    const host=page.locator('#hf-dataset-preview-extension');
    await page.waitForFunction(()=>document.querySelector('#hf-dataset-preview-extension').shadowRoot.textContent.includes('short stories'),{},{timeout:25000});
    assert.match(await host.locator('section').innerText(), /cdla-sharing-1.0/);
    await page.screenshot({path:path.resolve(__dirname,'../test-results/live-huggingface.png')});
    console.log('Live Hugging Face check passed: real listing link, public metadata, revision-pinned README and rendered preview.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
