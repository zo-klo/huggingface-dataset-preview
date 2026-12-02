const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:true });
  try {
    const page = await browser.newPage({ viewport:{width:1100,height:800} });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://huggingface.co/**', route => route.fulfill({contentType:'text/html',body:`<!doctype html><html lang="en"><title>Dataset preview test</title><style>body{font:16px system-ui;background:#faf9f6;margin:70px;color:#263043}h1{letter-spacing:-.04em}a{display:block;border:1px solid #ddd;border-radius:12px;background:white;padding:24px;margin:20px 0;width:400px;text-decoration:none;color:inherit}small{color:#687183}</style><h1>Discover datasets</h1><p>Hover for a quick look inside.</p><a id="one" href="/datasets/roneneldan/TinyStories">roneneldan / <b>TinyStories</b><br><small>Text generation · English</small></a><a id="two" href="/datasets/org/empty">org / <b>empty</b></a></html>`}));
    await page.goto('https://huggingface.co/datasets');
    await page.evaluate(() => {
      window.requests = [];
      window.onStorage = null;
      window.chrome = {
        storage:{local:{get(key, callback){ callback({enabled:true}); }},onChanged:{addListener(fn){window.onStorage=fn;}}},
        runtime:{async sendMessage(message){
          window.requests.push(message.id);
          if (message.id === 'org/empty') return {data:{description:'',tasks:[],languages:[],licenses:[],sizes:[],keywords:[]}};
          return {data:{description:'Dataset containing synthetically generated (by GPT-3.5 and GPT-4) short stories that only use a small vocabulary.',tasks:['text-generation'],languages:['en'],licenses:['cdla-sharing-1.0'],sizes:['1M<n<10M'],keywords:['synthetic stories']}};
        }}
      };
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../content.js')});
    const host = page.locator('#hf-dataset-preview-extension');
    await page.locator('#one').hover();
    await page.waitForFunction(() => document.querySelector('#hf-dataset-preview-extension').matches(':popover-open'));
    await page.waitForFunction(() => document.querySelector('#hf-dataset-preview-extension').shadowRoot.textContent.includes('short stories'));
    assert.match(await host.locator('section').innerText(), /cdla-sharing-1.0/);
    await page.screenshot({path:path.resolve(__dirname,'../test-results/preview.png')});
    await host.locator('section').hover();
    await page.waitForTimeout(350);
    assert.equal(await host.evaluate(el=>el.matches(':popover-open')),true,'hovercard stays open while reading it');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.equal(await host.evaluate(el=>el.matches(':popover-open')),false);
    await page.locator('#two').focus();
    await page.waitForFunction(() => document.querySelector('#hf-dataset-preview-extension').shadowRoot.textContent.includes('No usable description'));
    assert.match(await host.locator('section').innerText(), /Not documented/);
    await page.evaluate(()=>window.onStorage({enabled:{newValue:false}},'local'));
    await page.waitForTimeout(100);
    assert.equal(await host.evaluate(el=>el.matches(':popover-open')),false);
    await page.locator('#one').hover(); await page.waitForTimeout(700);
    assert.equal(await host.evaluate(el=>el.matches(':popover-open')),false,'disabled stays closed');
    assert.deepEqual(errors, []);
    console.log('Browser checks passed: hover, reading, Escape, keyboard focus, missing metadata, disabled state.');
    // Force compatibility path to exercise behavior on older Chrome versions too.
    await page.reload();
    await page.evaluate(() => {
      delete HTMLButtonElement.prototype.interestForElement;
      window.chrome={storage:{local:{get(k,cb){cb({enabled:true});}},onChanged:{addListener(){}}},runtime:{async sendMessage(){return {error:'Test request failed. Hover again to retry.'};}}};
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../content.js')});
    await page.locator('#one').hover();
    await page.waitForFunction(() => document.querySelector('#hf-dataset-preview-extension').shadowRoot.textContent.includes('Test request failed'));
    await page.keyboard.press('Escape');
    await page.locator('#two').focus();
    await page.waitForFunction(() => document.querySelector('#hf-dataset-preview-extension').matches(':popover-open'));
    console.log('Compatibility path passed: hover, error text, keyboard focus.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
