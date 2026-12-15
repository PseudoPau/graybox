// D087 · shared material/deposition field.
// One scalar process along the route links the cut, the wet riverbed, fibre growth,
// the stream membrane and the paper works. Codex can offset the seed point but
// should not duplicate this rule.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
export const DEPOSIT_PALETTE=[0x275856,0x86b5a6,0xe4bf81,0x657348,0x191c23,0xb85232,0xb69661,0x488b89,0xe9d4af]
// Source at the black cut; peak in the wet bed; thins as the membrane unfurls.
export function depositionAtPos(pos, inputs = {}){
 const rise=smooth((pos-10.9)/.9)
 const fall=1-smooth((pos-15.55)/1.0)
 const base=rise*fall
 const disc=clamp(inputs.disc ?? 0)
 const imprint=Math.abs(clamp(inputs.imprint ?? 0, -1, 1))
 // Keep headroom: the field is a carrier for event changes, never a hard 1 by 11.8.
 return clamp(base*(.72+.20*disc+.08*imprint))
}
export function depositionAtZ(z){return depositionAtPos(-z/14)}
export function depositThickness(pos){return .16+.95*depositionAtPos(pos)}
export function fieldInfo(pos){const d=depositionAtPos(pos);return {d,thickness:depositThickness(pos)}}
