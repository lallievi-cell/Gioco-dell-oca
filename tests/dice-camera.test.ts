import test from 'node:test';
import assert from 'node:assert/strict';
import {diceCameraPose,blendDiceCamera,requiredDiceHalfHeight} from '../src/ui/dice-camera.ts';
const spread=[{x:-2.3,y:.82,z:1.6},{x:2.3,y:1.05,z:-1.6},{x:0,y:2,z:0}];
test('grip and reduced motion stay fixed; final framing is tighter for nearby dice',()=>{
 const points=[{x:1,y:.82,z:.3}],a=.7,wide=diceCameraPose(points,0,a),end=diceCameraPose(points,1,a);
 assert.deepEqual(diceCameraPose(points,.04,a),wide);assert.deepEqual(diceCameraPose(points,1,a,true),wide);assert.ok(end.halfH<wide.halfH&&end.x>0&&end.pitch>wide.pitch);
});
test('all rotating dice fit during tracking and final reveal in portrait and landscape',()=>{
 for(const a of [.35,.65,1,2.4]){let last=diceCameraPose(spread,0,a);for(let i=1;i<=100;i++){const points=spread.map((q,j)=>({...q,x:q.x*Math.cos(i*.12+j),z:q.z*Math.sin(i*.07+j)})),target=diceCameraPose(points,i/100,a);last=blendDiceCamera(last,target,points,a,1/60);assert.ok(last.halfH>=requiredDiceHalfHeight(points,last,a)-1e-10);}}
});
test('separated dice force the shot to widen rather than crop a result',()=>{
 const a=.5,t=diceCameraPose(spread,1,a),s=diceCameraPose([{x:0,y:.82,z:0}],1,a);assert.ok(t.halfH>s.halfH);
});

test('one-die result uses more of the screen without compromising fit',()=>{for(const aspect of [.45,.65,1,2.4]){const one=[{x:0,y:.86,z:0}],wide=diceCameraPose(one,0,aspect),result=diceCameraPose(one,1,aspect);assert.ok(result.halfH<=wide.halfH*.75);assert.ok(result.halfH>=requiredDiceHalfHeight(one,result,aspect));}});
