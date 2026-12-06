import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, UserRow } from "../../lib/database.types.ts";

type Client = SupabaseClient<Database>;

/** Unique-violation error code Postgres returns on a lost insert race. */
const UNIQUE_VIOLATION = "23505";

/**
 * Create-or-reuse a user by name. `users.name` is citext, so `eq` matches
 * case-insensitively and "anna" reuses an existing "Anna" row (keeping its
 * original casing). Takes the client as a parameter so the Node seed script
 * can share it.
 */
export async function findOrCreateUser(
  client: Client,
  rawName: string,
): Promise<UserRow> {
  const name = rawName.trim().replace(/\s+/g, " ");
  if (!name) throw new Error("Name can't be empty.");
  if (name.length > 40) throw new Error("Name must be 40 characters or fewer.");

  const existing = await findUserByName(client, name);
  if (existing) return existing;

  const { data, error } = await client
    .from("users")
    .insert({ name })
    .select()
    .single();
  if (error) {
    // Someone else created the same name between our select and insert.
    if (error.code === UNIQUE_VIOLATION) {
      const raced = await findUserByName(client, name);
      if (raced) return raced;
    }
    throw new Error(error.message);
  }
  return data;
}

async function findUserByName(
  client: Client,
  name: string,
): Promise<UserRow | null> {
  const { data, error } = await client
    .from("users")
    .select()
    .eq("name", name)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Returns false only when the server positively says the user is gone. */
export async function userStillExists(
  client: Client,
  id: string,
): Promise<boolean> {
  const { data, error } = await client
    .from("users")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (error) return true; // offline or transient — don't log anyone out
  return data !== null;
}
