import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import { INITIAL_ENTRIES, NOW_BASE, TASKS, detectIssues, fmtClock, resetTasks } from './data.js'

const StoreContext = createContext(null)

const initialState = () => ({
  entries: INITIAL_ENTRIES,
  acknowledged: [],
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
    case 'STOP_TIMER': {
      const entry = state.entries.find((e) => e.id === action.id)
      const avoided = action.now > action.end ? ((action.now - action.end) / 60) * TASKS[entry.task].rate : 0
      const entries = state.entries.map((e) => (e.id === action.id ? { ...e, end: action.end } : e))
      return {
        ...state,
        entries,
        overchargeAvoided: state.overchargeAvoided + avoided,
        history: [...state.history, snapshot(state)],
        notificationOpen: false,
        desktopToast:
          action.source === 'phone'
            ? { id: Date.now(), text: `Timer stopped on your phone at ${fmtClock(action.end)}`, undo: false }
            : state.desktopToast,
      }
    }
    case 'COMMIT':
      return {
        ...state,
        entries: action.entries,
        acknowledged: [...state.acknowledged, ...action.acknowledged],
        history: [...state.history, snapshot(state)],
        lastFix: action.fix,
        overchargeAvoided: 0,
        desktopToast: {
          id: Date.now(),
          text: action.stoppedTimer
            ? 'Saved changes for yesterday. The timer was stopped on your phone, too.'
            : 'Saved changes for yesterday.',
          undo: true,
        },
        phoneToast: { id: Date.now(), text: 'Yesterday updated from the web' },
      }
    case 'UNDO': {
      const prev = state.history[state.history.length - 1]
      if (!prev) return state
      return { ...state, ...prev, lastFix: null, history: state.history.slice(0, -1), desktopToast: null, phoneToast: { id: Date.now(), text: 'Change undone on the web' } }
    }
    case 'SET_REMINDER':
      return { ...state, reminderOn: action.on ?? state.reminderOn, reminderHours: action.hours ?? state.reminderHours }
    case 'SHOW_NOTIFICATION':
      return { ...state, notificationOpen: true }
    case 'HIDE_NOTIFICATION':
      return { ...state, notificationOpen: false }
    case 'CLEAR_DESKTOP_TOAST':
      return { ...state, desktopToast: null }
    case 'CLEAR_PHONE_TOAST':
      return { ...state, phoneToast: null }
    case 'RESET':
      resetTasks()
      return { ...initialState(), resetCount: state.resetCount + 1 }
    default:
      return state
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const now = NOW_BASE + seconds / 60
  const issues = useMemo(
    () => detectIssues(state.entries, now, state.acknowledged, state.reminderHours),
    [state.entries, now, state.acknowledged, state.reminderHours],
  )

  return <StoreContext.Provider value={{ state, dispatch, now, issues }}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
