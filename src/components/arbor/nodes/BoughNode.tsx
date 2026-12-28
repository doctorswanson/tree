import { Handle, Position, type NodeProps, type Node } from '@xyflow/react'
import type { BoughState } from '@/engine/types'
import { DIM_MULTIPLIER } from '../visual'
import { BOUGH_ICONS } from '../boughIcons'
import Hex from './Hex'

type Data = { kind: 'bough'; bough: BoughState; dim?: boolean }

const SIZE = 148

export default function BoughNode({ data, selected }: NodeProps<Node<Data>>) {
  const { bough, dim } = data
  const Icon = BOUGH_ICONS[bough.id]

  // Boughs are permanent categories, not gated content — they stay vivid
  // and glowing at full strength regardless of lock state (matching the
  // reference design); only the hover/select "trace" dim multiplier and the
  // selected/active tiers vary their intensity.
  const opacity = dim ? 0.94 * DIM_MULTIPLIER : 0.94
  const strokeAlpha = selected ? 'ff' : bough.focusState === 'active' ? 'ee' : 'b0'
  const glow = dim
    ? undefined
    : selected
      ? `0 0 32px ${bough.color}dd`
      : bough.focusState === 'active'
        ? `0 0 20px ${bough.color}99`
        : `0 0 14px ${bough.color}66`

  return (
    <div
      className="relative flex items-center justify-center cursor-pointer transition-all hover:scale-105"
      style={{ width: SIZE, height: SIZE, opacity }}
      title={`${bough.name} — ${bough.nodesMaxed}/${bough.totalNodes} maxed — ${bough.focusState.toUpperCase()}`}
    >
      <Handle type="target" position={Position.Top} style={{ opacity: 0, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
      <Hex
        size={SIZE}
        fill={`${bough.color}33`}
        stroke={`${bough.color}${strokeAlpha}`}
        strokeWidth={selected ? 3 : 2.25}
        glow={glow}
        className="absolute inset-0"
      />
      <div className="relative flex flex-col items-center gap-1 pointer-events-none px-2">
        {Icon && <Icon size={26} strokeWidth={1.75} style={{ color: bough.color }} />}
        <span className="font-mono text-sm font-semibold tracking-wide text-center uppercase" style={{ color: bough.color }}>
          {bough.name}
        </span>
        <span className="font-mono text-[10px] text-mist">{bough.nodesMaxed}/{bough.totalNodes}</span>
      </div>
    </div>
  )
}
