export type Rational=Readonly<{n:bigint;d:bigint}>;
function gcd(a:bigint,b:bigint):bigint {a=a<0n?-a:a;b=b<0n?-b:b;while(b!==0n){[a,b]=[b,a%b];}return a;}
export function rat(n:bigint,d:bigint=1n):Rational {
  if(d===0n)throw new RangeError('zero denominator');
  if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return {n:n/g,d:d/g};
}
export const add=(a:Rational,b:Rational):Rational=>rat(a.n*b.d+b.n*a.d,a.d*b.d);
export const mul=(a:Rational,b:Rational):Rational=>rat(a.n*b.n,a.d*b.d);
export function floor(a:Rational):bigint {const q=a.n/a.d;return a.n<0n&&a.n%a.d!==0n?q-1n:q;}
export const ceil=(a:Rational):bigint=>-floor(rat(-a.n,a.d));
export const nonnegative=(a:Rational):Rational=>a.n<0n?rat(0n):a;
export const encodeRat=(a:Rational):{n:string;d:string}=>({n:a.n.toString(),d:a.d.toString()});
export function decodeRat(a:{n:string;d:string}):Rational {
  if(!/^-?(0|[1-9]\d*)$/.test(a.n)||!/^[1-9]\d*$/.test(a.d))throw new Error('invalid rational');
  return rat(BigInt(a.n),BigInt(a.d));
}
