'use client'

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { KeyboardControls, useKeyboardControls } from '@react-three/drei'
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three'

type MovementKey = 'forward' | 'backward' | 'left' | 'right' | 'sprint'

const KEY_MAP = [
  { name: 'forward' as const, keys: ['KeyW', 'ArrowUp'] },
  { name: 'backward' as const, keys: ['KeyS', 'ArrowDown'] },
  { name: 'left' as const, keys: ['KeyA', 'ArrowLeft'] },
  { name: 'right' as const, keys: ['KeyD', 'ArrowRight'] },
  { name: 'sprint' as const, keys: ['ShiftLeft', 'ShiftRight'] },
]

type Tree = {
  x: number
  z: number
  scale: number
  species: 'sakura' | 'pine'
  shade: number
}

function createForest(): Tree[] {
  const trees: Tree[] = []
  let seed = 8723
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let index = 0; index < 70; index++) {
    const side = index % 2 === 0 ? -1 : 1
    const x = side * (8 + random() * 33)
    const z = -52 + random() * 102
    trees.push({
      x,
      z,
      scale: 0.8 + random() * 1.5,
      species: random() > 0.55 ? 'sakura' : 'pine',
      shade: random(),
    })
  }

  return trees
}

const FOREST = createForest()
const ROCK_POSITIONS = Array.from({ length: 46 }, (_, index) => {
  const side = index % 2 === 0 ? -1 : 1
  const z = -50 + ((index * 37) % 100)
  const x = side * (5.5 + ((index * 19) % 20))
  const scale = 0.35 + ((index * 13) % 10) / 18
  return { x, z, scale, turn: index * 0.71 }
})
const COLLISION_OBSTACLES = [
  ...FOREST.map(tree => ({ x: tree.x, z: tree.z, radius: 0.45 + tree.scale * 0.28 })),
  ...ROCK_POSITIONS.map(rock => ({ x: rock.x, z: rock.z, radius: rock.scale * 1.15 })),
  { x: -3.4, z: -19, radius: 0.62 },
  { x: 3.4, z: -19, radius: 0.62 },
  { x: -6.2, z: -15, radius: 0.65 },
  { x: 6.2, z: -15, radius: 0.65 },
]
const TRUNK_GEOMETRY = new CylinderGeometry(0.13, 0.28, 2.8, 6)
const PINE_GEOMETRY = new IcosahedronGeometry(1.35, 0)
const SAKURA_GEOMETRY = new DodecahedronGeometry(1.35, 0)
const TRUNK_MATERIAL = new MeshStandardMaterial({ color: '#493b39', roughness: 1 })
const PINE_MATERIAL = new MeshStandardMaterial({ color: '#365750', roughness: 1 })
const SAKURA_MATERIAL = new MeshStandardMaterial({ color: '#e5a5a9', roughness: 0.92 })
const ROCK_GEOMETRY = new DodecahedronGeometry(1, 0)
const ROCK_MATERIAL = new MeshStandardMaterial({ color: '#827c82', roughness: 1 })

function Forest() {
  const trunks = useRef<InstancedMesh>(null)
  const pines = useRef<InstancedMesh>(null)
  const blossoms = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    let pineIndex = 0
    let blossomIndex = 0

    FOREST.forEach((tree, index) => {
      dummy.position.set(tree.x, 1.4 * tree.scale, tree.z)
      dummy.rotation.set(0, tree.shade * Math.PI * 2, 0)
      dummy.scale.setScalar(tree.scale)
      dummy.updateMatrix()
      trunks.current?.setMatrixAt(index, dummy.matrix)

      if (tree.species === 'pine') {
        dummy.position.set(tree.x, 3.2 * tree.scale, tree.z)
        dummy.scale.set(tree.scale, tree.scale * 1.35, tree.scale)
        dummy.updateMatrix()
        pines.current?.setMatrixAt(pineIndex++, dummy.matrix)
      } else {
        dummy.position.set(tree.x, 3.25 * tree.scale, tree.z)
        dummy.scale.setScalar(tree.scale * 1.08)
        dummy.updateMatrix()
        blossoms.current?.setMatrixAt(blossomIndex++, dummy.matrix)
      }
    })

    if (trunks.current) trunks.current.instanceMatrix.needsUpdate = true
    if (pines.current) {
      pines.current.count = pineIndex
      pines.current.instanceMatrix.needsUpdate = true
    }
    if (blossoms.current) {
      blossoms.current.count = blossomIndex
      blossoms.current.instanceMatrix.needsUpdate = true
    }
  }, [dummy])

  const pineCount = FOREST.filter(tree => tree.species === 'pine').length
  const sakuraCount = FOREST.length - pineCount

  return (
    <>
      <instancedMesh
        ref={trunks}
        args={[TRUNK_GEOMETRY, TRUNK_MATERIAL, FOREST.length]}
        castShadow
      />
      <instancedMesh ref={pines} args={[PINE_GEOMETRY, PINE_MATERIAL, pineCount]} castShadow />
      <instancedMesh
        ref={blossoms}
        args={[SAKURA_GEOMETRY, SAKURA_MATERIAL, sakuraCount]}
        castShadow
      />
    </>
  )
}

function makeRibbon(points: [number, number, number][], width: number) {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)))
  const segments = 100
  const positions = new Float32Array((segments + 1) * 2 * 3)
  const indices: number[] = []

  for (let step = 0; step <= segments; step++) {
    const t = step / segments
    const center = curve.getPoint(t)
    const tangent = curve.getTangent(t)
    const sideX = -tangent.z
    const sideZ = tangent.x
    const offset = step * 2 * 3
    positions[offset] = center.x + sideX * width * 0.5
    positions[offset + 1] = center.y
    positions[offset + 2] = center.z + sideZ * width * 0.5
    positions[offset + 3] = center.x - sideX * width * 0.5
    positions[offset + 4] = center.y
    positions[offset + 5] = center.z - sideZ * width * 0.5

    if (step < segments) {
      const current = step * 2
      indices.push(current, current + 2, current + 1, current + 1, current + 2, current + 3)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function Path() {
  const geometry = useMemo(
    () =>
      makeRibbon(
        [
          [0, 0.035, 54],
          [1.5, 0.035, 36],
          [-1.4, 0.035, 18],
          [0.2, 0.035, 0],
          [2, 0.035, -18],
          [-0.5, 0.035, -38],
          [1, 0.035, -55],
        ],
        5.2,
      ),
    [],
  )

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color="#b7947a" roughness={1} />
    </mesh>
  )
}

function Stream() {
  const geometry = useMemo(
    () =>
      makeRibbon(
        [
          [14, 0.025, 50],
          [11, 0.025, 31],
          [14, 0.025, 12],
          [10, 0.025, -7],
          [13, 0.025, -27],
          [11, 0.025, -51],
        ],
        2.5,
      ),
    [],
  )

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#668e91" roughness={0.28} metalness={0.08} />
    </mesh>
  )
}

function ToriiGate() {
  return (
    <group position={[0, 0, -19]}>
      <mesh position={[-3.4, 2.6, 0]} castShadow>
        <boxGeometry args={[0.65, 5.2, 0.7]} />
        <meshStandardMaterial color="#a44942" roughness={0.8} />
      </mesh>
      <mesh position={[3.4, 2.6, 0]} castShadow>
        <boxGeometry args={[0.65, 5.2, 0.7]} />
        <meshStandardMaterial color="#a44942" roughness={0.8} />
      </mesh>
      <mesh position={[0, 5.1, 0]} castShadow>
        <boxGeometry args={[9.2, 0.7, 1.05]} />
        <meshStandardMaterial color="#703b3c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.25, 0.12]} castShadow>
        <boxGeometry args={[7.4, 0.32, 0.66]} />
        <meshStandardMaterial color="#b25349" roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.25, 0.49]}>
        <boxGeometry args={[1.05, 0.52, 0.14]} />
        <meshStandardMaterial color="#d6b98b" roughness={0.75} />
      </mesh>
    </group>
  )
}

function StoneLantern({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
        <meshStandardMaterial color="#77777b" roughness={1} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <boxGeometry args={[0.45, 0.9, 0.45]} />
        <meshStandardMaterial color="#858187" roughness={1} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[0.95, 0.22, 0.95]} />
        <meshStandardMaterial color="#747277" roughness={1} />
      </mesh>
      <mesh position={[0, 1.9, 0]} castShadow>
        <boxGeometry args={[0.68, 0.5, 0.68]} />
        <meshStandardMaterial
          color="#e7b77e"
          emissive="#d98f50"
          emissiveIntensity={0.8}
          roughness={0.65}
        />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[1.05, 0.18, 1.05]} />
        <meshStandardMaterial color="#747277" roughness={1} />
      </mesh>
      <pointLight position={[0, 2, 0]} color="#ffbd78" intensity={1.4} distance={8} />
    </group>
  )
}

function Rocks() {
  const rocks = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    ROCK_POSITIONS.forEach(({ x, z, scale, turn }, index) => {
      dummy.position.set(x, scale * 0.6, z)
      dummy.rotation.set(turn * 0.15, turn, turn * 0.2)
      dummy.scale.set(scale * 1.4, scale, scale)
      dummy.updateMatrix()
      rocks.current?.setMatrixAt(index, dummy.matrix)
    })
    if (rocks.current) rocks.current.instanceMatrix.needsUpdate = true
  }, [dummy])

  return (
    <instancedMesh
      ref={rocks}
      args={[ROCK_GEOMETRY, ROCK_MATERIAL, ROCK_POSITIONS.length]}
      castShadow
    />
  )
}

function Horizon() {
  const mountains = useMemo(
    () =>
      Array.from({ length: 13 }, (_, index) => ({
        x: -72 + index * 12,
        z: -67 - (index % 3) * 6,
        scale: 11 + ((index * 7) % 12),
        color: index % 2 === 0 ? '#756d83' : '#81758a',
      })),
    [],
  )

  return (
    <group>
      {mountains.map((mountain, index) => (
        <mesh
          key={index}
          position={[mountain.x, mountain.scale * 0.48 - 1, mountain.z]}
          scale={[mountain.scale * 1.15, mountain.scale, mountain.scale * 0.8]}
          receiveShadow
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={mountain.color} roughness={1} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 21, -92]}>
        <sphereGeometry args={[11, 24, 16]} />
        <meshBasicMaterial color="#f0c49d" />
      </mesh>
    </group>
  )
}

function FirstPersonMovement({ isActive }: { isActive: boolean }) {
  const [, getKeys] = useKeyboardControls<MovementKey>()
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const movement = useRef(new Vector3())
  const candidate = useRef(new Vector3())

  useFrame(({ camera }, delta) => {
    if (!isActive) return

    const keys = getKeys()
    const forwardVector = forward.current
    const rightVector = right.current
    const movementVector = movement.current
    const candidatePosition = candidate.current
    movementVector.set(0, 0, 0)
    camera.getWorldDirection(forwardVector)
    forwardVector.y = 0
    forwardVector.normalize()
    rightVector.crossVectors(forwardVector, camera.up).normalize()

    if (keys.forward) movementVector.add(forwardVector)
    if (keys.backward) movementVector.sub(forwardVector)
    if (keys.right) movementVector.add(rightVector)
    if (keys.left) movementVector.sub(rightVector)
    if (movementVector.lengthSq() === 0) return

    movementVector.normalize()
    const speed = keys.sprint ? 10 : 5
    candidatePosition
      .copy(camera.position)
      .addScaledVector(movementVector, speed * Math.min(delta, 0.05))
    candidatePosition.y = 1.7
    candidatePosition.x = Math.max(-57, Math.min(57, candidatePosition.x))
    candidatePosition.z = Math.max(-59, Math.min(59, candidatePosition.z))

    const blocked = COLLISION_OBSTACLES.some(
      obstacle =>
        Math.hypot(candidatePosition.x - obstacle.x, candidatePosition.z - obstacle.z) <
        obstacle.radius,
    )
    if (!blocked) camera.position.copy(candidatePosition)
  })

  return null
}

function DragLookFallback({ isActive }: { isActive: boolean }) {
  const { camera, gl } = useThree()
  const isDragging = useRef(false)

  useEffect(() => {
    const canvas = gl.domElement

    const handlePointerDown = (event: PointerEvent) => {
      if (!isActive || document.pointerLockElement || event.button !== 0) return
      isDragging.current = true
      canvas.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!isActive || !isDragging.current || document.pointerLockElement) return
      camera.rotation.order = 'YXZ'
      camera.rotation.y -= event.movementX * 0.0025
      camera.rotation.x = Math.max(
        -Math.PI / 2 + 0.08,
        Math.min(Math.PI / 2 - 0.08, camera.rotation.x - event.movementY * 0.0025),
      )
    }

    const stopDragging = () => {
      isDragging.current = false
    }

    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerup', stopDragging)
    canvas.addEventListener('pointercancel', stopDragging)
    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerup', stopDragging)
      canvas.removeEventListener('pointercancel', stopDragging)
    }
  }, [camera, gl, isActive])

  return null
}

function BrowserPointerLockControls({
  onLock,
  onUnlock,
}: {
  onLock: () => void
  onUnlock: () => void
}) {
  const { camera, gl } = useThree()
  const locked = useRef(false)
  const callbacks = useRef({ onLock, onUnlock })

  useEffect(() => {
    callbacks.current = { onLock, onUnlock }
  }, [onLock, onUnlock])

  useEffect(() => {
    const canvas = gl.domElement
    const enterButton = document.getElementById('void-enter')

    const requestLock = () => {
      try {
        void Promise.resolve(canvas.requestPointerLock()).catch(() => {
          // Pointer lock can be unavailable in embedded browsers; drag-look remains available.
        })
      } catch {
        // Pointer lock can be unavailable in embedded browsers; drag-look remains available.
      }
    }

    const syncLockState = () => {
      const isLocked = document.pointerLockElement === canvas
      if (isLocked === locked.current) return
      locked.current = isLocked
      if (isLocked) callbacks.current.onLock()
      else callbacks.current.onUnlock()
    }

    const handlePointerMove = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return
      camera.rotation.order = 'YXZ'
      camera.rotation.y -= event.movementX * 0.0025
      camera.rotation.x = Math.max(
        -Math.PI / 2 + 0.08,
        Math.min(Math.PI / 2 - 0.08, camera.rotation.x - event.movementY * 0.0025),
      )
    }

    enterButton?.addEventListener('click', requestLock)
    document.addEventListener('pointerlockchange', syncLockState)
    document.addEventListener('mousemove', handlePointerMove)
    return () => {
      enterButton?.removeEventListener('click', requestLock)
      document.removeEventListener('pointerlockchange', syncLockState)
      document.removeEventListener('mousemove', handlePointerMove)
    }
  }, [camera, gl])

  return null
}

function Scene({
  isActive,
  onLock,
  onUnlock,
}: {
  isActive: boolean
  onLock: () => void
  onUnlock: () => void
}) {
  return (
    <>
      <color attach="background" args={['#9b8290']} />
      <fog attach="fog" args={['#9b8290', 38, 118]} />
      <ambientLight intensity={1.55} color="#f9d9c9" />
      <hemisphereLight args={['#f5cdb0', '#384e4c', 1.35]} />
      <directionalLight
        position={[-18, 30, 12]}
        intensity={2.2}
        color="#ffd6a9"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
      />
      <Horizon />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.1} receiveShadow>
        <planeGeometry args={[150, 150]} />
        <meshStandardMaterial color="#596c5c" roughness={1} />
      </mesh>
      <Path />
      <Stream />
      <Forest />
      <Rocks />
      <ToriiGate />
      <StoneLantern position={[-6.2, 0, -15]} />
      <StoneLantern position={[6.2, 0, -15]} />
      <BrowserPointerLockControls onLock={onLock} onUnlock={onUnlock} />
      <FirstPersonMovement isActive={isActive} />
      <DragLookFallback isActive={isActive} />
    </>
  )
}

export default function VoidScene({
  isActive,
  onLock,
  onUnlock,
}: {
  isActive: boolean
  onLock: () => void
  onUnlock: () => void
}) {
  return (
    <KeyboardControls map={KEY_MAP}>
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.7, 44], fov: 72, near: 0.1, far: 180 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor(new Color('#9b8290'))
        }}
      >
        <Scene isActive={isActive} onLock={onLock} onUnlock={onUnlock} />
      </Canvas>
    </KeyboardControls>
  )
}
