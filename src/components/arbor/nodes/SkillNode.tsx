import { Handle, Position, type NodeProps, type Node } from '@xyflow/react'
import { Award, Check, Lock } from 'lucide-react'
import type { NodeState } from '@/engine/types'
import { FOCUS_OPACITY, DIM_MULTIPLIER } from '../visual'
import { BOUGH_ICONS } from '../boughIcons'
import Hex from './Hex'

type Data = { kind: 'node'; node: NodeState; boughColor: string; dim?: boolean }

const SIZE = 62
const FILL_ALPHA = ['00', '2a', '55', '80']

export default function SkillNode({ data, selected }: NodeProps<Node<Data>>) {
  const { node, boughColor, dim } = data
  const active = node.rank > 0 || node.achieved
  const completed = node.rank === 3
  const started = node.logCount > 0 || node.achieved
  const baseOpacity = FOCUS_OPACITY[node.focusState]
  const opacity = dim ? baseOpacity * DIM_MULTIPLIER : baseOpacity
  // Locked children always read as a padlock — a category icon at low
  // opacity doesn't communicate "locked" at a glance. Unlocked nodes keep
  // showing their category/achievement icon.
  const Icon = node.focusState === 'locked' ? Lock : node.repeatable ? BOUGH_ICONS[node.boughId] : Award

  const stroke = active ? boughColor : node.focusState === 'available' ? `${boughColor}88` : `${boughColor}45`
  const glow = dim
    ? undefined
    : selected
      ? `0 0 16px ${boughColor}`
      : completed
        ? `0 0 10px ${boughColor}aa, 0 0 2px ${boughColor}`
        : active
          ? `0 0 8px ${boughColor}77`
          : started
            ? `0 0 5px ${boughColor}55`
            : node.focusState === 'available'
              ? `0 0 4px ${boughColor}33`
              : undefined

  const tooltip = `${node.name}\n${node.achieved ? 'Achieved' : `Rank ${node.rank}/3`}${
    node.repeatable ? ` · ${node.xp} XP · logged ${node.logCount}×` : ''
  }`

  return (
    <div
      className="flex flex-col items-center w-24 cursor-pointer group transition-opacity"
      style={{ opacity }}
      title={tooltip}
    >
      <div
        className="relative flex items-center justify-center transition-transform group-hover:scale-110"
        style={{ width: SIZE, height: SIZE }}
      >
        <Handle type="target" position={Position.Top} style={{ opacity: 0, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
        <Hex
          size={SIZE}
          fill={`${boughColor}${FILL_ALPHA[node.rank]}`}
          stroke={selected ? stroke : stroke}
          strokeWidth={selected ? 2.5 : 1.75}
          glow={selected ? `0 0 16px ${boughColor}, 0 0 0 1px #e7f6eeaa` : glow}
          className="absolute inset-0"
        />
        <Icon
          size={22}
          strokeWidth={1.75}
          className="relative pointer-events-none"
          style={{ color: active ? stroke : started ? `${boughColor}aa` : '#56666a' }}
        />
        {completed && !dim && (
          <div
            className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border"
            style={{ backgroundColor: '#0c1216', borderColor: boughColor, boxShadow: `0 0 4px ${boughColor}` }}
          >
            <Check size={10} strokeWidth={3} style={{ color: boughColor }} />
          </div>
        )}
      </div>
      <span
        className={`font-mono text-[10px] mt-1.5 text-center leading-tight opacity-0 group-hover:opacity-100 transition-opacity ${
          active ? 'text-mist' : node.focusState === 'available' ? 'text-mist/80' : 'text-meta'
        }`}
      >
        {node.name}
      </span>
    </div>
  )
}
