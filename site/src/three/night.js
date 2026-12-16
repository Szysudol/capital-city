// Day and night. One shared number, night.t: 0 by day, 1 at night. NightRig (in
// Scene.jsx) eases it towards the button's choice and dims the sun, the sky and
// the haze; anything that should light up after dark reads it every frame, or
// registers here with glowAtNight. Changing a material's brightness each frame
// is cheap (no shaders are rebuilt), so the switch is a smooth fade.

export const night = { t: 0 }

const glows = new Map() // material -> [brightness by day, brightness at night]

/** Let a material light up at night: its emissive brightness fades from `day` to `atNight`. */
export function glowAtNight(material, atNight, day = 0) {
  if (material) glows.set(material, [day, atNight])
}

/** Set every registered material's glow for this point between day (0) and night (1). */
export function applyGlows(t) {
  for (const [m, [day, atNight]] of glows) m.emissiveIntensity = day + (atNight - day) * t
}

/** Mix two colours (THREE.Color) into out. */
export const mixColor = (out, a, b, t) => out.copy(a).lerp(b, t)
