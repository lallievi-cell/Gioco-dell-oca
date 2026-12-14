import {test} from 'node:test';
import assert from 'node:assert/strict';
import {screenTransition} from '../src/ui/screen-transition.ts';
import type {ScreenSnapshot} from '../src/ui/screen-transition.ts';
const base:ScreenSnapshot={screen:'board',overlay:'none',page:'',tab:''};
test('real screen transitions distinguish entry, book pages, and immediate returns',()=>{
 const market={...base,screen:'market',tab:'feathers'} as const,book={...base,overlay:'book',page:'1'} as const;
 assert.equal(screenTransition(base,market),'market-enter');
 assert.equal(screenTransition(base,book),'book-open');
 assert.equal(screenTransition(book,{...book,page:'2'}),'book-page');
 assert.equal(screenTransition(book,base),'board-return');
 assert.equal(screenTransition(market,{...market,overlay:'relic'}),'relic-open');
 assert.equal(screenTransition({...market,overlay:'relic'},market),'market-return');
 assert.equal(screenTransition(market,{...market,tab:'seals'}),'market-category');
});
test('purchases, selection redraws, dice and real chapter turns do not replay screen entries',()=>{
 const market={...base,screen:'market',tab:'feathers'} as const;
 assert.equal(screenTransition(market,market),'none');
 assert.equal(screenTransition(base,base),'none');
 assert.equal(screenTransition(market,base),'none');
 assert.equal(screenTransition(market,{...market,tab:'forge'}),'none');
 assert.equal(screenTransition(base,{...base,overlay:'dice'}),'none');
 assert.equal(screenTransition({...base,overlay:'dice'},base),'none');
 assert.equal(screenTransition({...base,overlay:'book',page:'1'},{...base,overlay:'book',page:'1'}),'none');
});

test('terminal screen enters once, not when reopening its details',()=>{const ending={...base,screen:'ending'} as const;assert.equal(screenTransition(base,ending),'ending-enter');assert.equal(screenTransition(ending,ending),'none');});

import {mayRetainBoard} from '../src/ui/screen-transition.ts';
test('informational folios distinguish new entry and actual page changes without replay on identical redraw',()=>{
 const route={...base,overlay:'folio',page:'route:6'} as const,other={...route,page:'route:7'};
 assert.equal(screenTransition(base,route),'folio-open');assert.equal(screenTransition(route,other),'folio-page');assert.equal(screenTransition(route,route),'none');assert.equal(screenTransition(other,base),'board-return');
 assert.ok(mayRetainBoard(base,route));assert.ok(mayRetainBoard(route,other));assert.ok(mayRetainBoard(other,base));
 assert.equal(mayRetainBoard(base,base),false);assert.equal(mayRetainBoard(route,{...base,overlay:'dice'}),false);assert.equal(mayRetainBoard(route,{...base,screen:'market'}),false);assert.equal(mayRetainBoard(route,{...base,overlay:'other'}),false);
});
