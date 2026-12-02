'use client'

import { useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import type { ReactNode } from 'react'

interface MagneticTagProps {
  label: string
  selected?: boolean
  onClick?: () => void
  disabled?: boolean
  icon?: ReactNode
  ariaLabel?: string
}

export default function MagneticTag({
  label,
  selected = false,
  onClick,
  disabled = false,
  icon,
  ariaLabel,
}: MagneticTagProps) {
  const reduce = useReducedMotion()
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 })
  const spring = { damping: 18, stiffness: 220, mass: 0.6 }
  const mouseX = useSpring(useMotionValue(0), spring)
  const mouseY = useSpring(useMotionValue(0), spring)
  const rotateX = useSpring(useMotionValue(0), spring)
  const rotateY = useSpring(useMotionValue(0), spring)

  const handleMouseMove = (event: React.MouseEvent<HTMLSpanElement>) => {
    if (reduce) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left - rect.width / 2
    const y = event.clientY - rect.top - rect.height / 2
    mouseX.set(x * 0.18)
    mouseY.set(y * 0.18)
    rotateX.set(-y * 0.4)
    rotateY.set(x * 0.4)
    setGlare({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
      opacity: 0.45,
    })
  }

  const handleMouseLeave = () => {
    mouseX.set(0)
    mouseY.set(0)
    rotateX.set(0)
    rotateY.set(0)
    setGlare(previous => ({ ...previous, opacity: 0 }))
  }

  return (
    <motion.span
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        reduce
          ? {}
          : {
              x: mouseX,
              y: mouseY,
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
      }
      whileHover={reduce ? {} : { scale: 1.06, z: 8 }}
      className="relative inline-flex perspective-[600px]"
    >
      <span
        className={`relative inline-flex items-center overflow-hidden rounded-full border px-3 py-1 text-xs font-medium shadow-[0_3px_8px_rgba(0,0,0,0.06),inset_0_1px_1px_rgba(255,255,255,0.8)] backdrop-blur-md transition-colors dark:shadow-[0_4px_10px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.1)] ${
          selected
            ? 'border-primary/40 bg-primary/15 text-foreground'
            : 'text-muted-foreground border-neutral-200/80 bg-neutral-50/75 dark:border-neutral-700/80 dark:bg-neutral-900/60'
        } ${onClick && !disabled ? 'hover:text-primary cursor-pointer' : ''}`}
      >
        <span
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.32), transparent 70%)`,
            opacity: glare.opacity,
          }}
        />
        {onClick ? (
          <button
            type="button"
            onClick={onClick}
            aria-label={ariaLabel}
            aria-pressed={selected}
            disabled={disabled}
            className="focus-visible:outline-primary relative z-10 inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait"
          >
            {icon}
            {label}
          </button>
        ) : (
          <span className="relative z-10 inline-flex items-center gap-1.5">
            {icon}
            {label}
          </span>
        )}
      </span>
    </motion.span>
  )
}
