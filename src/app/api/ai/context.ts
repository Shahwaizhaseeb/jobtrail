import "server-only";
import { getApplication, getResume } from "@/lib/db";
import { assertOwner, HttpError, parseBody } from "@/lib/http";
import { AiRequestSchema, type Application } from "@/lib/schemas";

/** Loads the application + resume an AI request needs, or throws a user-facing error. */
export async function loadAiContext(
  request: Request,
): Promise<{ app: Application; resume: string }> {
  // AI calls spend the owner's API credits: owner only.
  await assertOwner("Sign in to use the AI assistant.");
  const { id } = await parseBody(request, AiRequestSchema);
  const app = getApplication(id);
  if (!app) throw new HttpError(404, "Application not found");
  const resume = getResume().trim();
  if (resume.length < 100) {
    throw new HttpError(400, "Add your resume first (the “My resume” button at the top).");
  }
  if (app.jobDescription.trim().length < 50) {
    throw new HttpError(400, "Paste the job description in the Details tab first.");
  }
  return { app, resume };
}
