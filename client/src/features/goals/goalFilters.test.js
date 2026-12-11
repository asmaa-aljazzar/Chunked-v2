import test from 'node:test'
import assert from 'node:assert/strict'
import { filterGoals } from './goalFiltering.js'

const goals = [
  { id: 1, title: 'React', description: 'Learn routing', created_at: '2026-12-01', completed_at: '2026-12-05', tasks: [{ completedAt: null }] },
  { id: 2, title: 'Guitar', description: 'Practice songs', created_at: '2026-12-03', completed_at: '2026-12-07', tasks: [{ completedAt: '2026-12-04' }] },
  { id: 3, title: 'Drawing', description: null, created_at: '2026-12-02', completed_at: '2026-12-06', tasks: [] },
]
test('search matches titles and notes without case or surrounding-space sensitivity', () => {
  assert.deepEqual(filterGoals(goals, { query: ' ROUTING ' }).map((goal) => goal.id), [1])
  assert.deepEqual(filterGoals(goals, { query: 'guitar' }).map((goal) => goal.id), [2])
})
test('linked task filters distinguish no tasks, completed tasks and unfinished tasks', () => {
  assert.deepEqual(filterGoals(goals, { taskFilter: 'unlinked' }).map((goal) => goal.id), [3])
  assert.deepEqual(filterGoals(goals, { taskFilter: 'unfinished' }).map((goal) => goal.id), [1])
  assert.deepEqual(filterGoals(goals, { taskFilter: 'linked' }).map((goal) => goal.id), [2, 1])
})
test('completion date filters are inclusive and sort independently of creation order', () => {
  const result = filterGoals(goals, { dateField: 'completed_at', from: '2026-12-05', to: '2026-12-06', sort: 'oldest' })
  assert.deepEqual(result.map((goal) => goal.id), [1, 3])
  assert.deepEqual(filterGoals(goals, { sort: 'title' }).map((goal) => goal.id), [3, 2, 1])
  assert.deepEqual(goals.map((goal) => goal.id), [1, 2, 3])
})

