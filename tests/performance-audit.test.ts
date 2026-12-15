import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderAudit} from '../src/ui/performance-audit.ts';
test('cadence separates idle and active motion; CPU is measured separately',()=>{
 const a=new RenderAudit();a.record('idle',0,4);a.record('idle',80,6);a.record('camera',100,8);a.record('camera',116.67,10);a.record('camera',133.34,12);
 const [idle,camera]=a.summary();assert.equal(idle.renderHz,12.5);assert.equal(camera.renderHz,59.9);assert.equal(camera.cpuMeanMs,10);assert.equal(camera.intervalSamples,2);
});
test('gaps, interruptions and bounded rolling windows',()=>{
 const a=new RenderAudit();a.record('journey',0,2);a.record('journey',2000,2);a.interrupt();a.record('journey',2016,2);assert.equal(a.summary()[0].intervalSamples,0);
 for(let i=1;i<=650;i++)a.record('journey',2016+i*20,3);
 assert.equal(a.summary()[0].intervalSamples,600);assert.equal(a.summary()[0].renderHz,50);a.reset();assert.deepEqual(a.summary(),[]);
});
