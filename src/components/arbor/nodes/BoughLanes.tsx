import type { NodeProps, Node } from '@xyflow/react'
import type { BoughState } from '@/engine/types'

type Data = { kind: 'boughLanes'; boughs: BoughState[]; radius: number }

/**
 * Decorative backdrop: one faint color-coded wedge per bough, radiating from
 * the root and fading out toward the leaf ring, so the radial layout reads
 * as distinct "lanes" instead of one undifferentiated starburst. Rendered as
 * a node (not a Background layer) so it pans/zooms in lockstep with the
 * graph it's tinting.
 */
export default function BoughLanes({ data }: NodeProps<Node<Data>>) {
  const { boughs, radius } = data
  const step = 360 / boughs.length
  const stops = boughs.map((b, i) => `${b.color}1f ${i * step}deg ${(i + 1) * step}deg`).join(', ')
  const size = radius * 2
  const mask = 'radial-gradient(circle, transparent 0%, rgba(0,0,0,0.5) 20%, rgba(0,0,0,0.9) 58%, transparent 100%)'

  return (
    <div
      className="pointer-events-none"
      style={{
        width: size,
        height: size,
        marginLeft: -radius,
        marginTop: -radius,
        background: `conic-gradient(from ${-step / 2}deg, ${stops})`,
        WebkitMaskImage: mask,
        maskImage: mask,
      }}
    />
  )
}
