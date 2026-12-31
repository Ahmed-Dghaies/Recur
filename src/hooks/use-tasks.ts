import { useCallback } from 'react'
import useSWR from 'swr'
import { MAX_TITLE_LENGTH, requireSupabase, type Frequency, type Task } from '../lib/supabase'

async function fetchTasks(): Promise<Task[]> {
  const client = requireSupabase()
  // Reset first so the list is always correct, even after the free-tier DB wakes from sleep.
  const reset = await client.rpc('check_and_reset_tasks')
  if (reset.error) throw reset.error
  const { data, error } = await client
    .from('tasks')
    .select('id, user_id, title, frequency, is_completed, last_reset_at, created_at')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as Task[]
}

export function useTasks(userId: string | undefined) {
  const { data, error, isLoading, mutate } = useSWR(userId ? ['tasks', userId] : null, fetchTasks, {
    revalidateOnFocus: true,
    focusThrottleInterval: 5000,
  })

  const addTask = useCallback(
    async (rawTitle: string, frequency: Frequency) => {
      const title = rawTitle.trim().slice(0, MAX_TITLE_LENGTH)
      if (!title || !userId) return
      const now = new Date().toISOString()
      const optimistic: Task = {
        id: crypto.randomUUID(),
        user_id: userId,
        title,
        frequency,
        is_completed: false,
        last_reset_at: now,
        created_at: now,
      }
      await mutate(
        async (current) => {
          const { data: inserted, error: insertError } = await requireSupabase()
            .from('tasks')
            .insert({ id: optimistic.id, user_id: userId, title, frequency })
            .select('id, user_id, title, frequency, is_completed, last_reset_at, created_at')
            .single()
          if (insertError) throw insertError
          return [...(current ?? []).filter((t) => t.id !== optimistic.id), inserted as Task]
        },
        {
          optimisticData: (current) => [...(current ?? []), optimistic],
          rollbackOnError: true,
          revalidate: false,
        },
      )
    },
    [mutate, userId],
  )

  const setCompleted = useCallback(
    async (id: string, isCompleted: boolean) => {
      await mutate(
        async (current) => {
          const { error: updateError } = await requireSupabase()
            .from('tasks')
            .update({ is_completed: isCompleted })
            .eq('id', id)
          if (updateError) throw updateError
          return (current ?? []).map((t) => (t.id === id ? { ...t, is_completed: isCompleted } : t))
        },
        {
          optimisticData: (current) =>
            (current ?? []).map((t) => (t.id === id ? { ...t, is_completed: isCompleted } : t)),
          rollbackOnError: true,
          revalidate: false,
        },
      )
    },
    [mutate],
  )

  const deleteTask = useCallback(
    async (id: string) => {
      await mutate(
        async (current) => {
          const { error: deleteError } = await requireSupabase().from('tasks').delete().eq('id', id)
          if (deleteError) throw deleteError
          return (current ?? []).filter((t) => t.id !== id)
        },
        {
          optimisticData: (current) => (current ?? []).filter((t) => t.id !== id),
          rollbackOnError: true,
          revalidate: false,
        },
      )
    },
    [mutate],
  )

  return {
    tasks: data ?? [],
    error,
    isLoading,
    refresh: () => mutate(),
    addTask,
    setCompleted,
    deleteTask,
  }
}
