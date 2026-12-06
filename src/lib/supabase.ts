import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Missing env vars render a "backend not configured" screen (see App.tsx)
// instead of throwing at import time, which would blank the whole PWA —
// including on a GitHub Pages build whose repo secrets aren't set yet.
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Anon key only — this app has no server and no real auth session (see
// docs/iteration-1-plan.md, "Security & Content Decisions"). Every table's
// RLS policy is intentionally permissive for the anon role for the same
// reason; do not add a service-role key to client code.
export const supabase = createClient<Database>(
  supabaseUrl || "http://localhost:54321",
  supabaseAnonKey || "not-configured",
);

export type AppSupabaseClient = typeof supabase;
