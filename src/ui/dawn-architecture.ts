/** Alba dorata: all proportions relative to the existing safe scenic clearing radius. */
export const DAWN_GATE={columnX:.265,shaftRadius:.052,shaftBottom:.19,shaftTop:.59,archCenter:.655,archInner:.205,archOuter:.325,archDepth:.115,archStones:11,rosetteY:.975,rosetteRadius:.122,crestDepth:.084,rosetteRays:12,baseWidth:.89,baseDepth:.56,maximumHeight:1.125,footprint:.65} as const;
export function dawnArchStones(){return Array.from({length:DAWN_GATE.archStones},(_,i)=>({start:i*Math.PI/DAWN_GATE.archStones+.012,end:(i+1)*Math.PI/DAWN_GATE.archStones-.012,keystone:i===Math.floor(DAWN_GATE.archStones/2)}));}
export function dawnRosetteRays(){return Array.from({length:DAWN_GATE.rosetteRays},(_,i)=>({angle:i*Math.PI*2/DAWN_GATE.rosetteRays,length:i%2===0?.049:.032}));}
