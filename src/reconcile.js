import { useEffect, useState } from 'react'
import { TASKS, applyChoices, defaultChoice, detectIssues, entryAmount, entryMinutes } from './data.js'
import { useStore } from './store.jsx'

/**
 * The guided fix for yesterday, shared by the web and the phone so both apply exactly the same rules.
 * Each device keeps its own place in the flow; the record itself lives in the store.
 */
export function useReconcile(device) {
  const { state, dispatch, now, issues } = useStore()
  const [panel, setPanel] = useState('summary') // summary | explain | step | review
  const [steps, setSteps] = useState([])
  const [idx, setIdx] = useState(0)
  const [choices, setChoices] = useState({})

  useEffect(() => {
    setPanel('summary')
    setSteps([])
    setChoices({})
  }, [state.resetCount])

  const inFlow = panel === 'step' || panel === 'review'
  // A step drops out once it's no longer a problem, e.g. it was fixed on the other device.
  const openSteps = steps.filter((s) => issues.some((i) => i.key === s.key))
  const resolvedElsewhere = steps.filter((s) => !openSteps.includes(s))
  const current = panel === 'step' ? openSteps[idx] : null
  // While stepping through, previews show only the steps answered so far plus the current one.
  const previewSteps = panel === 'step' ? openSteps.slice(0, idx + 1) : openSteps
  const draft = inFlow ? applyChoices(state.entries, previewSteps, choices, now) : state.entries
  const fullDraft = inFlow ? applyChoices(state.entries, openSteps, choices, now) : state.entries

  useEffect(() => {
    if (!inFlow || !steps.length) return
    if (openSteps.length === 0) setPanel('summary') // everything was fixed on the other device
    else if (panel === 'step' && idx >= openSteps.length) setPanel('review')
  }, [inFlow, panel, idx, openSteps.length, steps.length])

  const start = () => {
    setSteps(issues)
    setChoices(Object.fromEntries(issues.map((i) => [i.key, defaultChoice(i)])))
    setIdx(0)
    setPanel('step')
  }

  // What the fix was worth: billable time that would have been lost, and the overcharge a forgotten timer would have caused.
  const measureFix = () => {
    const recovered = []
    let overcharge = state.overchargeAvoided
    for (const s of openSteps) {
      const c = choices[s.key]
      if (s.type === 'gap' && c.mode !== 'none') {
        const added = fullDraft.filter((e) => e.id.startsWith('g-'))
        const minutes = added.reduce((sum, e) => sum + entryMinutes(e, now), 0)
        const amount = added.reduce((sum, e) => sum + entryAmount(e, now), 0)
        if (amount > 0) recovered.push({ key: s.key, minutes, amount, label: 'Untracked work' })
      }
      if (s.type === 'overlap' && c.mode === 'both') {
        const merged = fullDraft.find((e) => e.id === `m-${s.ids[0]}-${s.ids[1]}`)
        if (!merged) continue
        const span = merged.end - merged.start
        const minutes = entryMinutes(merged, now) - span
        const amount = entryAmount(merged, now) - (span / 60) * TASKS[merged.task].rate
        if (amount > 0) recovered.push({ key: s.key, minutes, amount, label: 'Overlapping work kept' })
      }
      if (s.type === 'long') {
        const before = state.entries.find((e) => e.id === s.id)
        const after = fullDraft.find((e) => e.id === s.id)
        const billedUntil = after ? after.end : before.start // discarded: nothing billed
        if (before && billedUntil != null) overcharge += ((now - billedUntil) / 60) * TASKS[before.task].rate
      }
    }
    recovered.sort((a, b) => b.amount - a.amount)
    return { recovered, overcharge, total: recovered.reduce((sum, r) => sum + r.amount, 0) }
  }

  const save = () => {
    // The person has reviewed the whole day, so any planned time still empty is deliberate.
    const leftover = detectIssues(fullDraft, now, [], state.reminderHours)
      .filter((i) => i.type === 'gap')
      .map((i) => i.key)
    const timerStep = openSteps.find((s) => s.type === 'long')
    const timerAfter = timerStep && fullDraft.find((e) => e.id === timerStep.id)
    dispatch({
      type: 'COMMIT',
      source: device,
      entries: fullDraft.map(({ preview, ...e }) => e),
      acknowledged: leftover,
      fix: measureFix(),
      timer: timerStep ? { discarded: !timerAfter, end: timerAfter?.end ?? null } : null,
    })
    setPanel('summary')
    setSteps([])
  }

  return {
    device,
    panel,
    setPanel,
    inFlow,
    steps: openSteps,
    resolvedElsewhere,
    current,
    idx,
    setIdx,
    choices,
    setChoices,
    draft,
    fullDraft,
    onStart: start,
    onSave: save,
  }
}
