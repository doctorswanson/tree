interface HexProps {
  size: number
  fill: string
  stroke: string
  strokeWidth?: number
  glow?: string
  className?: string
  innerStroke?: string
}

const POINTS = '50,3 95,26 95,74 50,97 5,74 5,26'
// Same hexagon scaled 88% around its center — a faint inset highlight to
// suggest a glassy bevel and lift nodes off the flat background.
const INNER_POINTS = '50,8.64 89.6,28.88 89.6,71.12 50,91.36 10.4,71.12 10.4,28.88'

export default function Hex({ size, fill, stroke, strokeWidth = 2, glow, className, innerStroke = '#ffffff1f' }: HexProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      style={{ filter: glow ? `drop-shadow(${glow})` : undefined, overflow: 'visible' }}
    >
      <polygon points={POINTS} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
      <polygon points={INNER_POINTS} fill="none" stroke={innerStroke} strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
