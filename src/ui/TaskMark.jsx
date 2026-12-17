import { Circle, Diamond, Hexagon, Pentagon, Square, Star, Triangle } from 'lucide-react'
import { useTasks } from '../store.jsx'
import { cx } from './cx.js'

const SHAPES = { circle: Circle, square: Square, triangle: Triangle, diamond: Diamond, hexagon: Hexagon, star: Star, pentagon: Pentagon }

/** Colour plus shape marker for a type of work. Decorative: the task name is always given in text nearby. */
export function TaskMark({ task, size = 11, className }) {
  const t = useTasks()[task]
  const Icon = SHAPES[t.shape] ?? Circle
  return (
    <Icon
      aria-hidden
      size={size}
      strokeWidth={2.5}
      color="currentColor"
      fill="currentColor"
      style={{ color: t.color }}
      className={cx('shrink-0', className)}
    />
  )
}
