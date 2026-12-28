import { Component, Suspense, lazy, useState } from 'react'

// three.js is loaded in its own chunk so the text paints first.
const Scene3D = lazy(() => import('./scene/Scene3D.jsx'))

const supportsWebGL = () => {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

// If the 3D layer fails (old GPU, lost context), the page keeps working without it.
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

// The fixed 3D object that travels between the page's <SceneSlot> boxes.
// variant: "tablet" (home) or "helix" (department page).
export default function SceneLayer({ variant = 'tablet' }) {
  const [webgl] = useState(supportsWebGL)
  if (!webgl) return null
  return (
    <SceneBoundary>
      <Suspense fallback={null}>
        <Scene3D variant={variant} />
      </Suspense>
    </SceneBoundary>
  )
}
