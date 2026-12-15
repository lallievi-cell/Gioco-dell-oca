import type {Material} from '../engine/bag.ts';
/** Dimensionless authored rigid-body parameters, not measured real-world densities.
 * Contact coefficients are multiplied by Cannon's surface material coefficients. */
export type DiePhysics=Readonly<{mass:number;friction:number;restitution:number;linearDamping:number;angularDamping:number}>;
export const DIE_PHYSICS:Readonly<Record<Material,DiePhysics>>={
 wood:{mass:.72,friction:.62,restitution:.54,linearDamping:.29,angularDamping:.32},
 ivory:{mass:1,friction:.57,restitution:.58,linearDamping:.27,angularDamping:.29},
 glass:{mass:1.13,friction:.42,restitution:.68,linearDamping:.25,angularDamping:.27},
 jade:{mass:1.35,friction:.51,restitution:.57,linearDamping:.27,angularDamping:.31},
 brass:{mass:1.80,friction:.52,restitution:.46,linearDamping:.29,angularDamping:.34},
 lead:{mass:2.20,friction:.65,restitution:.33,linearDamping:.34,angularDamping:.39}
};
export const FOLIO_CONTACT={friction:.84,restitution:.56} as const;
export const EDGE_CONTACT={friction:.66,restitution:.50} as const;
export const DEFAULT_DIE_PHYSICS:DiePhysics={mass:1,friction:.48,restitution:.31,linearDamping:.28,angularDamping:.30};
export function diePhysics(material?:Material):DiePhysics{return material&&Object.hasOwn(DIE_PHYSICS,material)?DIE_PHYSICS[material]:DEFAULT_DIE_PHYSICS;}
/** Recordings are sampled at 60 Hz. Preserve more of the actual roll duration;
 * avoid dragging out a rare long simulation or compressing every roll to 1.9s. */
export function atlasPlaybackDuration(frameCount:number){return Math.max(1750,Math.min(3400,(Math.max(1,frameCount)-1)*1000/60*.88));}
