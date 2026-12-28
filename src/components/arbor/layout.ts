import type { Node, Edge } from '@xyflow/react'
import type { BoughState, BranchState, NodeState } from '@/engine/types'

const BOUGH_RADIUS = 700
const BRANCH_RADIUS = 1430
const NODE_BASE_RADIUS = 1680
const NODE_RING_STEP = 130
const NODE_RINGS = 3
const OUTER_RADIUS = NODE_BASE_RADIUS + (NODE_RINGS - 1) * NODE_RING_STEP + 120

export type ArborNodeData =
  | { kind: 'root' }
  | { kind: 'bough'; bough: BoughState }
  | { kind: 'branch'; branch: BranchState; boughColor: string }
  | { kind: 'node'; node: NodeState; boughColor: string }
  | { kind: 'boughLanes'; boughs: BoughState[]; radius: number }

export type ArborEdgeData =
  | { kind: 'root-bough'; boughId: string }
  | { kind: 'bough-branch'; boughId: string; branchId: string }
  | { kind: 'branch-node'; boughId: string; branchId: string; nodeId: string }

export function buildArborGraph(boughs: BoughState[]): { nodes: Node<ArborNodeData>[]; edges: Edge<ArborEdgeData>[] } {
  const nodes: Node<ArborNodeData>[] = []
  const edges: Edge<ArborEdgeData>[] = []

  nodes.push({
    id: 'bough-lanes',
    type: 'boughLanes',
    position: { x: 0, y: 0 },
    data: { kind: 'boughLanes', boughs, radius: OUTER_RADIUS },
    draggable: false,
    selectable: false,
    zIndex: -1,
    style: { pointerEvents: 'none' },
  })

  nodes.push({
    id: 'root',
    type: 'rootNode',
    position: { x: 0, y: 0 },
    data: { kind: 'root' },
    draggable: false,
    selectable: false,
  })

  const boughCount = boughs.length

  boughs.forEach((bough, bi) => {
    const boughAngle = (bi / boughCount) * 2 * Math.PI - Math.PI / 2
    const bx = Math.cos(boughAngle) * BOUGH_RADIUS
    const by = Math.sin(boughAngle) * BOUGH_RADIUS

    nodes.push({
      id: `bough-${bough.id}`,
      type: 'boughNode',
      position: { x: bx, y: by },
      data: { kind: 'bough', bough },
      draggable: false,
    })
    edges.push({
      id: `e-root-${bough.id}`,
      source: 'root',
      target: `bough-${bough.id}`,
      type: 'flowEdge',
      data: { kind: 'root-bough', boughId: bough.id },
      style: { stroke: bough.color },
      selectable: false,
      interactionWidth: 0,
    })

    // Leaves (skill nodes) get one evenly-spaced angular slot apiece across the
    // whole bough arc, on a single shared ring — a classic radial-dendrogram
    // layout. This guarantees a fixed minimum angular gap between ANY two
    // leaves regardless of which branch they belong to, so dense boughs (e.g.
    // 6 branches / 19 nodes) can't pack two unrelated nodes on top of each
    // other the way independent per-branch fans could.
    const arcSpan = ((2 * Math.PI) / boughCount) * 0.95
    const totalLeaves = bough.branches.reduce((sum, b) => sum + b.nodes.length, 0)
    const leafGap = totalLeaves <= 1 ? 0 : arcSpan / (totalLeaves - 1)

    // Branches get their own evenly-spaced slot across the bough arc (by
    // branch count, not leaf count) rather than sitting at the centroid of
    // their leaves — branch label text is long enough that leaf-weighted
    // centroids can pull neighboring branches' labels right on top of each
    // other when one branch has far fewer leaves than its neighbor.
    const branchCount = bough.branches.length
    const branchGap = branchCount <= 1 ? 0 : arcSpan / (branchCount - 1)

    let leafIndex = 0
    bough.branches.forEach((branch, brI) => {
      const leafAngles = branch.nodes.map((_, ni) => {
        const globalIndex = leafIndex + ni
        return boughAngle + (globalIndex - (totalLeaves - 1) / 2) * leafGap
      })
      leafIndex += branch.nodes.length

      const branchAngle = boughAngle + (brI - (branchCount - 1) / 2) * branchGap
      const bxx = bx + Math.cos(branchAngle) * BRANCH_RADIUS
      const byy = by + Math.sin(branchAngle) * BRANCH_RADIUS

      nodes.push({
        id: `branch-${branch.id}`,
        type: 'branchNode',
        position: { x: bxx, y: byy },
        data: { kind: 'branch', branch, boughColor: bough.color },
        draggable: false,
        selectable: false,
      })
      edges.push({
        id: `e-${bough.id}-${branch.id}`,
        source: `bough-${bough.id}`,
        target: `branch-${branch.id}`,
        type: 'flowEdge',
        data: { kind: 'bough-branch', boughId: bough.id, branchId: branch.id },
        style: { stroke: bough.color },
        selectable: false,
        interactionWidth: 0,
      })

      branch.nodes.forEach((node, ni) => {
        const globalIndex = leafIndex - branch.nodes.length + ni
        const nodeAngle = leafAngles[ni]
        // Stagger leaves across a few concentric rings (cycling by global
        // index) instead of one shared ring. Adjacent leaves in angle land on
        // different rings, so radial offset — not just angular gap — keeps
        // them apart. That lets a dense bough (19 leaves in a ~26° wedge)
        // stay close to the bough instead of needing a huge single radius.
        const ringRadius = NODE_BASE_RADIUS + (globalIndex % NODE_RINGS) * NODE_RING_STEP
        const nx = bx + Math.cos(nodeAngle) * ringRadius
        const ny = by + Math.sin(nodeAngle) * ringRadius

        nodes.push({
          id: node.id,
          type: 'skillNode',
          position: { x: nx, y: ny },
          data: { kind: 'node', node, boughColor: bough.color },
          draggable: false,
        })
        edges.push({
          id: `e-${branch.id}-${node.id}`,
          source: `branch-${branch.id}`,
          target: node.id,
          type: 'flowEdge',
          data: { kind: 'branch-node', boughId: bough.id, branchId: branch.id, nodeId: node.id },
          style: { stroke: bough.color },
          selectable: false,
          interactionWidth: 0,
        })
      })
    })
  })

  return { nodes, edges }
}
