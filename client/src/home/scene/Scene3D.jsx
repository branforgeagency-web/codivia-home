import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { HELIX_SIZE, SLOT_ROTATIONS, TABLET_SIZE } from './poses.js'
import { createScreenTexture } from './screenTexture.js'
import { prefersReducedMotion } from '../scroll.js'

const ORANGE = '#F26722'
const damp = THREE.MathUtils.damp

/* ------------------------------------------------------------------ slots */

// All <SceneSlot> boxes on the page, re-read when the page changes size.
function useSlots() {
  const slots = useRef([])
  useEffect(() => {
    const collect = () => {
      slots.current = [...document.querySelectorAll('[data-scene-slot]')].map((element) => ({
        element,
        name: element.dataset.sceneSlot,
      }))
    }
    collect()
    const observer = new ResizeObserver(collect)
    observer.observe(document.body)
    return () => observer.disconnect()
  }, [])
  return slots
}

// The visible slot closest to the middle of the screen (or null when none is on screen).
function pickSlot(slots) {
  const height = window.innerHeight
  let best = null
  let bestDistance = Infinity
  slots.forEach((slot) => {
    const rect = slot.element.getBoundingClientRect()
    if (!rect.width || rect.bottom < -height * 0.15 || rect.top > height * 1.15) return
    const distance = Math.abs(rect.top + rect.height / 2 - height / 2)
    if (distance < bestDistance) {
      bestDistance = distance
      best = { ...slot, rect }
    }
  })
  return best
}

/* ----------------------------------------------------------------- tablet */

function Tablet({ groupRef }) {
  const { gl } = useThree()
  const [screen, setScreen] = useState(null)

  useEffect(() => {
    let texture
    let cancelled = false
    // Draw after web fonts load so the screen text uses Inter.
    ;(document.fonts?.ready || Promise.resolve()).then(() => {
      if (cancelled) return
      texture = createScreenTexture(gl.capabilities.getMaxAnisotropy())
      setScreen(texture)
    })
    return () => {
      cancelled = true
      texture?.dispose()
    }
  }, [gl])

  const [w, h] = TABLET_SIZE
  return (
    <group ref={groupRef} scale={0.001}>
      <RoundedBox args={[w, h, 0.17]} radius={0.13} smoothness={8}>
        <meshPhysicalMaterial color="#3a3633" metalness={0.92} roughness={0.34} clearcoat={0.3} />
      </RoundedBox>
      {/* black glass front */}
      <mesh position={[0, 0, 0.0855]}>
        <planeGeometry args={[w - 0.14, h - 0.14]} />
        <meshPhysicalMaterial color="#050505" roughness={0.06} clearcoat={1} clearcoatRoughness={0.03} />
      </mesh>
      {/* display: mounted once its texture exists (a material compiled without a map ignores one added later) */}
      {screen && (
        <mesh position={[0, 0, 0.087]}>
          <planeGeometry args={[w - 0.38, h - 0.3]} />
          <meshPhysicalMaterial
            map={screen}
            emissiveMap={screen}
            emissive="#ffffff"
            emissiveIntensity={0.62}
            roughness={0.28}
            clearcoat={0.35}
            clearcoatRoughness={0.08}
            toneMapped={false}
          />
        </mesh>
      )}
      {/* front camera */}
      <mesh position={[0, h / 2 - 0.13, 0.088]}>
        <circleGeometry args={[0.025, 24]} />
        <meshStandardMaterial color="#111" roughness={0.2} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ helix */

// A glossy DNA double helix (department page): an orange and a pearl strand joined by
// base-pair rungs, slowly turning on its own axis.
const HELIX = { radius: 1.0, height: 3.7, turns: 1.75, pairs: 18 }

function useHelixGeometry() {
  return useMemo(() => {
    const { radius, height, turns, pairs } = HELIX
    const pointAt = (t, phase) => {
      const angle = t * turns * Math.PI * 2 + phase
      return new THREE.Vector3(Math.cos(angle) * radius, (t - 0.5) * height, Math.sin(angle) * radius)
    }
    const strand = (phase) => {
      const points = Array.from({ length: 120 }, (_, i) => pointAt(i / 119, phase))
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 240, 0.075, 16, false)
    }
    const rungs = Array.from({ length: pairs }, (_, i) => {
      const t = (i + 0.5) / pairs
      const a = pointAt(t, 0)
      const b = pointAt(t, Math.PI)
      const mid = a.clone().lerp(b, 0.5)
      // each rung is two halves, one per strand colour, pointing from the strand to the middle
      const half = (from) => {
        const dir = mid.clone().sub(from)
        const length = dir.length()
        const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
        return { position: from.clone().lerp(mid, 0.5), quaternion, length }
      }
      // direction each half travels when the pair unzips: straight out from the middle
      const out = (from) => from.clone().sub(mid).setY(0).normalize()
      return { a, b, halfA: half(a), halfB: half(b), outA: out(a), outB: out(b), t }
    })
    return { strandA: strand(0), strandB: strand(Math.PI), rungs }
  }, [])
}

// One side of a base pair: the bead on the strand plus its half of the rung.
function PairHalf({ innerRef, bead, half, material }) {
  return (
    <group ref={innerRef}>
      <mesh position={bead}>
        <sphereGeometry args={[0.14, 24, 24]} />
        <meshPhysicalMaterial {...material} />
      </mesh>
      <mesh position={half.position} quaternion={half.quaternion}>
        <cylinderGeometry args={[0.04, 0.04, half.length, 12]} />
        <meshPhysicalMaterial {...material} roughness={0.3} />
      </mesh>
    </group>
  )
}

function Helix({ groupRef, still }) {
  const spin = useRef()
  const sideA = useRef()
  const sideB = useRef()
  const piecesA = useRef([])
  const piecesB = useRef([])
  const { strandA, strandB, rungs } = useHelixGeometry()

  // Scrolling unzips the helix: the strands pull apart and the base pairs scatter outwards,
  // top first; when scrolling stops it zips itself back together. Spin speeds up with the scroll too.
  const lastScroll = useRef(typeof window === 'undefined' ? 0 : window.scrollY)
  const velocity = useRef(0.7)
  const split = useRef(0)
  useFrame((state, delta) => {
    if (still || !spin.current || delta <= 0) return
    const y = window.scrollY
    const scrollSpeed = (y - lastScroll.current) / Math.min(delta, 0.1) // px per second
    lastScroll.current = y
    const time = state.clock.elapsedTime

    const kick = THREE.MathUtils.clamp(scrollSpeed * 0.0035, -6, 8)
    velocity.current = damp(velocity.current, 0.7 + kick, kick === 0 ? 1.6 : 6, delta)
    spin.current.rotation.y += velocity.current * delta
    spin.current.rotation.x = Math.sin(time * 0.6) * 0.05

    const target = THREE.MathUtils.clamp(Math.abs(scrollSpeed) / 900, 0, 1)
    split.current = damp(split.current, target, target > split.current ? 5 : 2.2, delta)
    const s = split.current
    // the two backbones drift apart and twist away from each other
    sideA.current.position.set(-s * 0.8, s * 0.15, 0)
    sideA.current.rotation.z = -s * 0.18
    sideB.current.position.set(s * 0.8, -s * 0.15, 0)
    sideB.current.rotation.z = s * 0.18
    // each pair unzips on its own delay down the helix, with a little float
    rungs.forEach(({ outA, outB, t }, i) => {
      const local = THREE.MathUtils.clamp(s * 1.6 - (1 - t) * 0.6, 0, 1)
      const ease = local * local * (3 - 2 * local)
      const float = Math.sin(time * 2 + i) * 0.08 * ease
      const pa = piecesA.current[i]
      const pb = piecesB.current[i]
      if (pa) {
        pa.position.set(outA.x * ease * 1.1, float, outA.z * ease * 1.1)
        pa.rotation.set(ease * 0.4, 0, ease * 0.3)
      }
      if (pb) {
        pb.position.set(outB.x * ease * 1.1, -float, outB.z * ease * 1.1)
        pb.rotation.set(-ease * 0.4, 0, -ease * 0.3)
      }
    })
  })

  const orange = { color: ORANGE, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, metalness: 0.1 }
  const pearl = { color: '#F5F1EC', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 1, sheenColor: '#ffd7c2' }
  return (
    <group ref={groupRef} scale={0.001}>
      <group rotation-z={0.22}>
        <group ref={spin}>
          <group ref={sideA}>
            <mesh geometry={strandA}>
              <meshPhysicalMaterial {...orange} />
            </mesh>
            {rungs.map(({ a, halfA }, i) => (
              <PairHalf key={i} innerRef={(el) => (piecesA.current[i] = el)} bead={a} half={halfA} material={orange} />
            ))}
          </group>
          <group ref={sideB}>
            <mesh geometry={strandB}>
              <meshPhysicalMaterial {...pearl} />
            </mesh>
            {rungs.map(({ b, halfB }, i) => (
              <PairHalf key={i} innerRef={(el) => (piecesB.current[i] = el)} bead={b} half={halfB} material={pearl} />
            ))}
          </group>
        </group>
      </group>
    </group>
  )
}

/* -------------------------------------------------------------------- rig */

function Rig({ still, variant }) {
  const size = variant === 'helix' ? HELIX_SIZE : TABLET_SIZE
  const tablet = useRef()
  const slots = useSlots()
  const pointer = useRef({ x: 0, y: 0 })
  const last = useRef(null) // last slot used, kept while no slot is on screen

  useEffect(() => {
    const onMove = (event) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame((state, delta) => {
    const t = tablet.current
    if (!t) return

    const picked = pickSlot(slots.current)
    if (picked) last.current = picked
    const slot = picked || (last.current && { ...last.current, rect: last.current.element.getBoundingClientRect() })
    if (!slot) return

    // Slot box (screen pixels) → scene units on the plane the tablet sits on (z = 0).
    const { width: vw, height: vh } = state.viewport
    const { width: pw, height: ph } = state.size
    const { rect } = slot
    const x = ((rect.left + rect.width / 2) / pw - 0.5) * vw
    const y = -((rect.top + rect.height / 2) / ph - 0.5) * vh
    const scale = Math.min((rect.width / pw) * vw / size[0], (rect.height / ph) * vh / size[1])
    const rotation = SLOT_ROTATIONS[slot.name] || [0, 0, 0]

    const time = state.clock.elapsedTime
    const bob = still ? 0 : Math.sin(time * 0.8) * 0.035 * scale
    const tiltX = still ? 0 : pointer.current.y * 0.06 + Math.sin(time * 0.5) * 0.015
    const tiltY = still ? 0 : pointer.current.x * 0.1

    // Follow the slot closely while scrolling; fly smoothly when it switches to another slot.
    const k = still ? 100 : 7
    t.position.x = damp(t.position.x, x, k, delta)
    t.position.y = damp(t.position.y, y + bob, k, delta)
    t.scale.setScalar(damp(t.scale.x, scale, k, delta))
    t.rotation.x = damp(t.rotation.x, rotation[0] + tiltX, 4, delta)
    t.rotation.y = damp(t.rotation.y, rotation[1] + tiltY, 4, delta)
    t.rotation.z = damp(t.rotation.z, rotation[2], 4, delta)
  })

  return variant === 'helix' ? <Helix groupRef={tablet} still={still} /> : <Tablet groupRef={tablet} />
}

/* ----------------------------------------------------------------- canvas */

// variant: "tablet" (home page) or "helix" (department page).
export default function Scene3D({ variant = 'tablet' }) {
  const [still] = useState(prefersReducedMotion)

  return (
    <Canvas
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 12], fov: 35, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[5, 6, 7]} intensity={1.4} />
      <pointLight position={[-6, -2, 3]} intensity={40} distance={18} color={ORANGE} />

      {/* Studio lighting baked into reflections: softboxes + an orange rim, all generated (no downloads). */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.5} position={[0, 0, 9]} scale={[12, 5, 1]} />
        <Lightformer form="rect" intensity={3.5} position={[0, 7, -2]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-8, 1, 2]} rotation-y={Math.PI / 2} scale={[6, 8, 1]} />
        <Lightformer form="ring" intensity={5} color={ORANGE} position={[9, 2, -4]} rotation-y={-Math.PI / 2} scale={6} />
        <Lightformer form="circle" intensity={1.2} color="#ffd7c2" position={[3, -6, 4]} scale={4} />
      </Environment>

      <Rig still={still} variant={variant} />
    </Canvas>
  )
}
