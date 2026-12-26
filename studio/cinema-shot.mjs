import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = 'shots/studio/cinema';
mkdirSync(out,{recursive:true});
const server = await createServer({server:{host:'127.0.0.1',port:5194},logLevel:'error'});
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({headless:true,args:['--mute-audio','--ignore-gpu-blocklist','--use-angle=metal']});
  if (!process.argv.includes('--shots')) {
    const page = await browser.newPage();
    await page.goto(url+'src/audio.js');
    const states = await page.evaluate(async()=>['calm','chase','win',...Object.keys((await import('/src/score.js')).movements)]);
    const levels = {};
    for (const id of states) {
      const {data,peak,rms,clips} = await page.evaluate(async id=>{
        const {renderOffline} = await import('/src/audio.js');
        const b = await renderOffline('score',id,{seconds:12,sampleRate:24000});
        let sum=0,peak=0,clips=0,data='';
        const a = new Int16Array(b.length*2);
        for(let c=0;c<2;c++) b.getChannelData(c).forEach((x,i)=>{
          peak=Math.max(peak,Math.abs(x)); sum+=x*x; clips+=Math.abs(x)>=1;
          a[i*2+c]=32767*Math.min(1,Math.max(-1,x));
        });
        const bytes = new Uint8Array(a.buffer);
        for(let i=0;i<bytes.length;i+=16384) data+=String.fromCharCode(...bytes.subarray(i,i+16384));
        return {data:btoa(data),peak,rms:20*Math.log10(Math.sqrt(sum/a.length)),clips};
      },id);
      const pcm=Buffer.from(data,'base64'), h=Buffer.alloc(44);
      h.write('RIFF'); h.writeUInt32LE(36+pcm.length,4); h.write('WAVEfmt ',8);
      h.writeUInt32LE(16,16); h.writeUInt16LE(1,20); h.writeUInt16LE(2,22);
      h.writeUInt32LE(24000,24); h.writeUInt32LE(96000,28); h.writeUInt16LE(4,32);
      h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(pcm.length,40);
      writeFileSync(out+'/'+id+'.wav',Buffer.concat([h,pcm]));
      console.log(id,levels[id]={peak,rms,clips});
      if (!peak || clips || rms < -60) throw Error(id);
    }
    writeFileSync(out+'/levels.json',JSON.stringify(levels,null,2)); await page.close();
  }
} finally { await browser?.close(); await server.close(); }
