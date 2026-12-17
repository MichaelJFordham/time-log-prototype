// Demo data for the scenario: a freelancer's first full day, reviewed the next morning.
// All times are minutes from 00:00 on Wednesday 16 December (yesterday).
import { taskColour } from './tasks.js'

export const CLIENT = 'Northwind Studio'

/** Thursday 17 December, 09:12. */
export const NOW_BASE = 24 * 60 + 9 * 60 + 12

export const INITIAL_TASKS = {
  brand: { name: 'Brand identity', rate: 85, shape: 'circle', ...taskColour('terracotta') },
  booking: { name: 'Booking feature', rate: 70, shape: 'square', ...taskColour('slate') },
}

export const PLANNED = [
  { id: 'p1', start: 13 * 60, end: 15 * 60, task: 'brand' },
  { id: 'p2', start: 15 * 60, end: 17 * 60, task: 'booking' },
]

export const INITIAL_ENTRIES = [
  { id: 'e1', start: 13 * 60, end: 14 * 60 + 10, task: 'brand', description: 'Logo concepts', device: 'web' },
  { id: 'e2', start: 13 * 60 + 50, end: 14 * 60 + 30, task: 'booking', description: 'Booking form layout', device: 'web' },
  { id: 'e3', start: 16 * 60 + 30, end: null, task: 'booking', description: 'Client call', device: 'phone' },
]
