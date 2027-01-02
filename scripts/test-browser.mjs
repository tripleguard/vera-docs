import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from './preview.mjs';
import { sections } from './site-data.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const platformPaths=process.platform==='win32' ? [
  join(process.env.PROGRAMFILES || 'C:/Program Files','Google/Chrome/Application/chrome.exe'),
  join(process.env['PROGRAMFILES(X86)'] || 'C:/Program Files (x86)','Microsoft/Edge/Application/msedge.exe'),
] : ['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const browserPath=[process.env.CHROME_PATH,...platformPaths,chromium.executablePath()].filter(Boolean).find(existsSync);
if (!browserPath) throw Error('Set CHROME_PATH to an installed Chrome/Edge/Chromium, or run npx playwright-core install chromium.');
const screenshots = process.argv.includes('--screenshots');
if(screenshots) await mkdir(join(root,'output/playwright'),{recursive:true});
const app=await preview(0);
let browser;
const errors = [], external = new Set(), cases = [];
try {
  browser=await chromium.launch({executablePath:browserPath, headless:true, chromiumSandbox:process.platform==='win32'});
  const watch = async (context) => {
    // Capture the Clipboard call in this isolated page; never overwrite a developer's real clipboard.
    await context.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{ writeText:async text=>{window.__testClipboard=String(text);}, readText:async()=>window.__testClipboard }}));
    context.setDefaultTimeout(9000);context.setDefaultNavigationTimeout(12000);
    context.on('page',p=>{
      p.on('pageerror',err=>errors.push(err.message));
      p.on('console',msg=>{ if(msg.type()==='error')errors.push(msg.text()); });
      p.on('response',resp=>{ if(resp.url().startsWith(app.origin) && resp.status()>=400) errors.push(resp.status()+' '+resp.url()); });
    });
    await context.route('**/*',route=>{
      const url=route.request().url();
      if(url.startsWith(app.origin+'/'))return route.continue();
      external.add(new URL(url).origin);return route.abort();
    });
  };
  for (const width of [1440,390]) {
    const mobile=width<500;
    const context=await browser.newContext({viewport:{width,height:mobile ? 844 : 960}, reducedMotion:'reduce', deviceScaleFactor:1, isMobile:mobile, hasTouch:mobile});
    await watch(context);
    try {
      for (const lang of ['ru','en']) {
        const path=lang==='en' ? '/en.html' : '/';
        console.log('Checking '+lang+' at '+width+'px …');
        const page=await context.newPage();
        await page.goto(app.origin+path,{waitUntil:'load'});
        await page.locator('html.enhanced').waitFor();
        assert.equal(await page.locator('html').getAttribute('lang'),lang);
        assert.equal(await page.locator('h1').count(),1);
        const palette = await page.evaluate(()=>[getComputedStyle(document.documentElement).backgroundColor,getComputedStyle(document.body).backgroundColor,getComputedStyle(document.querySelector('.site-header')).backgroundColor]);
        assert.deepEqual(palette,Array(3).fill('rgb(255, 255, 255)'),'Documentation uses the white reading background across page and navigation');
        assert.deepEqual(await page.locator('.doc-section h2').evaluateAll(nodes=>nodes.map(el=>el.id)),sections);
        assert.equal(await page.locator('.languages [aria-current=page]').getAttribute('lang'),lang);
        assert.equal(await page.locator('.guide-versions').isVisible(),true);
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://docs.agentvera.ru'+path);
        for (const id of ['settings-appearance','settings-about','mini-seated','chat-skills','skills-install','chat-format','chat-system','chat-context','chat-rewind','workspace-search','workspace-office','workspace-excel','workspace-slides','chat-activity','model-adaptive','chat-screen','chat-completion','harness-tests','browser-control','browser-search','browser-time','automation-examples']) {
          assert.equal(await page.locator('#'+id).getAttribute('data-other-anchor'),id);
        }
        if (!mobile) {
          const article = await page.locator('.docs-content').boundingBox();
          const outline = await page.locator('.docs-sidebar').boundingBox();
          assert.ok(outline.x >= article.x + article.width && article.width <= 680);
          assert.ok(await page.locator('.site-header [data-search] input').isVisible());
        }
        const header=page.locator('.site-header');
        const landing='https://agentvera.ru'+(lang==='ru'?'/':'/en/');
        const home=lang==='ru'?'./':'./en.html', repo='https://github.com/tripleguard/Vera';
        assert.equal(await header.locator('.brand').getAttribute('href'),landing);
        assert.equal(await header.locator('.header-docs[aria-current=page]').getAttribute('href'),home);
        assert.equal(await header.locator('.header-cta').getAttribute('href'),landing+'#start');
        const targets=selector=>header.locator(selector).evaluateAll(links=>links.map(a=>a.getAttribute('href')));
        assert.deepEqual(await targets('.top-nav a'),[landing+'#features',landing+'#local',repo]);
        assert.deepEqual(await targets('.mobile-nav a'),[landing+'#features',landing+'#local',landing+'#start',repo,home]);
        assert.equal(await header.locator('.top-nav').isVisible(),!mobile);
        assert.equal(await header.locator('.mobile-menu summary').isVisible(),mobile);
        assert.equal(await header.locator('.header-cta').isVisible(),!mobile);
        assert.equal(await header.evaluate(el=>el.getBoundingClientRect().height),mobile?56:64);
        const issues=await page.evaluate(()=>{
          const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
          const missed=[...document.querySelectorAll('a[href^="#"]')].map(a=>decodeURIComponent(a.hash.slice(1))).filter(id=>!document.getElementById(id));
          return {duplicate:ids.filter((id,i)=>ids.indexOf(id)!==i),missed,overflow:document.documentElement.scrollWidth>innerWidth};
        });
        assert.deepEqual(issues,{duplicate:[],missed:[],overflow:false});
        const imgInfo=await page.locator('.guide-figure img').evaluateAll(async nodes=>Promise.all(nodes.map(async n=>{
          const im=new Image(); im.src=n.currentSrc||n.src; await im.decode();
          return [n.alt,im.naturalWidth===Number(n.getAttribute('width')),im.naturalHeight===Number(n.getAttribute('height')),new URL(im.src).pathname,n.closest('a').href===im.src];
        })));
        assert.ok(imgInfo.length>=6);
        for(const [alt,w,h,p,zoom] of imgInfo){assert.ok(alt&&w&&h&&zoom&&p.startsWith('/assets/guide/'+lang+'/'),p);}
        // Exercise the same keyboard and touch-size search entry points as a reader.
        const input=page.locator('[data-search] input:visible');
        await page.keyboard.press('/');assert.equal(await input.evaluate(e=>document.activeElement===e),true);
        const queries=lang==='ru' ? [['установка','install'],['модель','model'],['микрофон','voice'],['Ollama','model'],['ошибки','troubleshooting'],['устоновка','install'],['микрафон','voice']] :
          [['installation','install'],['model','model'],['microphone','voice'],['Ollama','model'],['errors','troubleshooting'],['instalation','install'],['microhpone','voice']];
        // The new guides must remain discoverable in both locales, including a mistyped keyword.
        queries.push(...(lang==='ru'
          ? [['шрифты','settings-appearance'], ['версия','settings-about'], ['копирование кода','chat-format'], ['яркость','chat-system'], ['/сжать','chat-context'], ['/план','chat-resume'], ['/продолжить','chat-resume'], ['устаревшей','browser-control'], ['откат','chat-rewind'], ['книгу Excel','workspace-excel'], ['презентацию','workspace-slides'], ['сводки новостей','automation-examples'], ['хронология действий','chat-activity'], ['поиск в Google','browser-control'], ['резервный браузер','browser-search'], ['установить навык с GitHub','skills-install'], ['всех чатов','chat-skills'], ['сидячая мини-Вера','mini-seated'], ['наушники','mini-seated'], ['автоматический выбор контекста','model-adaptive'], ['как у модели','model-adaptive'], ['скриншот','chat-screen'], ['посмотреть окно или экран','chat-screen'], ['screen_observe','chat-screen'], ['проверяет завершение задачи','chat-completion'], ['регрессионные тесты харнесса','harness-tests']]
          : [['fonts','settings-appearance'], ['version','settings-about'], ['copying code','chat-format'], ['brightness','chat-system'], ['/compact','chat-context'], ['/plan','chat-resume'], ['/resume','chat-resume'], ['stale reference','browser-control'], ['rewind','chat-rewind'], ['workbok','workspace-excel'], ['presentation','workspace-slides'], ['news briefings','automation-examples'], ['tool activity','chat-activity'], ['Google search','browser-control'], ['browser fallback','browser-search'], ['install a skill from GitHub','skills-install'], ['all chats','chat-skills'], ['seated mini vera','mini-seated'], ['headphones','mini-seated'], ['automatic context sizing','model-adaptive'], ['model default','model-adaptive'], ['screenshot','chat-screen'], ['observe a window','chat-screen'], ['screen_observe','chat-screen'], ['verifies task completion','chat-completion'], ['harness regression tests','harness-tests']]));
        for(const [q,anchor] of queries){
          await input.fill(q);
          const links=page.locator('[role=listbox]:visible [role=option]');
          const hrefs=await links.evaluateAll(xs=>xs.map(a=>a.hash));
          assert.ok(hrefs.slice(0,5).some(h=>h==='#'+anchor||h.startsWith('#'+anchor+'-')),`${lang}/${width}: ${q} => ${hrefs.join(',')}`);
        }
        await input.fill('nomatchxyzq');assert.equal(await page.locator('.search-empty:visible').count(),1);
        await input.press('Escape');assert.equal(await input.getAttribute('aria-expanded'),'false');
        await input.fill('Ollama');
        await input.press('ArrowDown');const active=await input.getAttribute('aria-activedescendant');assert.ok(active);
        const dest=await page.locator('#'+active).getAttribute('href');
        await input.press('Enter');await page.waitForURL(u=>decodeURIComponent(u.hash)===dest);
        await page.waitForFunction(()=>document.activeElement.id===decodeURIComponent(location.hash.slice(1)));
        assert.ok(await page.evaluate(()=>scrollY>0));
        await page.locator('.quick-path a').first().click();await page.waitForURL(u=>u.hash==='#install');
        const code=page.locator('.code-wrap').first();const expected=await code.locator('code').textContent();
        await code.locator('.copy-button').click();await page.waitForFunction(()=>/Copied|Скопировано/.test(document.querySelector('.copy-button').textContent));
        assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n'),expected);
        if(mobile){
          await page.locator('.mobile-toc summary').click();await page.locator('.mobile-toc a[href="#voice"]').click();
          assert.equal(await page.locator('.mobile-toc').getAttribute('open'),null);
          await page.locator('.mobile-menu summary').click();assert.ok(await page.locator('.mobile-nav a').first().isVisible());
          await page.locator('.mobile-menu summary').click();
        } else { await page.locator('.sidebar-nav a[href="#voice"]').click(); }
        await page.waitForFunction(()=>location.hash==='#voice' && document.querySelector('[data-language-switch]').hash==='#voice').catch(async err=>{ throw Error(err.message+' '+JSON.stringify(await page.evaluate(()=>({hash:location.hash,opposite:document.querySelector('[data-language-switch]').hash,targetTop:document.querySelector('#voice').getBoundingClientRect().top,y:scrollY, active:document.querySelector('.sidebar-nav .is-active')?.hash})))); });
        const y=await page.locator('#voice').evaluate(h=>h.getBoundingClientRect().top);
        assert.ok(y>=54&&y<180,'anchor under header or off viewport: '+y);
        await page.waitForFunction(()=>document.querySelector('#reading-progress').style.transform!=='scaleX(0)');
        if(screenshots){
          await page.screenshot({path:join(root,'output/playwright',lang+'-'+width+'-voice.png')});
          await page.evaluate(()=>{history.replaceState(null,'',location.pathname);scrollTo(0,0);});
          await page.mouse.move(1,1);
          await page.waitForFunction(()=>window.scrollY===0 && document.querySelector('.sidebar-nav a.is-active')?.hash==='#overview');
          await page.screenshot({path:join(root,'output/playwright',lang+'-'+width+'-home.png')});
          await page.goto(app.origin+path+'#voice');
        }
        const sw=page.locator('[data-language-switch]');
        await page.waitForFunction(()=>document.querySelector('[data-language-switch]').hash==='#voice');
        await sw.click();await page.waitForURL(u=>u.pathname===(lang==='ru'?'/en.html':'/') && u.hash==='#voice');
        assert.equal(await page.locator('html').getAttribute('lang'),lang==='ru'?'en':'ru');
        // Deep links should keep the newly documented stage when switching languages.
        for (const anchor of ['chat-resume','model-adaptive','chat-screen','chat-completion','harness-tests']) {
          await page.goto(app.origin+path+'#'+anchor);
          await page.waitForFunction(id=>document.querySelector('[data-language-switch]').hash==='#'+id,anchor);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
          if(screenshots && anchor==='chat-resume') await page.screenshot({path:join(root,'output/playwright',lang+'-'+width+'-resume.png')});
          await sw.click();await page.waitForURL(u=>u.pathname===(lang==='ru'?'/en.html':'/') && u.hash==='#'+anchor);
          assert.ok(await page.locator('#'+anchor).isVisible());
        }
        if(mobile){
          await page.locator('.mobile-menu summary').click();
          await page.locator('.mobile-nav [aria-current=page]').click();
          await page.waitForURL(u=>!u.hash);
          const guideSearch=page.locator('.mobile-doc-tools input');
          await guideSearch.click();assert.ok(await guideSearch.evaluate(n=>document.activeElement===n));
        }
        cases.push(`${lang} ${width}px: ${queries.length} search queries, ${imgInfo.length} decoded images, copy, navigation, language`);
        await page.close();
      }
    } finally {await context.close();}
  }
  const compact=await browser.newContext({javaScriptEnabled:false,reducedMotion:'reduce',viewport:{width:320,height:680}});
  await watch(compact);const p=await compact.newPage();
  for(const path of ['/','/en.html','/readme.html']){
    await p.goto(app.origin+path);assert.equal(await p.locator('.doc-section').count(),sections.length);
    assert.ok(!(await p.locator('.docs-search-wrap input').first().isVisible()));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await p.locator('.mobile-toc summary').click();await p.locator('.mobile-toc a[href="#install"]').click();
    assert.equal(new URL(p.url()).hash,'#install');
    assert.ok((await p.locator('#install').innerText()).length>4);
    for (const anchor of ['chat-resume','model-adaptive','chat-screen','chat-completion','harness-tests']) {
      await p.goto(app.origin+path+'#'+anchor);
      assert.ok((await p.locator('#'+anchor).innerText()).length>4);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    }
  }
  await p.goto(app.origin+'/readme.html#'+encodeURIComponent('установка-и-запуск'));
  await p.waitForFunction(()=>{const top=document.getElementById('установка-и-запуск').getBoundingClientRect().top; return top>=0 && top<170;});
  await compact.close();cases.push('320px without JavaScript: both languages and legacy readme URL/fragment readable');
  assert.deepEqual([...external],[],'Rendering the docs should not call external services');
  assert.deepEqual(errors,[],'Browser console or HTTP errors');
  console.log(cases.join('\n')+'\nBrowser checks passed with '+browser.version()+'.');
} finally {await browser?.close(); await app.close();}
