import test from 'node:test';
import assert from 'node:assert/strict';
import {DAWN_BINDING,dawnMarginOrnaments} from '../src/ui/dawn-folio.ts';
test('dawn marginalia are symmetrical and stay off the inner folio',()=>{
 const w=1024,h=832,a=dawnMarginOrnaments(w,h);assert.equal(a.length,22);
 for(const p of a){assert.ok(p.x-p.radius>=0&&p.x+p.radius<=w&&p.y-p.radius>=70&&p.y+p.radius<=h-70);assert.ok(p.x+p.radius<=35||p.x-p.radius>=w-35);assert.ok(a.some(q=>q.x===w-p.x&&q.y===p.y&&q.kind===p.kind));}
 for(const c of Object.values(DAWN_BINDING))assert.ok(Number.isInteger(c)&&c>=0&&c<=0xffffff);
});
