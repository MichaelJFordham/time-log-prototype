// Every type of work gets a colour AND a shape, so they can be told apart without relying on colour.
// Colours are design tokens (see index.css). Shape and colour cycle at different lengths (5 and 3), so the
// first 15 added types are all distinct pairs, and the first 5 have a shape no other type uses.
const ADDED_SHAPES = ['triangle', 'diamond', 'hexagon', 'star', 'pentagon']
const ADDED_COLOURS = ['stone', 'moss', 'ochre']

export const taskColour = (name) => ({
  color: `var(--color-task-${name})`,
  tint: `var(--color-task-${name}-tint)`,
})

export const DEFAULT_RATE = 70

/**
 * A new type of work for the given list, or the existing one if the name is already taken.
 * Pure: returns { key, task, isNew } and leaves `tasks` untouched.
 */
export function createTask(tasks, name, rate) {
  const existing = Object.entries(tasks).find(([, t]) => t.name.toLowerCase() === name.toLowerCase())
  if (existing) return { key: existing[0], task: existing[1], isNew: false }
  const n = Object.keys(tasks).filter((k) => k.startsWith('other-')).length
  const key = `other-${n + 1}`
  const task = {
    name,
    rate,
    shape: ADDED_SHAPES[n % ADDED_SHAPES.length],
    ...taskColour(ADDED_COLOURS[n % ADDED_COLOURS.length]),
  }
  return { key, task, isNew: true }
}
