// Simulation-only variants. Never imported by the live engine or browser.
import {stock} from '../src/engine/shop.ts';
import {seedRng,bounded} from '../src/engine/rng.ts';
import {FEATHERS,feather} from '../src/engine/content.ts';
import {buildGuide} from '../src/ui/build-guide.ts';
export function extraOffer(run,guided=false){
 const shop=run.shop;if(!shop)return run;
 const excluded=[...run.feathers,...run.retired,...shop.feathers];
 const rng=seedRng(run.seed,'extra-shop-v1:'+run.round+':'+shop.rerolls);
 const sample=stock(rng,excluded,[]),random=sample.shop.feathers[0];if(!random)return run;
 let chosen=random;
 // Keep the sampled rarity fixed, and only steer towards a curated owned partner.
 if(guided){const pool=FEATHERS.filter(f=>f.rarity===feather(random).rarity&&!excluded.includes(f.id)&&buildGuide(run,f.id).related.length>0);if(pool.length)chosen=pool[bounded(sample.state,pool.length).value].id;}
 return {...run,shop:{...shop,feathers:[...shop.feathers,chosen]}};
}
