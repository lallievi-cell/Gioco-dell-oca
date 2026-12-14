/** Presentation classification only, based on the previous and current DOM.
 * Never delay a render, retain a canvas, or replay an entry on a purchase. */
export type ScreenKind='none'|'home'|'board'|'market'|'ending'|'other';
export type OverlayKind='none'|'book'|'relic'|'dice'|'other';
export type ScreenSnapshot=Readonly<{screen:ScreenKind;overlay:OverlayKind;page:string;tab:string}>;
export type ScreenTransition='none'|'market-enter'|'home-enter'|'board-return'|'market-return'|'home-return'|'book-open'|'book-page'|'relic-open'|'market-category'|'ending-enter';
export function screenTransition(before:ScreenSnapshot,after:ScreenSnapshot):ScreenTransition{
 if(after.screen==='ending'&&before.screen!=='ending'&&after.overlay==='none')return 'ending-enter';
 if(after.overlay==='dice'||before.overlay==='dice')return 'none';
 if(after.overlay==='book'){if(before.overlay!=='book')return 'book-open';return before.page!==after.page?'book-page':'none';}
 if(after.overlay==='relic')return before.overlay!=='relic'?'relic-open':'none';
 if(after.overlay!=='none')return 'none';
 if(after.screen==='market'&&before.screen!=='market')return 'market-enter';
 if(after.screen==='home'&&before.screen!=='home'&&before.screen!=='none')return 'home-enter';
 // Returning to a board after shopping is already handled by the real codex sequence.
 if(before.screen!==after.screen)return 'none';
 if(before.overlay==='book'||before.overlay==='relic')return after.screen==='board'?'board-return':after.screen==='market'?'market-return':after.screen==='home'?'home-return':'none';
 if(after.screen==='market'&&before.tab!==after.tab&&after.tab!=='forge')return 'market-category';
 return 'none';
}
