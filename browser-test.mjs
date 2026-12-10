import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from './.test-tools/node_modules/playwright/index.mjs';

const server = createServer(async (req,res) => {
  const name = req.url === '/' ? 'index.html' : req.url.slice(1);
  const type = {'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html',
    '.mp4':'video/mp4','.mp3':'audio/mpeg','.png':'image/png','.json':'application/json','.css':'text/css'}[extname(name)];
  if (!type || !/^[a-z0-9.-]+$/.test(name)) return res.writeHead(404).end();
  res.setHeader('content-type',type);
  try { res.end(await readFile(name)); } catch { res.writeHead(404).end(); }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const page = await browser.newPage({viewport:{width:375,height:740},hasTouch:true,locale:'de-DE'});
  const errors = [];
  const url = 'http://127.0.0.1:' + server.address().port;
  page.setDefaultTimeout(4000);
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('request',req=>{if (new URL(req.url()).origin !== url) errors.push(req.url());});
  await page.clock.install({time:new Date(2026,0,5,11)});
  await page.clock.pauseAt(new Date(2026,0,5,12));
  await page.addInitScript(()=>{
    window.prompts = [];
    window.AudioContext = undefined;
    Object.defineProperty(window,'speechSynthesis',{value:{
      speak(s) { prompts.push(s.text); s.onend(); }, cancel() {}
    }});
    window.SpeechRecognition = class {
      start(){ if (window.active) throw Error('parallel'); window.active=this; }
      abort(){ this.aborted=true; }
    };
    window.sayWord = word=>active.onresult({results:[[{transcript:word}]]});
    window.endMic = ()=>{const mic=active; window.active=null; mic.onend();};
  });
  const click = id=>page.locator('#'+id).tap();
  const value = id=>page.locator('#'+id).textContent();
  const jump = async ms=>{await page.clock.fastForward(ms); await page.clock.runFor(20);};
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector('#offline').textContent.includes('bereit'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('pain');
  assert(await page.isDisabled('#start'));
  assert.match(await value('reason'),/Beschwerden/);
  await click('pain');
  await click('clear');
  assert.match(await value('plan'),/Kniebeuge.*Liegestütz.*Gesäßbrücke.*Unterarmstütz/);
  await click('start');
  await jump(3000);
  await jump(30000);
  await jump(60000);
  await click('next');
  assert.equal(await value('exercise'),'Kniebeuge');
  await click('stop');
  await click('clear');
  await click('voice');
  await click('start');
  assert.equal(await value('clock'),'0:03');
  await jump(2000);
  assert.equal(await value('clock'),'0:01');
  await jump(1000);
  assert.equal(await value('clock'),'0:40');
  await jump(10000);
  await click('pause');
  await jump(200000);
  assert.equal(await value('clock'),'0:30');
  await click('pause');
  await jump(30000);
  assert.equal(await value('clock'),'1:00');
  await jump(59000);
  assert.equal(await value('clock'),'0:01');
  assert(!await page.evaluate(()=>!!window.active));
  await jump(1000);
  assert(await page.isVisible('#next'));
  await page.evaluate(()=>endMic());
  await jump(61000);
  await jump(61000);
  assert.equal(await page.evaluate(()=>prompts.filter(p=>p.startsWith('Sage Weiter')).length),1);
  await page.evaluate(()=>sayWord('Weiter.'));
  assert(await page.evaluate(()=>active.aborted));
  assert(await page.isVisible('#next'));
  await page.evaluate(()=>endMic());
  assert.equal(await value('exercise'),'Armkreisen');
  assert(!await page.evaluate(()=>!!window.active));
  assert.equal(await value('clock'),'0:03');
  await jump(3000);
  assert.equal(await value('clock'),'0:20');
  await jump(20000);
  await jump(60000);
  await click('next');
  await page.evaluate(()=>endMic());
  await jump(3000);
  assert.equal(await value('clock'),'0:40');
  await jump(40000);
  await page.evaluate(()=>{sayWord('elf'); sayWord('sieben'); sayWord('acht'); endMic();});
  assert.match(await value('stats'),/1 Einheit.*7.0/);
  await page.fill('#weight','78.5');
  await page.locator('#measure button').tap();
  await page.reload();
  assert.match(await value('history'),/78.5 kg/);
  await page.context().setOffline(true);
  await page.reload();
  assert.match(await value('stats'),/1 Einheit/);
  await page.evaluate(async () => {
    const audio = new OfflineAudioContext(1,24000,24000);
    const buffer = await audio.decodeAudioData(await (await fetch('./trainer.mp3')).arrayBuffer());
    if (buffer.duration < 19.14) throw Error('Ansagen unvollständig');
    for (const move of ["squat","press","lunge","bridge","plank","side","heel","circle","hips","twist","hug","quad"]) {
      const file = await (await fetch('./' + move + '.mp4')).blob();
      if (file.size < 10000) throw Error(move);
      const video = document.createElement('video');
      if (!video.canPlayType('video/mp4; codecs="avc1.42E01E"')) continue;
      video.src = URL.createObjectURL(file);
      await new Promise((resolve,reject) => {
        video.onloadeddata = resolve;
        video.onerror = () => reject(Error(move));
      });
      if (video.duration < 2 || video.videoWidth !== 512) throw Error(move);
    }
  });
  await click('start');
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await value('pause'),'Fortsetzen');
  await jump(180000);
  assert.equal(await value('clock'),'0:03');
  await page.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await click('stop');
  await page.evaluate(()=>{ Storage.prototype.setItem = ()=>{throw Error('quota');}; });
  await page.fill('#waist','88');
  await page.locator('#measure button').tap();
  assert.match(await value('feedback'),/nicht gespeichert/);
  assert.doesNotMatch(await value('history'),/88 cm/);
  await page.reload();
  await page.evaluate(()=>localStorage.setItem('bodycoach-v1','{"logs":"<img src=x>"}'));
  await page.reload();
  assert.match(await value('error'),/nicht lesbar/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('bodycoach-v1')),'{"logs":"<img src=x>"}');
  await page.goto(url + '/#morgen');
  assert.equal(await page.locator('#moveSelect option').count(),12);
  assert.equal(await page.locator('#previewWeek option').count(),26);
  for (let week=1;week<=26;week++) {
    await page.selectOption('#previewWeek',String(week));
    assert.equal(await page.locator('#weekPlan summary').count(),7);
  }
  await page.locator('#weekPlan details').first().locator('summary').click();
  await page.locator('#weekPlan button').first().click();
  assert.equal(await page.inputValue('#moveSelect'),'heel');
  await click('voice');
  const before = await page.evaluate(()=>window.prompts.length);
  await click('morningStart');
  for (let i=0;i<5;i++) {
    assert.equal(await value('clock'),'0:03');
    await jump(3000);
    assert.equal(await value('clock'),'0:57');
    assert(!await page.evaluate(()=>!!window.active));
    await jump(57000);
  }
  assert.match(await value('morningInfo'),/abgeschlossen/);
  assert.equal(await page.evaluate(()=>window.prompts.length),before);
  assert(!await page.isVisible('#scores'));
  const real = await browser.newPage();
  real.on('pageerror',error=>errors.push(String(error)));
  await real.addInitScript(()=>{
    window.clips = [];
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.clips.push(args);
      return play.apply(this,args);
    };
  });
  await real.goto(url);
  await real.click('#preview');
  await real.waitForFunction(()=>window.clips.length === 1,null,{timeout:5000});
  assert.equal(await real.evaluate(()=>window.clips[0][1]),11.4096);
  await real.close();
  assert.deepEqual(errors,[]);
  console.log('Touch, timers, voice, storage, offline and security checks passed');
} finally {
  await browser?.close();
  server.close();
}
