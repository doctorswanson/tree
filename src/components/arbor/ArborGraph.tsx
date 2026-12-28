import { useMemo, useCallback, useState, useEffect } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  useReactFlow,
  type Node as RFNode,
  type OnMove,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ChevronRight, X } from 'lucide-react'
import type { BoughState } from '@/engine/types'
import { buildArborGraph, type ArborNodeData } from './layout'
import { chainFromArborData, edgeInChain, inChain, type FocusChain } from './focusChain'
import { EDGE_BASE_OPACITY, ZOOM_REVEAL_THRESHOLD, ZOOM_REVEAL_FLOOR } from './visual'
import RootNode from './nodes/RootNode'
import BoughNode from './nodes/BoughNode'
import BranchNode from './nodes/BranchNode'
import SkillNode from './nodes/SkillNode'
import BoughLanes from './nodes/BoughLanes'
import FlowEdge from './edges/FlowEdge'
import ArborHelp from './ArborHelp'

const nodeTypes = {
  rootNode: RootNode,
  boughNode: BoughNode,
  branchNode: BranchNode,
  skillNode: SkillNode,
  boughLanes: BoughLanes,
}

const edgeTypes = {
  flowEdge: FlowEdge,
}

export type ArborSelection = { kind: 'node'; id: string } | { kind: 'bough'; id: string } | null

interface Props {
  boughs: BoughState[]
  selection: ArborSelection
  onSelect: (selection: ArborSelection) => void
}

function rfNodeInChain(n: RFNode<ArborNodeData>, chain: FocusChain): boolean {
  if (n.data.kind === 'boughLanes') return false
  if (n.data.kind === 'root') return true
  if (n.data.kind === 'bough') return inChain('bough', { boughId: n.data.bough.id }, chain)
  if (n.data.kind === 'branch') return inChain('branch', { boughId: n.data.branch.boughId, branchId: n.data.branch.id }, chain)
  return inChain('node', { boughId: n.data.node.boughId, branchId: n.data.node.branchId, nodeId: n.data.node.id }, chain)
}

function describeFocusData(data: ArborNodeData | null): string | null {
  if (!data) return null
  if (data.kind === 'boughLanes') return null
  if (data.kind === 'root') return 'the arbor — your whole tree'
  if (data.kind === 'bough') return `${data.bough.name} — ${data.bough.focusState} · ${data.bough.totalXP} xp`
  if (data.kind === 'branch') return `${data.branch.name} branch — ${data.branch.layer}`
  const n = data.node
  return `${n.name} — ${n.achieved ? 'achieved' : `rank ${n.rank}/3`}${n.repeatable ? ` · ${n.xp} xp` : ''} · ${n.focusState}`
}

function ArborGraphInner({ boughs, selection, onSelect }: Props) {
  const { nodes, edges } = useMemo(() => buildArborGraph(boughs), [boughs])
  const [hoveredData, setHoveredData] = useState<ArborNodeData | null>(null)
  const [zoom, setZoom] = useState(1)
  const { fitView, zoomIn, zoomOut } = useReactFlow()

  const nodeLookup = useMemo(() => {
    const map: Record<string, { boughId: string; branchId: string; name: string }> = {}
    for (const b of boughs) for (const br of b.branches) for (const n of br.nodes) map[n.id] = { boughId: n.boughId, branchId: n.branchId, name: n.name }
    return map
  }, [boughs])

  const boughLookup = useMemo(() => {
    const map: Record<string, BoughState> = {}
    for (const b of boughs) map[b.id] = b
    return map
  }, [boughs])

  const selectionChain: FocusChain = useMemo(() => {
    if (!selection) return null
    if (selection.kind === 'bough') return { boughId: selection.id }
    const ids = nodeLookup[selection.id]
    return ids ? { boughId: ids.boughId, branchId: ids.branchId, nodeId: selection.id } : null
  }, [selection, nodeLookup])

  const hoveredChain = useMemo(() => chainFromArborData(hoveredData), [hoveredData])
  const effectiveChain = hoveredChain ?? selectionChain
  const zoomedOut = zoom < ZOOM_REVEAL_THRESHOLD

  const boughFocusLookup = useMemo(() => {
    const map: Record<string, BoughState['focusState']> = {}
    for (const b of boughs) map[b.id] = b.focusState
    return map
  }, [boughs])
  const branchFocusLookup = useMemo(() => {
    const map: Record<string, BoughState['branches'][number]['focusState']> = {}
    for (const b of boughs) for (const br of b.branches) map[br.id] = br.focusState
    return map
  }, [boughs])
  const nodeFocusLookup = useMemo(() => {
    const map: Record<string, BoughState['branches'][number]['nodes'][number]['focusState']> = {}
    for (const b of boughs) for (const br of b.branches) for (const n of br.nodes) map[n.id] = n.focusState
    return map
  }, [boughs])

  const styledEdges = useMemo(() => {
    return edges.map((edge) => {
      const d = edge.data
      const fs = !d
        ? 'locked'
        : d.kind === 'root-bough'
          ? boughFocusLookup[d.boughId] ?? 'available'
          : d.kind === 'bough-branch'
            ? branchFocusLookup[d.branchId] ?? 'available'
            : nodeFocusLookup[d.nodeId] ?? 'locked'

      // Root→bough spokes are the tree's permanent skeleton (only 13 of
      // them) — keep them bold and color-coded at all times, like the
      // reference mock, instead of fading them down with focus-state the
      // way the much denser branch/leaf edges need to for declutter.
      const isSpoke = d?.kind === 'root-bough'
      let opacity = isSpoke ? 0.6 : EDGE_BASE_OPACITY[fs]
      let strokeWidth = isSpoke ? 2.2 : 1.8
      let isInChain = false

      if (effectiveChain) {
        if (edgeInChain(edge, effectiveChain)) {
          opacity = 0.9
          strokeWidth = isSpoke ? 3.4 : 3
          isInChain = true
        } else {
          opacity = isSpoke ? 0.3 : Math.min(opacity, 0.05)
        }
      }
      if (zoomedOut) opacity = Math.max(opacity, ZOOM_REVEAL_FLOOR)

      // Only a deliberate click (not hover-preview) triggers FlowEdge's
      // one-shot "draw" sweep — see FlowEdge.tsx for why.
      const isSelected = !!selectionChain && edgeInChain(edge, selectionChain)
      const color = (edge.style as { stroke?: string } | undefined)?.stroke ?? '#39ff8a'

      return {
        ...edge,
        data: { ...edge.data, isSelected } as typeof edge.data & { isSelected: boolean },
        style: {
          ...edge.style,
          strokeOpacity: opacity,
          strokeWidth,
          strokeDasharray: isInChain ? '1 7' : '1 5',
          filter: isInChain ? `drop-shadow(0 0 6px ${color})` : undefined,
          vectorEffect: 'non-scaling-stroke' as const,
          transition: 'stroke-opacity 250ms ease-in-out, stroke-width 250ms ease-in-out, filter 250ms ease-in-out',
        },
      }
    })
  }, [edges, effectiveChain, selectionChain, zoomedOut, boughFocusLookup, branchFocusLookup, nodeFocusLookup])

  const styledNodes = useMemo(() => {
    if (!effectiveChain) return nodes
    return nodes.map((n) => {
      if (n.data.kind === 'boughLanes') return n
      if (n.data.kind === 'root') return n
      const dim = !rfNodeInChain(n, effectiveChain)
      return { ...n, data: { ...n.data, dim } }
    })
  }, [nodes, effectiveChain])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: RFNode<ArborNodeData>) => {
      if (node.data.kind === 'node') onSelect({ kind: 'node', id: node.data.node.id })
      else if (node.data.kind === 'bough') onSelect({ kind: 'bough', id: node.data.bough.id })
    },
    [onSelect]
  )

  const handlePaneClick = useCallback(() => onSelect(null), [onSelect])

  const handleNodeMouseEnter = useCallback((_: React.MouseEvent, node: RFNode<ArborNodeData>) => {
    setHoveredData(node.data)
  }, [])
  const handleNodeMouseLeave = useCallback(() => setHoveredData(null), [])
  const handleMove: OnMove = useCallback((_, viewport) => setZoom(viewport.zoom), [])

  // Drill into a bough on select; otherwise frame just the root + bough ring
  // (the categorical "overview" level) rather than the entire 180-leaf
  // graph — fitting everything forces a tiny zoom that makes the whole tree
  // look faint and indistinct. Branches/leaves are still there, just outside
  // the default frame until you zoom or drill into a bough.
  useEffect(() => {
    if (selection?.kind === 'bough') {
      const ids = ['root', `bough-${selection.id}`, ...nodes.filter((n) => rfNodeInChain(n, { boughId: selection.id })).map((n) => n.id)]
      fitView({ nodes: ids.map((id) => ({ id })), duration: 500, padding: 0.25, maxZoom: 1 })
    } else if (selection === null) {
      const ids = ['root', ...boughs.map((b) => `bough-${b.id}`)]
      fitView({ nodes: ids.map((id) => ({ id })), duration: 500, padding: 0.3 })
    }
  }, [selection, fitView, nodes, boughs])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onSelect(null)
      else if (e.key === '+' || e.key === '=') zoomIn({ duration: 200 })
      else if (e.key === '-' || e.key === '_') zoomOut({ duration: 200 })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onSelect, zoomIn, zoomOut])

  const previewText = describeFocusData(hoveredData) ?? (selection?.kind === 'bough' ? describeFocusData({ kind: 'bough', bough: boughLookup[selection.id] }) : null)

  return (
    <div className="relative w-full h-full bg-grid">
      <ReactFlow
        nodes={styledNodes}
        edges={styledEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        onNodeMouseEnter={handleNodeMouseEnter}
        onNodeMouseLeave={handleNodeMouseLeave}
        onMove={handleMove}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        edgesReconnectable={false}
        elementsSelectable
        minZoom={0.15}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#1c2630" gap={32} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>

      {/* Breadcrumb / back-out control */}
      <div className="absolute top-3 left-3 flex items-center gap-1.5 font-mono text-[11px] pointer-events-none select-none">
        <button
          className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-shadow/60 bg-panel/80 text-mist hover:text-accent hover:border-accent/50 transition-colors"
          onClick={() => onSelect(null)}
        >
          <span className="text-accent">{'>_'}</span> arbor
        </button>
        {selection && (() => {
          const boughId = selection.kind === 'bough' ? selection.id : nodeLookup[selection.id]?.boughId
          const bough = boughId ? boughLookup[boughId] : undefined
          return (
            <>
              <ChevronRight size={13} className="text-meta" />
              <button
                className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-shadow/60 bg-panel/80 hover:border-accent/50 transition-colors"
                style={{ color: bough?.color }}
                onClick={() => boughId && onSelect({ kind: 'bough', id: boughId })}
              >
                {bough?.name ?? 'bough'}
              </button>
              {selection.kind === 'node' && (
                <>
                  <ChevronRight size={13} className="text-meta" />
                  <span className="px-2.5 py-1 rounded-md border border-shadow/40 bg-panel/60 text-starlight">
                    {nodeLookup[selection.id]?.name ?? 'node'}
                  </span>
                </>
              )}
            </>
          )
        })()}
        {selection && (
          <button
            className="pointer-events-auto flex items-center justify-center w-6 h-6 rounded-md border border-shadow/60 bg-panel/80 text-meta hover:text-danger hover:border-danger/50 transition-colors ml-1"
            onClick={() => onSelect(null)}
            title="clear selection (esc)"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Live hover/selection readout */}
      <div className="absolute top-3 right-3 max-w-xs pointer-events-none select-none">
        {previewText && (
          <p className="font-mono text-[11px] px-2.5 py-1.5 rounded-md border border-shadow/60 bg-panel/80 text-starlight text-right animate-fade-in">
            {previewText}
          </p>
        )}
      </div>

      <p className="absolute bottom-3 left-3 font-mono text-[10px] text-meta pointer-events-none select-none">
        hover a node to trace its path · click empty space or press Esc to reset
      </p>

      <ArborHelp boughs={boughs} />
    </div>
  )
}

export default function ArborGraph(props: Props) {
  return (
    <ReactFlowProvider>
      <ArborGraphInner {...props} />
    </ReactFlowProvider>
  )
}
