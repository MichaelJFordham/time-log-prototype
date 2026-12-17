import { describe, expect, it } from 'vitest'
import { INITIAL_TASKS } from '../fixtures.js'
import { createTask } from '../tasks.js'

describe('createTask', () => {
  it('reuses an existing type of work with the same name', () => {
    expect(createTask(INITIAL_TASKS, 'brand IDENTITY', 50)).toMatchObject({ key: 'brand', isNew: false })
  })

  it('gives every added type a distinct colour-and-shape pair', () => {
    let tasks = { ...INITIAL_TASKS }
    const pairs = new Set(Object.values(tasks).map((t) => `${t.color}/${t.shape}`))
    for (let i = 0; i < 15; i++) {
      const { key, task } = createTask(tasks, `Extra ${i}`, 60)
      tasks = { ...tasks, [key]: task }
      pairs.add(`${task.color}/${task.shape}`)
    }
    expect(pairs.size).toBe(17)
  })

  it('gives the first five added types a shape no other type uses', () => {
    let tasks = { ...INITIAL_TASKS }
    for (let i = 0; i < 5; i++) {
      const { key, task } = createTask(tasks, `Extra ${i}`, 60)
      tasks = { ...tasks, [key]: task }
    }
    const shapes = Object.values(tasks).map((t) => t.shape)
    expect(new Set(shapes).size).toBe(shapes.length)
  })

  it('doesn’t change the list it was given', () => {
    const before = { ...INITIAL_TASKS }
    createTask(INITIAL_TASKS, 'Research', 60)
    expect(INITIAL_TASKS).toEqual(before)
  })
})
