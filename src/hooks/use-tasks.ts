import { useCallback } from "react";
import useSWR from "swr";
import { MAX_TITLE_LENGTH, requireSupabase, type Frequency, type Task } from "../lib/supabase";

async function fetchTasks(): Promise<Task[]> {
  const client = requireSupabase();
  // Reset first so the list is always correct, even after the free-tier DB wakes from sleep.
  const reset = await client.rpc("check_and_reset_tasks");
  if (reset.error) throw reset.error;
  const { data, error } = await client
    .from("tasks")
    .select(
      "id, user_id, title, frequency, is_completed, occurrence_count, occurrence_target, last_reset_at, created_at",
    )
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data as Task[];
}

export function useTasks(userId: string | undefined) {
  const { data, error, isLoading, mutate } = useSWR(userId ? ["tasks", userId] : null, fetchTasks, {
    revalidateOnFocus: true,
    focusThrottleInterval: 5000,
  });

  const addTask = useCallback(
    async (rawTitle: string, frequency: Frequency) => {
      const title = rawTitle.trim().slice(0, MAX_TITLE_LENGTH);
      if (!title || !userId) return;
      const now = new Date().toISOString();
      const optimistic: Task = {
        id: crypto.randomUUID(),
        user_id: userId,
        title,
        frequency,
        is_completed: false,
        occurrence_count: 0,
        occurrence_target: 1,
        last_reset_at: now,
        created_at: now,
      };
      await mutate(
        async (current) => {
          const { data: inserted, error: insertError } = await requireSupabase()
            .from("tasks")
            .insert({
              id: optimistic.id,
              user_id: userId,
              title,
              frequency,
              occurrence_count: 0,
              occurrence_target: 1,
            })
            .select(
              "id, user_id, title, frequency, is_completed, occurrence_count, occurrence_target, last_reset_at, created_at",
            )
            .single();
          if (insertError) throw insertError;
          return [...(current ?? []).filter((t) => t.id !== optimistic.id), inserted as Task];
        },
        {
          optimisticData: (current) => [...(current ?? []), optimistic],
          rollbackOnError: true,
          revalidate: false,
        },
      );
    },
    [mutate, userId],
  );

  const setCompleted = useCallback(
    async (id: string, isCompleted: boolean) => {
      await mutate(
        async (current) => {
          const existing = (current ?? []).find((task) => task.id === id);
          const occurrenceCount = isCompleted ? (existing?.occurrence_target ?? 1) : 0;
          const { error: updateError } = await requireSupabase()
            .from("tasks")
            .update({ is_completed: isCompleted, occurrence_count: occurrenceCount })
            .eq("id", id);
          if (updateError) throw updateError;
          return (current ?? []).map((task) =>
            task.id === id
              ? { ...task, is_completed: isCompleted, occurrence_count: occurrenceCount }
              : task,
          );
        },
        {
          optimisticData: (current) =>
            (current ?? []).map((task) =>
              task.id === id
                ? {
                    ...task,
                    is_completed: isCompleted,
                    occurrence_count: isCompleted ? task.occurrence_target : 0,
                  }
                : task,
            ),
          rollbackOnError: true,
          revalidate: false,
        },
      );
    },
    [mutate],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      await mutate(
        async (current) => {
          const { error: deleteError } = await requireSupabase()
            .from("tasks")
            .delete()
            .eq("id", id);
          if (deleteError) throw deleteError;
          return (current ?? []).filter((t) => t.id !== id);
        },
        {
          optimisticData: (current) => (current ?? []).filter((t) => t.id !== id),
          rollbackOnError: true,
          revalidate: false,
        },
      );
    },
    [mutate],
  );

  const updateTask = useCallback(
    async (id: string, title: string, frequency: Frequency, occurrenceTarget: number) => {
      await mutate(
        async (current) => {
          const safeTarget = Math.max(1, Math.min(999, occurrenceTarget));
          const existing = (current ?? []).find((task) => task.id === id);
          const safeCount = Math.min(existing?.occurrence_count ?? 0, safeTarget);
          const isCompleted = safeCount >= safeTarget;
          const { error: updateError } = await requireSupabase()
            .from("tasks")
            .update({
              title,
              frequency,
              occurrence_target: safeTarget,
              occurrence_count: safeCount,
              is_completed: isCompleted,
            })
            .eq("id", id);
          if (updateError) throw updateError;
          return (current ?? []).map((task) =>
            task.id === id
              ? {
                  ...task,
                  title,
                  frequency,
                  occurrence_target: safeTarget,
                  occurrence_count: safeCount,
                  is_completed: isCompleted,
                }
              : task,
          );
        },
        {
          optimisticData: (current) =>
            (current ?? []).map((task) => {
              if (task.id !== id) return task;
              const safeTarget = Math.max(1, Math.min(999, occurrenceTarget));
              const safeCount = Math.min(task.occurrence_count, safeTarget);
              return {
                ...task,
                title,
                frequency,
                occurrence_target: safeTarget,
                occurrence_count: safeCount,
                is_completed: safeCount >= safeTarget,
              };
            }),
          rollbackOnError: true,
          revalidate: false,
        },
      );
    },
    [mutate],
  );

  const recordOccurrence = useCallback(
    async (id: string) => {
      await mutate(
        async (current) => {
          const existing = (current ?? []).find((task) => task.id === id);
          if (!existing) return current ?? [];
          const occurrenceCount = existing.is_completed
            ? existing.occurrence_count
            : Math.min(existing.occurrence_count + 1, existing.occurrence_target);
          const isCompleted = occurrenceCount >= existing.occurrence_target;
          const { error: updateError } = await requireSupabase()
            .from("tasks")
            .update({ occurrence_count: occurrenceCount, is_completed: isCompleted })
            .eq("id", id);
          if (updateError) throw updateError;
          return (current ?? []).map((task) =>
            task.id === id
              ? { ...task, occurrence_count: occurrenceCount, is_completed: isCompleted }
              : task,
          );
        },
        {
          optimisticData: (current) =>
            (current ?? []).map((task) => {
              if (task.id !== id || task.is_completed) return task;
              const occurrenceCount = Math.min(task.occurrence_count + 1, task.occurrence_target);
              return {
                ...task,
                occurrence_count: occurrenceCount,
                is_completed: occurrenceCount >= task.occurrence_target,
              };
            }),
          rollbackOnError: true,
          revalidate: false,
        },
      );
    },
    [mutate],
  );

  return {
    tasks: data ?? [],
    error,
    isLoading,
    refresh: () => mutate(),
    addTask,
    setCompleted,
    deleteTask,
    updateTask,
    recordOccurrence,
  };
}
