import type { SupabaseClient, User } from "@supabase/supabase-js";

export async function ensureProfile(supabase: SupabaseClient, user: User) {
  const metadata = user.user_metadata ?? {};
  const emailPrefix = user.email?.split("@")[0] ?? "";
  const rawUsername = typeof metadata.username === "string" ? metadata.username : emailPrefix;
  const username = rawUsername.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 24);
  if (username.length < 3) {
    return { error: new Error("Your account is active, but a profile username could not be created. Please contact support.") };
  }

  const displayName =
    typeof metadata.display_name === "string" && metadata.display_name.trim()
      ? metadata.display_name.trim().slice(0, 60)
      : username;

  const { error } = await supabase
    .from("profiles")
    .upsert(
      { id: user.id, username, display_name: displayName },
      { onConflict: "id", ignoreDuplicates: true },
    );

  return { error };
}
