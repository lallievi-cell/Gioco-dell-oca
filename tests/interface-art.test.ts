import {test} from 'node:test';
import assert from 'node:assert/strict';
import {interfaceGlyph,INTERFACE_SYMBOLS} from '../src/ui/interface-art.ts';
test('all engraved interface symbols are distinct, accessible decorative art without external dependencies',()=>{
 assert.equal(INTERFACE_SYMBOLS.length,28);
 const glyphs=INTERFACE_SYMBOLS.map(interfaceGlyph);assert.equal(new Set(glyphs).size,28);
 for(let i=0;i<glyphs.length;i++){const g=glyphs[i];assert.ok(g.includes('data-ui-symbol="'+INTERFACE_SYMBOLS[i]+'"'));assert.ok(g.includes('viewBox="0 0 24 24"')&&g.includes('aria-hidden="true"')&&g.endsWith('</svg>'));assert.ok(!/https?:|<image|<script|\bid=/.test(g));}
 assert.equal(interfaceGlyph('unknown'),interfaceGlyph('book'));assert.equal(interfaceGlyph('__proto__'),interfaceGlyph('book'));
});

test('new command glyphs are explicit and distinct from older utility symbols',()=>{for(const key of ['journey','challenge','calendar','refresh','endless','guide','compass']){assert.ok(interfaceGlyph(key).includes('data-ui-symbol="'+key+'"'));assert.notEqual(interfaceGlyph(key),interfaceGlyph('book'));}});
