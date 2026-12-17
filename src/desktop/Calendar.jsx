import { useEffect, useRef } from 'react'
import { AlertTriangle, Smartphone } from 'lucide-react'
import { PLANNED } from '../domain/fixtures.js'
import { entryEnd, entryMinutes } from '../domain/entries.js'
import { fmtClock, fmtDur } from '../domain/format.js'
import { useTasks } from '../store.jsx'
import { TaskMark } from '../ui/TaskMark.jsx'
import { cx } from '../ui/cx.js'

const START_H = 0
const END_H = 24
const HOUR = 64
const PAD = 12
const TOP = START_H * 60
const BOTTOM = END_H * 60
const y = (m) => ((Math.min(Math.max(m, TOP), BOTTOM) - TOP) / 60) * HOUR

function layoutColumns(entries, now) {
  const sorted = [...entries].sort((a, b) => a.start - b.start)
  const out = {}
  let cluster = []
  let clusterEnd = -Infinity
  const flush = () => {
    const cols = []
    for (const e of cluster) {
      let c = cols.findIndex((end) => end <= e.start)
      if (c === -1) {
        c = cols.length
        cols.push(0)
      }
      cols[c] = entryEnd(e, now)
      out[e.id] = { col: c }
    }
    for (const e of cluster) out[e.id].cols = cols.length
    cluster = []
  }
  for (const e of sorted) {
    if (cluster.length && e.start >= clusterEnd) flush()
    cluster.push(e)
    clusterEnd = Math.max(clusterEnd, entryEnd(e, now))
  }
  flush()
  return out
}

export function Calendar({ entries, issues, focus, now, showAlerts, onOpenIssues }) {
  const tasks = useTasks()
  const cols = layoutColumns(entries, now)
  const issueIds = new Set(issues.flatMap((i) => i.ids))
  const gaps = issues.filter((i) => i.type === 'gap')
  const focusIds = focus ? new Set(focus.ids) : null
  const height = (END_H - START_H) * HOUR
  const alertFrom = issues.length ? Math.min(...issues.map((i) => i.from)) : null
  const alertTo = issues.length ? Math.max(...issues.map((i) => i.to)) : null
  const scrollRef = useRef(null)

  // Open on the working afternoon, and bring whatever a step is about into view.
  const scrollTarget = focus ? focus.from : 12 * 60
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const top = PAD + y(scrollTarget) - HOUR / 2
    const visible = top >= el.scrollTop && top + HOUR * 2 <= el.scrollTop + el.clientHeight
    if (!visible) el.scrollTo({ top, behavior: el.dataset.ready ? 'smooth' : 'auto' })
    el.dataset.ready = '1'
  }, [scrollTarget])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid grid-cols-[56px_1fr_1fr_36px] border-b border-line text-[13px] text-muted">
        <div />
        <div className="px-3 py-2.5">Planned</div>
        <div className="flex items-center justify-between px-3 py-1.5">
          <span>Tracked</span>
          {showAlerts && issues.length > 0 && (
            <button
              type="button"
              onClick={onOpenIssues}
              className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-warn-tint px-2 text-[13px] font-medium text-warn-ink hover:bg-warn-tint-hover"
            >
              <AlertTriangle size={14} aria-hidden />
              {issues.length} to check
            </button>
          )}
        </div>
        <div />
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative grid grid-cols-[56px_1fr_1fr_36px] py-3" style={{ height: height + PAD * 2 }}>
          {/* hour grid */}
          {Array.from({ length: END_H - START_H + 1 }, (_, i) => (
            <div key={i} className="pointer-events-none absolute inset-x-0" style={{ top: PAD + i * HOUR }}>
              <span className="absolute left-0 w-[48px] -translate-y-1/2 text-right text-xs text-muted tabular-nums">
                {String((START_H + i) % 24).padStart(2, '0')}:00
              </span>
              <div className="ml-[56px] mr-[36px] border-t border-line" />
            </div>
          ))}

          <div />

          {/* planned lane */}
          <div className="relative border-l border-line" style={{ height }}>
            {PLANNED.map((p) => (
              <div
                key={p.id}
                className={cx(
                  'absolute inset-x-2 rounded-md border border-dashed px-2.5 py-2 transition-opacity',
                  focus && focus.type !== 'gap' && 'opacity-50',
                )}
                style={{
                  top: y(p.start) + 2,
                  height: y(p.end) - y(p.start) - 4,
                  borderColor: `color-mix(in srgb, ${tasks[p.task].color} 60%, transparent)`,
                }}
              >
                <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                  <TaskMark task={p.task} />
                  {tasks[p.task].name}
                </div>
                <div className="mt-0.5 text-xs text-muted tabular-nums">
                  {fmtClock(p.start)}–{fmtClock(p.end)}
                </div>
              </div>
            ))}
          </div>

          {/* tracked lane */}
          <div className="relative border-x border-line" style={{ height }}>
            {gaps.map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={showAlerts ? onOpenIssues : undefined}
                tabIndex={showAlerts ? 0 : -1}
                className={cx(
                  'absolute inset-x-2 flex items-center justify-center rounded-md border border-dashed border-warn bg-warn-tint/50 text-xs text-warn-ink',
                  focus && focus.key !== g.key && 'opacity-60',
                  !showAlerts && 'cursor-default',
                )}
                style={{ top: y(g.from) + 2, height: y(g.to) - y(g.from) - 4 }}
              >
                Nothing tracked · {fmtDur(g.to - g.from)}
              </button>
            ))}

            {entries.map((e) => (
              <Block
                key={e.id}
                entry={e}
                now={now}
                layout={cols[e.id]}
                flagged={showAlerts ? issueIds.has(e.id) : focusIds?.has(e.id)}
                dimmed={focusIds && !focusIds.has(e.id) && !e.preview}
                onClick={showAlerts && issueIds.has(e.id) ? onOpenIssues : undefined}
              />
            ))}
          </div>

          {/* alert bracket */}
          <div className="relative" style={{ height }}>
            {showAlerts && alertFrom != null && (
              <button
                type="button"
                onClick={onOpenIssues}
                aria-label={`${issues.length} problems with yesterday afternoon`}
                className="group absolute left-2 w-5"
                style={{ top: y(alertFrom) + 2, height: Math.max(y(alertTo) - y(alertFrom) - 4, 24) }}
              >
                <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded bg-warn group-hover:w-1" />
                <span className="absolute left-1/2 top-0 grid size-5 -translate-x-1/2 place-items-center rounded-full bg-warn text-white">
                  <AlertTriangle size={11} aria-hidden strokeWidth={2.5} />
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Block({ entry: e, now, layout, flagged, dimmed, onClick }) {
  const tasks = useTasks()
  const running = e.end == null
  const top = y(e.start) + 1
  const bottom = y(entryEnd(e, now))
  const h = Math.max(bottom - top - 2, 22)
  const compact = h < 40 && !e.split
  const { col = 0, cols = 1 } = layout ?? {}
  const t = tasks[e.task]
  const Tag = onClick ? 'button' : 'div'
  const clipped = running && entryEnd(e, now) > BOTTOM

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx(
        'absolute flex flex-col overflow-hidden rounded-md px-2 text-left transition-[opacity,box-shadow] duration-200',
        // Short blocks centre their single line; taller ones stack from the top.
        compact ? 'justify-center' : 'justify-start py-1.5',
        flagged && 'ring-2 ring-warn ring-offset-1',
        e.preview && 'outline outline-1 outline-dashed outline-accent',
        dimmed && 'opacity-60',
        clipped && 'rounded-b-none',
      )}
      style={{
        top,
        height: h,
        left: `calc(${(col / cols) * 100}% + 8px)`,
        width: `calc(${100 / cols}% - ${cols > 1 ? 10 : 16}px)`,
        background: t.tint,
      }}
    >
      <div className="flex items-center gap-1.5 leading-5">
        {!e.split && <TaskMark task={e.task} />}
        <span className="truncate text-[13px] font-medium text-ink">{e.split ? 'Two tasks in parallel' : e.description}</span>
        {!e.split && <span className="sr-only">, {t.name}</span>}
        {/* Times are shown by position on the grid; screen readers get them as text. */}
        <span className="sr-only">
          , {fmtClock(e.start)} to {running ? 'now' : fmtClock(e.end)}
        </span>
        {e.device === 'phone' && <Smartphone size={12} className="shrink-0 text-muted" aria-label="Tracked on phone" />}
        <span className="ml-auto shrink-0 pl-1 text-xs font-medium text-ink tabular-nums">{fmtDur(entryMinutes(e, now))}</span>
      </div>
      {e.split && (
        <div className="mt-1 space-y-0.5">
          {e.split.map((p, i) => (
            <div key={i} className="flex items-center gap-1.5 text-xs text-muted">
              <TaskMark task={p.task} />
              <span className="truncate">{p.description}</span>
              <span className="sr-only">, {tasks[p.task].name}</span>
              <span className="ml-auto shrink-0 tabular-nums">{fmtDur(p.minutes)}</span>
            </div>
          ))}
        </div>
      )}
      {clipped && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-dashed border-warn bg-warn-tint px-2 py-1 text-xs font-medium text-warn-ink">
          <span>Still running</span>
          <span className="tabular-nums">{fmtDur(entryMinutes(e, now))}</span>
        </div>
      )}
    </Tag>
  )
}
