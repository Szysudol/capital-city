// The sky: a big dome painted with a smooth gradient (deep blue overhead,
// pale blue at the horizon) and a warm glow around the low sun.
//
// Its horizon colour is exactly the colour of the haze that distant things
// fade into, so the land melts into the sky with no visible line. three.js
// gives the haze its colour in the colour space of wherever it is drawing
// (the screen, or a buffer when the extra effects are on), so the sky picks
// the haze colour the same way every frame; using one fixed value left a faint
// line at the horizon whenever the effects were off (phones).

import { useMemo } from 'react'
import * as THREE from 'three'
import { SCENE } from '../theme'
import { night } from './night'

/** still: the copy used for the glass's reflections. It always shows the day sky (at night the
 *  reflections are simply dimmed), so whenever that snapshot is retaken it looks the same. */
export default function SkyDome({ sun, still = false }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(SCENE.skyTop) },
      mid: { value: new THREE.Color(SCENE.skyMid) },
      horizon: { value: new THREE.Color(SCENE.fog) },
      haze: { value: new THREE.Color(SCENE.fog) },
      glow: { value: new THREE.Color(SCENE.sunGlow) },
      sunDir: { value: sun.clone().normalize() },
      night: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vDir = normalize(world.xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top, mid, horizon, haze, glow, sunDir;
      uniform float night;
      varying vec3 vDir;
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
        col = mix(col, top, smoothstep(0.2, 0.85, h));
        float s = max(dot(d, sunDir), 0.0);
        float low = 1.0 - smoothstep(0.0, 0.45, h);
        col = mix(col, glow, pow(s, 4.0) * 0.45 * low); // warm light around the sun, strongest near the horizon
        col += glow * pow(s, 64.0) * 0.6;               // the sun's halo
        col += mix(vec3(1.0, 0.96, 0.88) * 3.0, vec3(0.92, 0.95, 1.0) * 1.6, night) * smoothstep(0.9993, 0.9997, s); // the sun (the moon at night)
        // stars, only at night and well above the horizon
        vec3 cell = floor(d * 260.0);
        float star = step(0.9965, hash(cell)) * smoothstep(0.08, 0.35, h) * night;
        col += vec3(0.85, 0.9, 1.0) * star * (0.5 + 0.5 * hash(cell + 7.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Fade into the haze exactly the way the fog does on the ground (the fog
        // is mixed in after the colour conversion), so there is no line.
        gl_FragColor.rgb = mix(haze, gl_FragColor.rgb, smoothstep(-0.01, 0.16, h));
      }`,
  }), [sun])
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false} onBeforeRender={(renderer, scene) => matchHaze(renderer, scene, material, still)}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  )
}

const fogColor = new THREE.Color(SCENE.fog)
// the sky's colours by day and at night
const DAY = { top: new THREE.Color(SCENE.skyTop), mid: new THREE.Color(SCENE.skyMid), horizon: new THREE.Color(SCENE.fog), glow: new THREE.Color(SCENE.sunGlow) }
const NIGHT = { top: new THREE.Color(SCENE.nightTop), mid: new THREE.Color(SCENE.nightMid), horizon: new THREE.Color(SCENE.nightFog), glow: new THREE.Color(SCENE.moonGlow) }

/** Same colour space three.js uses for the fog (see getUnlitUniformColorSpace in three.js). */
function matchHaze(renderer, scene, material, still) {
  const u = material.uniforms
  if (!still && u.night.value !== night.t) {
    u.night.value = night.t
    for (const k of ['top', 'mid', 'horizon', 'glow']) u[k].value.copy(DAY[k]).lerp(NIGHT[k], night.t)
  }
  const space = renderer.getRenderTarget() ? THREE.ColorManagement.workingColorSpace : renderer.outputColorSpace
  ;(still ? fogColor : scene.fog?.color ?? fogColor).getRGB(material.uniforms.haze.value, space)
}
