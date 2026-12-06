"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function editorClient() {
  const supabase = await createClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in required.");
  const { data: editor } = await supabase
    .from("editors")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!editor) throw new Error("This account is not an editor.");
  return supabase;
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/weeks");
  revalidatePath("/review");
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  if (!supabase) redirect("/review?error=Supabase+is+not+configured");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/review?error=${encodeURIComponent(error.message)}`);
  redirect("/review");
}

export async function signOut() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/review");
}

export async function updateStory(formData: FormData) {
  const supabase = await editorClient();
  const id = String(formData.get("id") ?? "");
  const lane = String(formData.get("lane") ?? "");
  const status = String(formData.get("status") ?? "");
  if (lane !== "industry" && lane !== "research") throw new Error("Unknown lane.");
  if (status !== "included" && status !== "dropped") throw new Error("Unknown status.");

  const { error } = await supabase
    .from("stories")
    .update({
      headline: String(formData.get("headline") ?? "").trim(),
      brief: String(formData.get("brief") ?? "").trim(),
      claim: String(formData.get("claim") ?? "").trim() || null,
      shown: String(formData.get("shown") ?? "").trim() || null,
      lane,
      status,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  const slugs = formData.getAll("concept").map(String).filter(Boolean);
  const { error: clearError } = await supabase.from("story_concepts").delete().eq("story_id", id);
  if (clearError) throw new Error(clearError.message);
  if (slugs.length > 0) {
    const { data: concepts, error: conceptError } = await supabase
      .from("concepts")
      .select("id, slug")
      .in("slug", slugs)
      .eq("status", "published");
    if (conceptError) throw new Error(conceptError.message);
    const links = ((concepts ?? []) as { id: string }[]).map((concept) => ({
      story_id: id,
      concept_id: concept.id,
    }));
    if (links.length > 0) {
      const { error: linkError } = await supabase.from("story_concepts").insert(links);
      if (linkError) throw new Error(linkError.message);
    }
  }
  refresh();
}

export async function publishIssue(formData: FormData) {
  const supabase = await editorClient();
  const id = String(formData.get("id") ?? "");
  const { error } = await supabase
    .from("issues")
    .update({ status: "published", published_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "draft");
  if (error) throw new Error(error.message);
  refresh();
  redirect("/");
}

export async function dismissSuggestion(formData: FormData) {
  const supabase = await editorClient();
  const id = String(formData.get("id") ?? "");
  const { error } = await supabase
    .from("concept_suggestions")
    .update({ status: "dismissed" })
    .eq("id", id);
  if (error) throw new Error(error.message);
  refresh();
}
