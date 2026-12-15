/** Original engraved control symbols. Functional glyphs use vectors for small
 * displays; illustrated cards, portraits, medals and material textures remain
 * the existing raster art. No external font, SVG IDs or image requests. */
const icons={
 book:'<path fill="currentColor" opacity=".22" stroke="none" d="M3 5q5-2 9 2 4-4 9-2v14q-5-2-9 2-4-4-9-2Z"/><path d="M3 5q5-2 9 2 4-4 9-2v14q-5-2-9 2-4-4-9-2Zm9 2v14M6 9l3 1m-3 3 3 1m6-4 3-1m-3 5 3-1"/>',
 help:'<path fill="currentColor" opacity=".18" stroke="none" d="M12 2 21 7v10l-9 5-9-5V7Z"/><path d="M12 2 21 7v10l-9 5-9-5V7ZM9 8a3.2 3.2 0 1 1 4.3 4.1c-1.3.8-1.3 1.4-1.3 2.4"/><circle cx="12" cy="18" r=".8" fill="currentColor"/>',
 menu:'<path d="M7 5h14M7 12h14M7 19h14"/><path fill="currentColor" stroke="none" d="m3 2 3 3-3 3-3-3Zm0 7 3 3-3 3-3-3Zm0 7 3 3-3 3-3-3Z"/>',
 explore:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/><path fill="currentColor" opacity=".22" d="m12 6 6 6-6 6-6-6Z"/><path d="m12 9 3 3-3 3-3-3Z"/>',
 return:'<path d="M10 4 3 11l7 7v-5h8v6h3v-8a3 3 0 0 0-3-3h-8Z" fill="currentColor" fill-opacity=".18"/>',
 atlas:'<path fill="currentColor" fill-opacity=".17" d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Z"/><path d="M9 3v16m6-14v16M5 9l2 4 4-3 3 4 4-4"/><circle cx="18" cy="10" r="1" fill="currentColor"/>',
 focus:'<path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="7" fill="currentColor" fill-opacity=".15"/><path fill="currentColor" d="m12 7 3 5-3 5-3-5Z"/>',
 cinema:'<path fill="currentColor" fill-opacity=".17" d="M3 7h18v13H3Z"/><path d="m3 7-1-4 18-2 1 4ZM7 3l3 3m5-4 3 3"/><path fill="currentColor" stroke="none" d="m10 10 6 4-6 4Z"/>',
 feather:'<path fill="currentColor" fill-opacity=".23" d="M5 18C2 11 11 2 21 3c0 10-7 17-16 15Z"/><path d="M3 22 17 7m-5 5-1-5m5 1-1-3M8 16l-1-4m6 0 5 1m-9 3 4 1"/>',
 score:'<path d="M12 2v3M5 5l2 2m10 0 2-2M3 12h3m12 0h3"/><path fill="currentColor" fill-opacity=".22" d="m12 5 2 4 5 1-3.5 3.5.8 5-4.3-2.4-4.3 2.4.8-5L5 10l5-1Z"/><path d="M12 9v5"/>',
 turns:'<path fill="currentColor" fill-opacity=".17" d="M6 3h12v4l-6 5 6 5v4H6v-4l6-5-6-5Z"/><path d="M4 3h16M4 21h16"/><path fill="currentColor" stroke="none" d="m8 18 4-3 4 3v1H8Z"/>',
 coins:'<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".22"/><circle cx="12" cy="12" r="6"/><path d="M10 8v8h4m-6-4h5M12 3v1m0 16v1M3 12h1m16 0h1"/>',
 roll:'<path fill="currentColor" fill-opacity=".20" d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="m3 7 9 5 9-5m-9 5v10"/><path fill="currentColor" stroke="none" d="M10 7a1 1 0 1 0 2 0 1 1 0 0 0-2 0M6 12a1 1 0 1 0 2 0 1 1 0 0 0-2 0m3 5a1 1 0 1 0 2 0 1 1 0 0 0-2 0m6-3a1 1 0 1 0 2 0 1 1 0 0 0-2 0"/>',
 blow:'<path d="M2 8h13a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 1-2.5 2.5M4 17h7a2 2 0 1 1-2 2"/><path fill="currentColor" stroke="none" d="m2 3 2 2-2 2-2-2Zm20 14 2 2-2 2-2-2Z"/>',
 map:'<path fill="currentColor" fill-opacity=".18" d="M3 5q9-4 18 0v15q-9-4-18 0Z"/><path d="M12 5v15M5 9q6-3 12 0t-2 6h-3"/><circle cx="8" cy="15" r="2" fill="currentColor" fill-opacity=".35"/>',
 odds:'<path d="M3 3v18h18"/><path fill="currentColor" fill-opacity=".27" d="M6 16h3v2H6Zm5-8h3v10h-3Zm5 4h3v6h-3Z"/><path d="m6 10 6-6 6 4"/>',
 seal:'<path fill="currentColor" fill-opacity=".25" d="m12 2 3 2 4 1 1 4 2 3-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-3 1-4 4-1Z"/><path d="m12 6 5 6-5 6-5-6Z"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 talisman:'<path d="M12 2v4M9 4h6"/><path fill="currentColor" fill-opacity=".24" d="m12 6 7 7-7 9-7-9Z"/><path d="m12 9 3 4-3 5-3-5Z"/>',
 forge:'<path fill="currentColor" fill-opacity=".22" d="M2 8h20l-5 5h-3v4h4v3H6v-3h4v-4H7Z"/><path d="m6 2 2 4m4-5v4m6-3-2 4"/>',
 journey:'<path fill="currentColor" fill-opacity=".18" d="M12 2 4 7l8 5 8-5Z"/><path d="M12 12v9m-5-3 5 3 5-3M4 7v4m16-4v4"/><circle cx="12" cy="7" r="1" fill="currentColor"/>',
 challenge:'<path fill="currentColor" fill-opacity=".2" d="M7 3h10v7a5 5 0 0 1-10 0Z"/><path d="M7 5H3v3a5 5 0 0 0 4 5m10-8h4v3a5 5 0 0 1-4 5m-5 2v5m-5 1h10"/><path d="m12 6 .8 1.6 1.8.2-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.2Z" fill="currentColor" stroke="none"/>',
 calendar:'<path fill="currentColor" fill-opacity=".16" d="M4 5h16v16H4Z"/><path d="M4 9h16M8 3v4m8-4v4"/><path fill="currentColor" d="m12 11 1.5 3 3.3.5-2.4 2.3.6 3.2-3-1.5-3 1.5.6-3.2-2.4-2.3 3.3-.5Z" stroke="none"/>',
 refresh:'<path d="M20 9a8 8 0 0 0-14-4L3 8m0-5v5h5m-4 7a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/><path fill="currentColor" opacity=".18" d="m12 8 4 4-4 4-4-4Z"/>',
 endless:'<path d="M12 12C8 5 3 5 3 12s5 7 9 0 9-7 9 0-5 7-9 0Z" fill="currentColor" fill-opacity=".14"/><path d="M12 3v2m0 14v2"/>',
 guide:'<path fill="currentColor" fill-opacity=".16" d="M5 3h14v18H5Z"/><path d="M8 3v18m3-14h5m-5 4h5m-5 4h3"/><path d="m17 16 2 2 3-4" stroke-width="1.8"/>',
 compass:'<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".13"/><path d="m16 7-2 7-7 3 3-7Z" fill="currentColor" fill-opacity=".45"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2"/>',
 prev:'<path fill="currentColor" fill-opacity=".2" d="m14 4-8 8 8 8v-5h6V9h-6Z"/>',
 next:'<path fill="currentColor" fill-opacity=".2" d="m10 4 8 8-8 8v-5H4V9h6Z"/>'
} as const;
export type InterfaceSymbol=keyof typeof icons;
export const INTERFACE_SYMBOLS=Object.freeze(Object.keys(icons) as InterfaceSymbol[]);
export function interfaceGlyph(key:string){
 const name=Object.hasOwn(icons,key)?key as InterfaceSymbol:'book';
 return '<svg class="hud-glyph engraved-glyph" data-ui-symbol="'+name+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+icons[name]+'</svg>';
}
