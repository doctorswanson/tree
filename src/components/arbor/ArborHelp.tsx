import { useState } from 'react'
import { HelpCircle, X, Lock, Check } from 'lucide-react'
import type { BoughState } from '@/engine/types'
import { BOUGH_ICONS } from './boughIcons'

interface Props {
  boughs: BoughState[]
}

const SHORTCUTS: [string, string][] = [
  ['hover a node', 'preview its dependency path'],
  ['click a node / bough', 'select it and draw its path'],
  ['click empty space', 'clear the selection'],
  ['esc', 'clear the selection'],
  ['scroll / pinch', 'zoom in or out'],
  ['+ / =', 'zoom in'],
  ['-', 'zoom out'],
  ['drag', 'pan the canvas'],
]

export default function ArborHelp({ boughs }: Props) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'legend' | 'shortcuts'>('legend')

  return (
    <div className="absolute bottom-3 right-3 flex flex-col items-end gap-2">
      {open && (
        <div className="w-72 max-h-[70vh] flex flex-col rounded-md border border-shadow/60 bg-panel/95 backdrop-blur-sm shadow-lg animate-fade-in overflow-hidden">
          <div className="flex items-center border-b border-shadow/60 shrink-0">
            {(['legend', 'shortcuts'] as const).map((t) => (
              <button
                key={t}
                className={`flex-1 px-3 py-2 font-mono text-[11px] tracking-wide transition-colors ${
                  tab === t ? 'text-accent bg-accent/10' : 'text-meta hover:text-mist'
                }`}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
            <button
              className="px-2.5 py-2 text-meta hover:text-danger transition-colors"
              onClick={() => setOpen(false)}
              title="close"
            >
              <X size={14} />
            </button>
          </div>

          <div className="overflow-y-auto scroll-area p-3 flex flex-col gap-3">
            {tab === 'legend' ? (
              <>
                <div>
                  <p className="font-mono text-[10px] text-meta uppercase tracking-wider mb-1.5">shapes</p>
                  <ul className="flex flex-col gap-1.5 font-mono text-[11px] text-mist">
                    <li>hexagon — bough, root, or skill node</li>
                    <li>pill — branch grouping label</li>
                    <li>wedge backdrop — a bough's territory, radiating from the root</li>
                  </ul>
                </div>
                <div>
                  <p className="font-mono text-[10px] text-meta uppercase tracking-wider mb-1.5">status</p>
                  <ul className="flex flex-col gap-1.5 font-mono text-[11px] text-mist">
                    <li className="flex items-center gap-1.5">
                      <Lock size={11} className="text-meta shrink-0" /> dim, no glow — locked
                    </li>
                    <li>medium brightness — available next step</li>
                    <li>full brightness + glow — active / started</li>
                    <li className="flex items-center gap-1.5">
                      <Check size={11} className="text-accent shrink-0" /> badge — rank maxed
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="font-mono text-[10px] text-meta uppercase tracking-wider mb-1.5">boughs</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {boughs.map((b) => {
                      const Icon = BOUGH_ICONS[b.id]
                      return (
                        <div key={b.id} className="flex items-center gap-1.5 font-mono text-[10px]" style={{ color: b.color }}>
                          {Icon && <Icon size={12} strokeWidth={1.75} />}
                          <span className="truncate">{b.name}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </>
            ) : (
              <ul className="flex flex-col gap-2 font-mono text-[11px]">
                {SHORTCUTS.map(([key, desc]) => (
                  <li key={key} className="flex items-center justify-between gap-3">
                    <span className="px-1.5 py-0.5 rounded border border-shadow/60 bg-void/60 text-accent shrink-0">{key}</span>
                    <span className="text-mist text-right">{desc}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <button
        className="pointer-events-auto flex items-center justify-center w-8 h-8 rounded-md border border-shadow/60 bg-panel/80 text-mist hover:text-accent hover:border-accent/50 transition-colors"
        onClick={() => setOpen((o) => !o)}
        title="legend & keyboard shortcuts"
      >
        <HelpCircle size={15} />
      </button>
    </div>
  )
}
