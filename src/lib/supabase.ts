import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export type Frequency = "daily" | "weekly";

export interface Task {
  id: string;
  user_id: string;
  title: string;
  frequency: Frequency;
  is_completed: boolean;
  occurrence_count: number;
  occurrence_target: number;
  last_reset_at: string;
  created_at: string;
}

export const DEFAULT_TIMEZONE = "Europe/Paris";
export const MAX_TITLE_LENGTH = 200;
