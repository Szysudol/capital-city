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

export default function SkyDome({ sun }) {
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
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
        col = mix(col, top, smoothstep(0.2, 0.85, h));
        float s = max(dot(d, sunDir), 0.0);
        float low = 1.0 - smoothstep(0.0, 0.45, h);
        col = mix(col, glow, pow(s, 4.0) * 0.45 * low); // warm light around the sun, strongest near the horizon
        col += glow * pow(s, 64.0) * 0.6;               // the sun's halo
        col += vec3(1.0, 0.96, 0.88) * smoothstep(0.9993, 0.9997, s) * 3.0; // the sun itself
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Fade into the haze exactly the way the fog does on the ground (the fog
        // is mixed in after the colour conversion), so there is no line.
        gl_FragColor.rgb = mix(haze, gl_FragColor.rgb, smoothstep(-0.01, 0.16, h));
      }`,
  }), [sun])
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false} onBeforeRender={(renderer, scene) => matchHaze(renderer, scene, material)}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  )
}

const fogColor = new THREE.Color(SCENE.fog)

/** Same colour space three.js uses for the fog (see getUnlitUniformColorSpace in three.js). */
function matchHaze(renderer, scene, material) {
  const space = renderer.getRenderTarget() ? THREE.ColorManagement.workingColorSpace : renderer.outputColorSpace
  ;(scene.fog?.color ?? fogColor).getRGB(material.uniforms.haze.value, space)
}
