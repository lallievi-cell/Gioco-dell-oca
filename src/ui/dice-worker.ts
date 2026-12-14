import {simulateThrow} from './dice-physics.ts';
import type {ThrowGesture} from './throw-gesture.ts';
// No DOM, WebGL or game RNG in this worker.
self.onmessage=(e:MessageEvent<{indices:number[];seed:number;gesture?:ThrowGesture}>)=>{
 try{
  const {indices,seed,gesture}=e.data;
  const sim=simulateThrow(indices,seed,gesture)??simulateThrow(indices,9137,gesture)??simulateThrow(indices,9137);
  self.postMessage(sim?{...sim,offsets:sim.offsets.map(q=>q.toArray())}:null);
 }catch{self.postMessage(null);}
};
