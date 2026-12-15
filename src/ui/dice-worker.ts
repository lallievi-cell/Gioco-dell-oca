import {simulateThrow} from './dice-physics.ts';
import type {ThrowGesture} from './throw-gesture.ts';
import type {Material} from '../engine/bag.ts';
// No DOM, WebGL or game RNG in this worker.
self.onmessage=(e:MessageEvent<{indices:number[];seed:number;gesture?:ThrowGesture;materials?:Material[]}>)=>{
 try{
  const {indices,seed,gesture,materials}=e.data;
  let sim=simulateThrow(indices,seed,gesture,materials);
  if(!sim){sim=simulateThrow(indices,9137,gesture);if(sim&&materials)sim.recovery='uniform';}
  if(!sim){const softer=gesture?{...gesture,strength:Math.min(.35,gesture.strength),spin:Math.min(.4,gesture.spin)}:undefined;sim=simulateThrow(indices,9137,softer);if(sim)sim.recovery='neutral';}
  self.postMessage(sim?{...sim,offsets:sim.offsets.map(q=>q.toArray())}:null);
 }catch{self.postMessage(null);}
};
