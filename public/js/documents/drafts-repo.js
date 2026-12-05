import { supabase } from "../auth/supabase-client.js";

const now = () => new Date().toISOString();

export async function listDrafts() {
  const { data, error } = await supabase
    .from("drafts")
    .select("id,title,content,updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getDraft(id) {
  const { data, error } = await supabase
    .from("drafts")
    .select("id,title,content")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

/** Resolves with the new draft's id. */
export async function createDraft({ title, content, userId }) {
  const { data, error } = await supabase
    .from("drafts")
    .insert({ title, content, user_id: userId })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateDraft(id, { title, content }) {
  const { error } = await supabase
    .from("drafts")
    .update({ title, content, updated_at: now() })
    .eq("id", id);
  if (error) throw error;
}

export async function renameDraft(id, title) {
  const { error } = await supabase
    .from("drafts")
    .update({ title, updated_at: now() })
    .eq("id", id);
  if (error) throw error;
}

/**
 * Resolves with the ids that were actually deleted; row-level security
 * silently skips drafts the user may not delete.
 */
export async function deleteDrafts(ids) {
  let query = supabase.from("drafts").delete();
  query = ids.length === 1 ? query.eq("id", ids[0]) : query.in("id", ids);
  const { data, error } = await query.select("id");
  if (error) throw error;
  return (data || []).map((row) => row.id);
}
