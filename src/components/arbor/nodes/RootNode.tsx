import { Handle, Position } from '@xyflow/react'
import { Sprout } from 'lucide-react'
import Hex from './Hex'

const SIZE = 140

export default function RootNode() {
  return (
    <div className="relative flex items-center justify-center animate-pulse-glow" style={{ width: SIZE, height: SIZE }}>
      <Handle type="source" position={Position.Top} style={{ opacity: 0, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
      <Hex
        size={SIZE}
        fill="#39ff8a1f"
        stroke="#39ff8a"
        strokeWidth={3}
        glow="0 0 30px #39ff8acc"
        innerStroke="#7df9ff99"
        className="absolute inset-0"
      />
      <div className="relative flex flex-col items-center gap-1.5 pointer-events-none">
        <Sprout size={32} strokeWidth={1.75} className="text-accent" />
        <span className="font-mono text-xs font-semibold tracking-[0.25em] text-accent uppercase">Arbor</span>
      </div>
    </div>
  )
}
