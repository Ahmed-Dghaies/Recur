import { useCallback } from 'react'
import useSWR from 'swr'
import { DEFAULT_TIMEZONE, requireSupabase } from '../lib/supabase'
import { isValidTimeZone } from '../lib/time'

async function fetchTimezone([, userId]: [string, string]): Promise<string> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('user_settings')
    .select('timezone')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  if (data?.timezone) return data.timezone

  // Safety net for accounts created before the signup trigger existed.
  const { error: upsertError } = await client
    .from('user_settings')
    .upsert({ user_id: userId, timezone: DEFAULT_TIMEZONE }, { onConflict: 'user_id', ignoreDuplicates: true })
  if (upsertError) throw upsertError
  return DEFAULT_TIMEZONE
}

export function useSettings(userId: string | undefined) {
  const { data, error, isLoading, mutate } = useSWR(
    userId ? (['settings', userId] as [string, string]) : null,
    fetchTimezone,
    { revalidateOnFocus: false },
  )

  const saveTimezone = useCallback(
    async (timezone: string) => {
      if (!userId) return
      if (!isValidTimeZone(timezone)) throw new Error('That timezone is not recognized.')
      await mutate(
        async () => {
          const { error: saveError } = await requireSupabase()
            .from('user_settings')
            .upsert({ user_id: userId, timezone }, { onConflict: 'user_id' })
          if (saveError) throw saveError
          return timezone
        },
        { optimisticData: timezone, rollbackOnError: true, revalidate: false },
      )
    },
    [mutate, userId],
  )

  return {
    timezone: data ?? DEFAULT_TIMEZONE,
    isLoaded: data !== undefined,
    error,
    isLoading,
    saveTimezone,
  }
}
