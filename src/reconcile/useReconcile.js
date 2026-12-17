import { useEffect, useState } from 'react'
import { applyChoices, defaultChoice, leftoverGapKeys, matchStep, measureFix } from '../domain/fixes.js'
import { useStore } from '../store.jsx'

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
  // Keep each step in step with the live record: it drops out once it's no longer a problem (e.g. fixed on
  // the other device), and a gap that grew or shrank stays the same step with its new times.
  const openSteps = steps.map((s) => matchStep(s, issues)).filter(Boolean)
  const resolvedElsewhere = steps.filter((s) => !matchStep(s, issues))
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
    setChoices(Object.fromEntries(issues.map((i) => [i.key, defaultChoice(i, state.entries)])))
    setIdx(0)
    setPanel('step')
  }

  const save = () => {
    const timerStep = openSteps.find((s) => s.type === 'long')
    const timerAfter = timerStep && fullDraft.find((e) => e.id === timerStep.id)
    dispatch({
      type: 'COMMIT',
      source: device,
      entries: fullDraft.map(({ preview, ...e }) => e),
      acknowledged: leftoverGapKeys(fullDraft, now, state.reminderHours),
      fix: measureFix({
        base: state.entries,
        draft: fullDraft,
        steps: openSteps,
        choices,
        now,
        tasks: state.tasks,
        overchargeAvoided: state.overchargeAvoided,
      }),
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
    onStart: start,
    onSave: save,
  }
}
