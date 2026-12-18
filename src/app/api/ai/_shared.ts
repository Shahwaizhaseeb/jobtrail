import { getApplication, getResume } from "@/lib/db";
import { AiError } from "@/lib/ai";
import { isOwner } from "@/lib/auth";
import type { Application } from "@/lib/types";

/** Loads the application + resume for an AI request, or throws a user-facing error. */
export async function loadContext(
  request: Request,
): Promise<{ app: Application; resume: string }> {
  // AI calls spend the owner's API credits: owner only.
  if (!(await isOwner())) throw new AiError("Sign in to use the AI assistant.", 401);
  const { id } = (await request.json()) as { id?: number };
  const app = getApplication(Number(id));
  if (!app) throw new AiError("Application not found", 404);
  const resume = getResume().trim();
  if (resume.length < 100)
    throw new AiError("Add your resume first (the “My resume” button at the top).", 400);
  if (app.jobDescription.trim().length < 50)
    throw new AiError("Paste the job description in the Details tab first.", 400);
  return { app, resume };
}

export function errorResponse(err: unknown) {
  const status = err instanceof AiError ? err.status : 500;
  const message = err instanceof Error ? err.message : "Unknown error";
  return Response.json({ error: message }, { status });
}
