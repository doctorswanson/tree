import { useEffect, useRef, useState } from 'react'
import type { EdgeProps } from '@xyflow/react'
import type { ArborEdgeData } from '../layout'

type FlowEdgeData = ArborEdgeData & { isSelected?: boolean }

// Half-size of each node type's visual shape, used to pull the line
// endpoints in from the raw (center-to-center) handle coordinates so they
// stop at the node's border instead of running underneath it — important
// for unranked skill nodes, whose hex fill is fully transparent.
const RADIUS: Record<FlowEdgeData['kind'], { source: number; target: number }> = {
  'root-bough': { source: 50, target: 62 },
  'bough-branch': { source: 62, target: 24 },
  'branch-node': { source: 22, target: 28 },
}

/**
 * Straight edge that "draws itself" the moment it enters the *selected*
 * focus chain (a deliberate click) — not the hover-preview chain, which
 * just nudges the static style (opacity/width/glow, already CSS-transitioned
 * by the caller). Hover fires on every pointer move across the densely
 * packed graph, so tying this reveal to hover as well restarted the sweep
 * dozens of times a second and looked like flicker; gating it on selection
 * keeps it a one-shot animation. It snaps to a single dash exactly as long
 * as the line (fully offset, so invisible), then transitions the offset to
 * 0 on the next frame so the CSS transition animates a stroke sweeping from
 * source to target. Once that sweep finishes, it hands off to the
 * continuous marching-dash "flow" style for as long as it stays selected.
 */
export default function FlowEdge({ id, sourceX, sourceY, targetX, targetY, style, data }: EdgeProps) {
  const edgeData = data as FlowEdgeData | undefined
  const isSelected = !!edgeData?.isSelected
  const r = edgeData ? RADIUS[edgeData.kind] : undefined

  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const fullLength = Math.hypot(dx, dy) || 1
  const ux = dx / fullLength
  const uy = dy / fullLength
  const sx = r ? sourceX + ux * r.source : sourceX
  const sy = r ? sourceY + uy * r.source : sourceY
  const tx = r ? targetX - ux * r.target : targetX
  const ty = r ? targetY - uy * r.target : targetY
  const length = Math.hypot(tx - sx, ty - sy)

  const [phase, setPhase] = useState<'idle' | 'hidden' | 'drawing' | 'flowing'>('idle')
  const wasSelected = useRef(false)

  useEffect(() => {
    if (isSelected && !wasSelected.current) {
      setPhase('hidden')
      const raf = requestAnimationFrame(() => setPhase('drawing'))
      wasSelected.current = true
      return () => cancelAnimationFrame(raf)
    }
    if (!isSelected) {
      wasSelected.current = false
      setPhase('idle')
    }
  }, [isSelected])

  const path = `M${sx},${sy} L${tx},${ty}`

  if (!isSelected) {
    return <path id={id} d={path} fill="none" style={style} />
  }

  const drawing = phase === 'hidden' || phase === 'drawing'
  const transitionParts = [style?.transition, drawing ? 'stroke-dashoffset 450ms ease-out' : undefined].filter(Boolean)

  return (
    <path
      id={id}
      d={path}
      fill="none"
      className={phase === 'flowing' ? 'arbor-edge-flow' : undefined}
      style={{
        ...style,
        strokeDasharray: drawing ? length : '1 7',
        strokeDashoffset: phase === 'hidden' ? length : 0,
        transition: transitionParts.join(', ') || undefined,
      }}
      onTransitionEnd={() => {
        if (phase === 'drawing') setPhase('flowing')
      }}
    />
  )
}
