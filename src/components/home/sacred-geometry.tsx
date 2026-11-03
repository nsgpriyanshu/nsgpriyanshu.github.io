'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
import Image from 'next/image'
import { motion, useReducedMotion } from 'framer-motion'
import { useSoundContext } from '@/context/sound-context'
import { useAppHaptics } from '@/hooks/use-app-haptics'
import useSound from 'use-sound'

// Golden ratio constant
const PHI = (1 + Math.sqrt(5)) / 2

// 12 Normalized vertices of a regular icosahedron
const RAW_VERTS: [number, number, number][] = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
]

// Normalization factor sqrt(1 + phi^2)
const NORM = Math.sqrt(1 + PHI * PHI)
const ICOSAHEDRON_VERTS: [number, number, number][] = RAW_VERTS.map(([x, y, z]) => [
  x / NORM,
  y / NORM,
  z / NORM,
])

// 30 Edges connecting neighboring vertices
const ICOSAHEDRON_EDGES: [number, number][] = [
  [0, 1],
  [0, 5],
  [0, 7],
  [0, 10],
  [0, 11],
  [1, 5],
  [1, 7],
  [1, 8],
  [1, 9],
  [2, 3],
  [2, 4],
  [2, 6],
  [2, 10],
  [2, 11],
  [3, 4],
  [3, 6],
  [3, 8],
  [3, 9],
  [4, 5],
  [4, 9],
  [4, 11],
  [5, 9],
  [5, 11],
  [6, 7],
  [6, 8],
  [6, 10],
  [7, 8],
  [7, 10],
  [8, 9],
  [10, 11],
]

// 3D Point & Rotation helper types
interface Point3D {
  x: number
  y: number
  z: number
}

interface Point2D {
  x: number
  y: number
  z: number
  scale: number
}

export default function SacredGeometry() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  const { isSoundOn } = useSoundContext()
  const { tap } = useAppHaptics()
  const [playClick] = useSound('/sounds/click_one.wav', { volume: 0.4 })

  // Mode: 'framed' (with avatar centered) or 'geometry' (pure wireframe instrument)
  const [viewMode, setViewMode] = useState<'framed' | 'geometry'>('framed')
  const [isHovered, setIsHovered] = useState(false)

  // Internal physics & rotation state
  const rotRef = useRef({
    rx: 0.25,
    ry: 0.4,
    rz: 0.1,
    vx: 0.0015,
    vy: 0.0035,
    targetTiltX: 0,
    targetTiltY: 0,
    currentTiltX: 0,
    currentTiltY: 0,
    expansion: 1,
    targetExpansion: 1,
  })

  // Drag interaction state
  const dragRef = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
    hasMoved: false,
  })

  const triggerInteraction = useCallback(() => {
    tap()
    if (isSoundOn) playClick()
  }, [tap, isSoundOn, playClick])

  // Mouse move handler for magnetic cursor tilt
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduce || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const relX = (e.clientX - rect.left) / rect.width - 0.5
    const relY = (e.clientY - rect.top) / rect.height - 0.5

    // Subtle magnetic tilt range (~25 deg)
    rotRef.current.targetTiltX = relY * 0.45
    rotRef.current.targetTiltY = -relX * 0.45

    if (dragRef.current.isDragging) {
      const deltaX = e.clientX - dragRef.current.lastX
      const deltaY = e.clientY - dragRef.current.lastY

      if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
        dragRef.current.hasMoved = true
      }

      rotRef.current.ry += deltaX * 0.012
      rotRef.current.rx += deltaY * 0.012
      rotRef.current.vy = deltaX * 0.004
      rotRef.current.vx = deltaY * 0.004

      dragRef.current.lastX = e.clientX
      dragRef.current.lastY = e.clientY
    }
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    dragRef.current.isDragging = true
    dragRef.current.lastX = e.clientX
    dragRef.current.lastY = e.clientY
    dragRef.current.hasMoved = false
  }

  const handleMouseUp = () => {
    if (dragRef.current.isDragging && !dragRef.current.hasMoved) {
      // Just a click, give an energetic spin impulse
      rotRef.current.vy += 0.045
      rotRef.current.vx += 0.02
      triggerInteraction()
    }
    dragRef.current.isDragging = false
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
    rotRef.current.targetExpansion = 1.14 // Rings expand on hover
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    dragRef.current.isDragging = false
    rotRef.current.targetTiltX = 0
    rotRef.current.targetTiltY = 0
    rotRef.current.targetExpansion = 1.0 // Return to baseline
  }

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    const fov = 420

    // 3D rotation & projection math
    const project = (
      p: Point3D,
      cx: number,
      cy: number,
      rotX: number,
      rotY: number,
      rotZ: number,
    ): Point2D => {
      // Rotate around Z
      const cz = Math.cos(rotZ)
      const sz = Math.sin(rotZ)
      const x1 = p.x * cz - p.y * sz
      const y1 = p.x * sz + p.y * cz
      const z1 = p.z

      // Rotate around Y
      const cy_ = Math.cos(rotY)
      const sy = Math.sin(rotY)
      const x2 = x1 * cy_ + z1 * sy
      const y2 = y1
      const z2 = -x1 * sy + z1 * cy_

      // Rotate around X
      const cx_ = Math.cos(rotX)
      const sx = Math.sin(rotX)
      const x3 = x2
      const y3 = y2 * cx_ - z2 * sx
      const z3 = y2 * sx + z2 * cx_

      // Perspective projection
      const scale = fov / (fov + z3)
      return {
        x: cx + x3 * scale,
        y: cy + y3 * scale,
        z: z3,
        scale,
      }
    }

    const render = () => {
      const isDark = document.documentElement.classList.contains('dark')

      // Crisp Retina scaling
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const dpr = window.devicePixelRatio || 1

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr
        canvas.height = height * dpr
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      const cx = width / 2
      const cy = height / 2
      const baseRadius = Math.min(width, height) * 0.42

      const state = rotRef.current
      const foregroundColor =
        getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim() ||
        (isDark ? '#f5f5f5' : '#191919')

      // Inertia & friction physics
      if (!reduce) {
        state.rx += state.vx
        state.ry += state.vy
        state.rz += 0.0006

        // Gentle friction on velocity impulses back to idle speed
        state.vx = state.vx * 0.96 + 0.0012 * 0.04
        state.vy = state.vy * 0.96 + 0.0028 * 0.04

        // Smooth magnetic tilt interpolation
        state.currentTiltX += (state.targetTiltX - state.currentTiltX) * 0.08
        state.currentTiltY += (state.targetTiltY - state.currentTiltY) * 0.08

        // Smooth expansion interpolation
        state.expansion += (state.targetExpansion - state.expansion) * 0.08
      }

      const effectiveRotX = state.rx + state.currentTiltX
      const effectiveRotY = state.ry + state.currentTiltY
      const effectiveRotZ = state.rz

      // 1. Render 3 Concentric Gyroscope / Armillary Rings
      const ringConfigs = [
        {
          radius: baseRadius * 1.08 * state.expansion,
          tiltAngleX: 0,
          tiltAngleY: 0,
          ticks: true,
          segments: 72,
        },
        {
          radius: baseRadius * 0.95 * state.expansion,
          tiltAngleX: Math.PI / 3,
          tiltAngleY: Math.PI / 6,
          ticks: true,
          segments: 72,
        },
        {
          radius: baseRadius * 0.82 * state.expansion,
          tiltAngleX: -Math.PI / 3.5,
          tiltAngleY: Math.PI / 3,
          ticks: false,
          segments: 64,
        },
      ]

      ringConfigs.forEach((ring, idx) => {
        const points: Point2D[] = []
        for (let i = 0; i <= ring.segments; i++) {
          const theta = (i / ring.segments) * Math.PI * 2
          // Base circle in XY, rotated by ring tilt
          const x0 = ring.radius * Math.cos(theta)
          const y0 = ring.radius * Math.sin(theta) * Math.cos(ring.tiltAngleX)
          const z0 = ring.radius * Math.sin(theta) * Math.sin(ring.tiltAngleX)

          // Tilt around Y
          const x = x0 * Math.cos(ring.tiltAngleY) + z0 * Math.sin(ring.tiltAngleY)
          const y = y0
          const z = -x0 * Math.sin(ring.tiltAngleY) + z0 * Math.cos(ring.tiltAngleY)

          points.push(project({ x, y, z }, cx, cy, effectiveRotX, effectiveRotY, effectiveRotZ))
        }

        // Draw ring segments with depth modulation
        for (let i = 0; i < points.length - 1; i++) {
          const p1 = points[i]
          const p2 = points[i + 1]
          const avgZ = (p1.z + p2.z) / 2
          const depthNorm = (avgZ + baseRadius) / (2 * baseRadius)
          const alpha = Math.max(0.08, Math.min(0.7, 0.12 + depthNorm * 0.55))

          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.globalAlpha = alpha * (idx === 0 ? 0.9 : 0.65)
          ctx.strokeStyle = foregroundColor
          ctx.lineWidth = 1
          ctx.stroke()
        }

        // Draw cardinal ticks on the primary ring
        if (ring.ticks) {
          for (let i = 0; i < ring.segments; i += 6) {
            const theta = (i / ring.segments) * Math.PI * 2
            const tickLen = i % 12 === 0 ? 5 : 3

            const x0 = ring.radius * Math.cos(theta)
            const y0 = ring.radius * Math.sin(theta) * Math.cos(ring.tiltAngleX)
            const z0 = ring.radius * Math.sin(theta) * Math.sin(ring.tiltAngleX)

            const x1 = (ring.radius + tickLen) * Math.cos(theta)
            const y1 = (ring.radius + tickLen) * Math.sin(theta) * Math.cos(ring.tiltAngleX)
            const z1 = (ring.radius + tickLen) * Math.sin(theta) * Math.sin(ring.tiltAngleX)

            const ptA = project(
              {
                x: x0 * Math.cos(ring.tiltAngleY) + z0 * Math.sin(ring.tiltAngleY),
                y: y0,
                z: -x0 * Math.sin(ring.tiltAngleY) + z0 * Math.cos(ring.tiltAngleY),
              },
              cx,
              cy,
              effectiveRotX,
              effectiveRotY,
              effectiveRotZ,
            )

            const ptB = project(
              {
                x: x1 * Math.cos(ring.tiltAngleY) + z1 * Math.sin(ring.tiltAngleY),
                y: y1,
                z: -x1 * Math.sin(ring.tiltAngleY) + z1 * Math.cos(ring.tiltAngleY),
              },
              cx,
              cy,
              effectiveRotX,
              effectiveRotY,
              effectiveRotZ,
            )

            const depthNorm = (ptA.z + baseRadius) / (2 * baseRadius)
            const alpha = Math.max(0.1, Math.min(0.85, 0.15 + depthNorm * 0.65))

            ctx.beginPath()
            ctx.moveTo(ptA.x, ptA.y)
            ctx.lineTo(ptB.x, ptB.y)
            ctx.globalAlpha = alpha
            ctx.strokeStyle = foregroundColor
            ctx.lineWidth = 1
            ctx.stroke()
          }
        }
      })

      // 2. Render 3D Logarithmic Golden Spiral Ribbon
      const spiralPoints: Point2D[] = []
      const spiralTurns = 3.2
      const spiralSteps = 80
      const spiralRadius = baseRadius * 0.75 * state.expansion

      for (let i = 0; i <= spiralSteps; i++) {
        const progress = i / spiralSteps
        const theta = progress * spiralTurns * Math.PI * 2
        // Logarithmic expansion r = a * phi^(theta / pi)
        const rad = spiralRadius * (0.15 + 0.85 * Math.pow(progress, 1.4))
        const x = rad * Math.cos(theta)
        const y = rad * Math.sin(theta)
        const z = (progress - 0.5) * baseRadius * 0.6

        spiralPoints.push(project({ x, y, z }, cx, cy, effectiveRotX, effectiveRotY, effectiveRotZ))
      }

      for (let i = 0; i < spiralPoints.length - 1; i++) {
        const p1 = spiralPoints[i]
        const p2 = spiralPoints[i + 1]
        const avgZ = (p1.z + p2.z) / 2
        const depthNorm = (avgZ + baseRadius) / (2 * baseRadius)
        const alpha = Math.max(0.05, Math.min(0.65, 0.1 + depthNorm * 0.55))

        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.globalAlpha = alpha * 0.85
        ctx.strokeStyle = foregroundColor
        ctx.lineWidth = 1
        ctx.stroke()
      }

      // 3. Render Icosahedron Wireframe Core
      // Scale down slightly if in framed mode, or prominent in geometry mode
      const icoRadius =
        viewMode === 'geometry'
          ? baseRadius * 0.68 * state.expansion
          : baseRadius * 0.52 * state.expansion

      const projectedIcoVerts = ICOSAHEDRON_VERTS.map(([vx, vy, vz]) => {
        return project(
          { x: vx * icoRadius, y: vy * icoRadius, z: vz * icoRadius },
          cx,
          cy,
          effectiveRotX,
          effectiveRotY,
          effectiveRotZ,
        )
      })

      // Draw Icosahedron Edges with depth cueing
      ICOSAHEDRON_EDGES.forEach(([v1, v2]) => {
        const p1 = projectedIcoVerts[v1]
        const p2 = projectedIcoVerts[v2]
        const avgZ = (p1.z + p2.z) / 2
        const depthNorm = (avgZ + icoRadius) / (2 * icoRadius)
        const alpha = Math.max(0.08, Math.min(0.75, 0.12 + depthNorm * 0.6))

        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.globalAlpha = alpha
        ctx.strokeStyle = foregroundColor
        ctx.lineWidth = 1
        ctx.stroke()
      })

      // Draw Icosahedron Vertex Nodes (delicate points)
      projectedIcoVerts.forEach(pt => {
        const depthNorm = (pt.z + icoRadius) / (2 * icoRadius)
        const alpha = Math.max(0.2, Math.min(0.9, 0.25 + depthNorm * 0.65))
        const nodeRadius = 1.2 + depthNorm * 1.5

        ctx.beginPath()
        ctx.arc(pt.x, pt.y, nodeRadius, 0, Math.PI * 2)
        ctx.globalAlpha = alpha
        ctx.fillStyle = foregroundColor
        ctx.fill()
      })

      ctx.globalAlpha = 1
      ctx.restore()

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [reduce, viewMode])

  return (
    <div className="relative flex flex-col items-center">
      {/* 3D Mathematical Instrument Stage */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="group relative flex h-64 w-64 cursor-grab select-none items-center justify-center active:cursor-grabbing sm:h-72 sm:w-72 md:h-80 md:w-80 lg:h-96 lg:w-96"
        role="region"
        aria-label="3D Sacred Geometry Mathematical Instrument. Drag or click to interact."
      >
        {/* Dynamic Canvas Layer (3D Wireframe + Armillary Gyroscope) */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Centerpiece: Framed Avatar Core with Precision Bezel & Crosshairs */}
        {viewMode === 'framed' && (
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="pointer-events-none relative z-10 flex h-36 w-36 items-center justify-center rounded-full sm:h-44 sm:w-44 md:h-52 md:w-52 lg:h-60 lg:w-60"
          >
            {/* Precision Optical Glass Border & Reticle Ring */}
            <div className="absolute inset-0 rounded-full border border-neutral-300/40 shadow-[0_4px_24px_rgba(0,0,0,0.12),inset_0_1px_2px_rgba(255,255,255,0.2)] backdrop-blur-[2px] transition-all duration-300 group-hover:border-primary/40 dark:border-neutral-700/40 dark:shadow-[0_8px_32px_rgba(0,0,0,0.6)]" />

            {/* Precision Cardinal Crosshairs (Geist Mono tick marks) */}
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-muted-foreground/60">
              00°
            </span>
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-muted-foreground/60">
              180°
            </span>
            <span className="absolute top-1/2 -left-2 -translate-y-1/2 text-[9px] font-mono text-muted-foreground/60">
              270°
            </span>
            <span className="absolute top-1/2 -right-2 -translate-y-1/2 text-[9px] font-mono text-muted-foreground/60">
              90°
            </span>

            {/* Inner Avatar Portrait */}
            <div className="relative h-[88%] w-[88%] overflow-hidden rounded-full">
              <Image
                src="/assets/stranger_head.png"
                alt="Priyanshu - developer and creative thinker"
                fill
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                priority
                loading="eager"
              />
            </div>
          </motion.div>
        )}

        {/* Pure Geometry Core Info Overlay when in 'geometry' mode */}
        {viewMode === 'geometry' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-none relative z-10 flex flex-col items-center justify-center text-center"
          >
            <span className="text-[10px] font-mono tracking-widest text-primary/80 uppercase">
              φ · 1.618033
            </span>
            <span className="text-[9px] font-mono tracking-wider text-muted-foreground/60">
              Regular Icosahedron · 30E · 12V
            </span>
          </motion.div>
        )}

        {/* Ambient Hover Interaction Hint Pill */}
        <div
          className={`pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-neutral-200/60 bg-white/70 px-2 py-0.5 text-[10px] font-mono text-neutral-600 shadow-sm backdrop-blur-md transition-opacity duration-300 dark:border-neutral-800/60 dark:bg-neutral-900/70 dark:text-neutral-400 ${
            isHovered ? 'opacity-90' : 'opacity-0'
          }`}
        >
          drag to rotate · click to impulse
        </div>
      </div>

      {/* Minimal Instrument View Toggle Control */}
      <div className="mt-2 flex items-center gap-1.5 rounded-full border border-border/60 bg-background/40 p-0.5 backdrop-blur-md">
        <button
          onClick={() => {
            setViewMode('framed')
            triggerInteraction()
          }}
          className={`rounded-full px-3 py-1 text-[11px] font-mono font-medium transition-all ${
            viewMode === 'framed'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          aria-label="Switch to framed portrait view"
        >
          Portrait
        </button>
        <button
          onClick={() => {
            setViewMode('geometry')
            triggerInteraction()
          }}
          className={`rounded-full px-3 py-1 text-[11px] font-mono font-medium transition-all ${
            viewMode === 'geometry'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
          aria-label="Switch to pure mathematical wireframe view"
        >
          Geometry (φ)
        </button>
      </div>
    </div>
  )
}
