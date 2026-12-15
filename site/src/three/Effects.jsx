// Finishing touches for stronger devices, downloaded separately so phones skip
// them: soft shading where surfaces meet (ambient occlusion), a gentle glow on
// the brightest highlights, film-like colour, and a soft vignette.

import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

export default function Effects() {
  return (
    <EffectComposer multisampling={4}>
      {/* full resolution: at half resolution the shading shimmered along edges as the camera moved */}
      <N8AO aoRadius={0.45} distanceFalloff={0.6} intensity={1.7} quality="medium" />
      <Bloom mipmapBlur intensity={0.3} luminanceThreshold={0.9} luminanceSmoothing={0.2} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.3} darkness={0.4} />
    </EffectComposer>
  )
}
