// Benchmark: extraSubtitlesPreview, previous inline implementation vs subtitlesPreview.getPreview.
// Run: node --expose-gc bench/subtitlesPreview.cjs
const repo = require('path').join(__dirname, '..');
const binarySearchUpperBound = require(repo + '/src/withHTMLSubtitles/binarySearchUpperBound');
const { getPreview } = require(repo + '/src/withHTMLSubtitles/subtitlesPreview');
function build(cues){const c={};for(const q of cues){c[q.startTime]=c[q.startTime]||[];c[q.endTime]=c[q.endTime]||[];}
c.times=Object.keys(c).map(t=>parseInt(t,10)).sort((a,b)=>a-b);
for(const q of cues){c[q.startTime].push(q);const s=binarySearchUpperBound(c.times,q.startTime);for(let j=s+1;j<c.times.length;j++){if(q.endTime<=c.times[j])break;c[c.times[j]].push(q);}}
for(const t of c.times)c[t].sort((a,b)=>a.startTime-b.startTime||a.endTime-b.endTime);return c;}
function old(c,cur,iv){const s=cur-iv,e=cur+iv;return Object.values(c).flat().filter(q=>q.startTime>=s&&q.endTime<=e).map(({startTime,endTime,text})=>({startTime,endTime,text,isCurrent:startTime<=cur&&endTime>=cur}));}
let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
function track(n,durMs){const cues=[];const step=durMs/n;for(let i=0;i<n;i++){const st=Math.floor(i*step+rnd()*step*0.3);cues.push({startTime:st,endTime:st+1500+Math.floor(rnd()*3000),text:'Line of dialogue number '+i,top:false});}return build(cues);}
const cases=[['movie 2h, 1500 cues',track(1500,7.2e6)],['dense 3h, 4000 cues',track(4000,1.08e7)]];
const N=2000;
function time(fn,c,dur){const t0=process.hrtime.bigint();let sink=0;for(let i=0;i<N;i++){sink+=fn(c,(i*997)%dur,300000).length;}return [Number(process.hrtime.bigint()-t0)/N/1000,sink];}
for(const [name,c] of cases){const dur=c.times[c.times.length-1];const a=[],b=[];
 for(let r=0;r<7;r++){const [ta,sa]=time(old,c,dur);const [tb,sb]=time(getPreview,c,dur);if(sa!==sb)throw new Error('mismatch');a.push(ta);b.push(tb);}
 const med=x=>x.sort((p,q)=>p-q)[3];
 console.log(`${name}: old ${med(a).toFixed(1)} us/call, new ${med(b).toFixed(1)} us/call, ratio ${(med(a)/med(b)).toFixed(1)}x`);
 // allocation per call
 for(const [label,fn] of [['old',old],['new',getPreview]]){global.gc();const m0=process.memoryUsage().heapUsed;const keep=[];for(let i=0;i<200;i++)keep.push(fn(c,(i*997)%dur,300000));const m1=process.memoryUsage().heapUsed;console.log(`  ${label} retained-result+garbage ~${((m1-m0)/200/1024).toFixed(1)} KiB/call`);}
}
