import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement } from '@hugeicons/react'
import type { SVGProps } from 'react'

interface HugeIconProps extends SVGProps<SVGSVGElement> {
  icon: IconSvgElement
  size?: number | string
  strokeWidth?: number
}

export default function HugeIcon({ icon, size = 16, strokeWidth = 1.5, ...props }: HugeIconProps) {
  return <HugeiconsIcon icon={icon} size={size} strokeWidth={strokeWidth} {...props} />
}
