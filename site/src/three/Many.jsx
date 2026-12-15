// Draws one shape many times in a single go (an "instanced mesh"), which is
// what keeps hundreds of trees, cars and buildings fast on phones.

import { useRef } from 'react'
import { useInstances } from './cityPlan'

/** items: [{ p: [x, y, z], r?, s?, color? }]; the material goes inside as a child. */
export default function Many({ geometry, items, castShadow = false, receiveShadow = false, children }) {
  const ref = useRef()
  useInstances(ref, items)
  if (!items.length) return null
  return (
    <instancedMesh ref={ref} args={[geometry, null, items.length]} castShadow={castShadow} receiveShadow={receiveShadow}>
      {children}
    </instancedMesh>
  )
}
