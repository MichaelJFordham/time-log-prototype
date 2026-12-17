import { createContext, useContext, useMemo, useReducer } from 'react'
import { INITIAL_ENTRIES, INITIAL_TASKS } from './domain/fixtures.js'
import { priceOf } from './domain/entries.js'
import { detectIssues } from './domain/issues.js'
import { fmtClock } from './domain/format.js'
import { useNow } from './clock.js'

const StoreContext = createContext(null)

const initialState = () => ({
  entries: INITIAL_ENTRIES,
  tasks: INITIAL_TASKS,
  acknowledged: [],
  // Nudge when a planned block ends and a timer is still going, and as a backup after a set number of hours.
  planReminderOn: true,
  reminderOn: true,
  reminderHours: 7,
  history: [],
  desktopToast: null,
  phoneToast: null,
  notificationOpen: false,
  resetCount: 0,
  // Billing a forgotten timer would have overcharged the client. Tracked so the save can show what was avoided.
  overchargeAvoided: 0,
  lastFix: null,
})

const snapshot = (s) => ({ entries: s.entries, acknowledged: s.acknowledged })

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_TASK':
      return { ...state, tasks: { ...state.tasks, [action.key]: action.task } }

    case 'STOP_TIMER': {
      const entry = state.entries.find((e) => e.id === action.id)
      const avoided = action.now > action.end ? priceOf(state.tasks, [[entry.task, action.now - action.end]]) : 0
      return {
        ...state,
        entries: state.entries.map((e) => (e.id === action.id ? { ...e, end: action.end } : e)),
        overchargeAvoided: state.overchargeAvoided + avoided,
        history: [...state.history, snapshot(state)],
        notificationOpen: false,
        desktopToast: { id: Date.now(), text: `Timer stopped on your phone at ${fmtClock(action.end)}`, undo: false },
      }
    }

    case 'DISCARD_TIMER': {
      const entry = state.entries.find((e) => e.id === action.id)
      return {
        ...state,
        entries: state.entries.filter((e) => e.id !== action.id),
        overchargeAvoided: state.overchargeAvoided + priceOf(state.tasks, [[entry.task, action.now - entry.start]]),
        history: [...state.history, snapshot(state)],
        notificationOpen: false,
        desktopToast: { id: Date.now(), text: `${entry.description} timer discarded on your phone`, undo: false },
      }
    }

    case 'COMMIT': {
      const t = action.timer
      const base = {
        ...state,
        entries: action.entries,
        acknowledged: [...state.acknowledged, ...action.acknowledged],
        history: [...state.history, snapshot(state)],
        lastFix: action.fix,
        overchargeAvoided: 0,
      }
      if (action.source === 'phone') {
        return { ...base, desktopToast: { id: Date.now(), text: 'Yesterday was fixed on your phone.', undo: true }, phoneToast: null }
      }
      return {
        ...base,
        desktopToast: {
          id: Date.now(),
          text: !t
            ? 'Saved changes for yesterday.'
            : t.discarded
              ? 'Saved changes for yesterday. The timer was discarded on your phone, too.'
              : 'Saved changes for yesterday. The timer was stopped on your phone, too.',
          undo: true,
        },
        phoneToast: {
          id: Date.now(),
          text: !t ? 'Yesterday updated from the web' : t.discarded ? 'Timer discarded from the web' : `Timer stopped at ${fmtClock(t.end)} from the web`,
        },
      }
    }

    case 'UNDO': {
      const prev = state.history[state.history.length - 1]
      if (!prev) return state
      return { ...state, ...prev, lastFix: null, history: state.history.slice(0, -1), desktopToast: null, phoneToast: { id: Date.now(), text: 'Last change undone' } }
    }

    case 'SET_REMINDER':
      return {
        ...state,
        planReminderOn: action.plan ?? state.planReminderOn,
        reminderOn: action.on ?? state.reminderOn,
        reminderHours: action.hours ?? state.reminderHours,
      }
    case 'SHOW_NOTIFICATION':
      return { ...state, notificationOpen: true }
    case 'HIDE_NOTIFICATION':
      return { ...state, notificationOpen: false }
    case 'CLEAR_DESKTOP_TOAST':
      return { ...state, desktopToast: null }
    case 'CLEAR_PHONE_TOAST':
      return { ...state, phoneToast: null }
    case 'RESET':
      return { ...initialState(), resetCount: state.resetCount + 1 }
    default:
      return state
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  // Durations are shown to the minute, so the shared clock only needs to tick twice a minute.
  const now = useNow(30_000)
  const issues = useMemo(
    () => detectIssues(state.entries, now, state.acknowledged, state.reminderHours),
    [state.entries, now, state.acknowledged, state.reminderHours],
  )
  const value = useMemo(() => ({ state, dispatch, now, issues }), [state, now, issues])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
export const useTasks = () => useContext(StoreContext).state.tasks
