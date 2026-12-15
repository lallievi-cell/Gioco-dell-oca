// Simulation wrapper around the live pure extra-offer generator.
import {extraStock} from '../src/engine/shop.ts';
export function extraOffer(run,guided=false){if(!run.shop)return run;return {...run,shop:extraStock(run.shop,run.seed,run.round,run.feathers,run.retired,guided)};}
