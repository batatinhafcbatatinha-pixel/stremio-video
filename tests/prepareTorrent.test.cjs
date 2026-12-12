const { test } = require('node:test');
const assert = require('node:assert/strict');
const prepare = require('../src/withStreamingServer/prepareTorrent');
const base = {serverURL:'http://localhost:11470',infoHash:'a'.repeat(40),fileIdx:0,mediaURL:'http://localhost/video',interval:1};
const response = data => ({ok:true,json:async()=>data});
test('polls until ready, reports progress and releases the lease', async () => {
    let count=0, cancelled=0, notices=[];
    const job=prepare({...base,onProgress:s=>notices.push(s),fetch:async(url,init)=>{
        if(!init.body) return response({format:{duration:600}});
        const body=JSON.parse(init.body);
        if(body.cancel) {cancelled++; return response({});}
        return response({ready:++count===2,downloaded:1,total:10});
    }});
    assert.equal(await job.promise,true);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(count,2); assert.equal(cancelled,1);
    assert.equal(notices.at(-1),null);
});
test('unsupported server without a progress UI falls back to playback', {timeout:1000}, async () => {
    const job=prepare({...base,fetch:async()=>({ok:false,json:async()=>({error:'unsupported'})})});
    assert.equal(await job.promise,true);
});
test('unsupported server lets the user play immediately', async () => {
    let state;
    const job=prepare({...base,onProgress:s=>state=s,fetch:async()=>({ok:false,json:async()=>({error:'unsupported'})})});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(state.error,'unsupported');
    state.playNow();
    assert.equal(await job.promise,true);
});
test('unload cancels preparation and ignores late progress', async () => {
    let calls=0;
    const job=prepare({...base,onProgress:()=>calls++,fetch:async()=>response({ready:false})});
    job.cancel();
    assert.equal(await job.promise,false);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(calls,1);
});
