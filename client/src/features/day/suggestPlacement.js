import api from '../../api'
import { localDateKey } from './dayData'

export async function suggestPlacement(tasks, _todayChunks, today = localDateKey(new Date())) {
  const { data } = await api.post('/api/tasks/placement-suggestions', {
    task_ids: tasks.map(({ id }) => id),
    today,
  })
  return data.placements.map(({ task_id: id, chunk_id: chunkId }) => ({
    id: Number(id),
    chunkId: chunkId === null ? null : Number(chunkId),
  }))
}
