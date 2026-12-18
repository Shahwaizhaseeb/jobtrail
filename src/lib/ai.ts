import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { AiAnalysis, Application } from "./types";

const MODEL = "claude-opus-5-5";
// On a policy decline, the API re-runs the request on a suitable fallback model.
const fallback = () => ({
  betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
  fallbacks: "default" as const,
});

let client: Anthropic | null = null;
function anthropic() {
  // Resolves ANTHROPIC_API_KEY or an `ant auth login` profile.
  client ??= new Anthropic();
  return client;
}

const AnalysisSchema = z.object({
  matchScore: z
    .number()
    .describe("0-100: how well the candidate's resume fits this job"),
  summary: z
    .string()
    .describe("Two sentences: the overall fit and the single biggest lever to improve it"),
  matchedSkills: z
    .array(z.string())
    .describe("Skills/requirements from the posting the resume already shows (max 10, short)"),
  missingSkills: z
    .array(z.string())
    .describe("Important requirements from the posting the resume lacks or doesn't show (max 8, short)"),
  tailoredBullets: z
    .array(z.string())
    .describe("4-6 resume bullets rewritten from the candidate's real experience to fit this job"),
  interviewTips: z
    .array(z.string())
    .describe("3-5 specific things to prepare for this interview"),
});

const SYSTEM = `You are an expert technical recruiter and resume coach.
You compare a candidate's resume with a job posting and help them apply.
Rules:
- Ground everything in the resume. Never invent jobs, employers, degrees, metrics or skills the candidate does not have. If a bullet would benefit from a number the resume lacks, write a placeholder like [X%] for the candidate to fill in.
- Rewritten bullets start with a strong verb, mirror the posting's key terms where truthful, and stay under 30 words.
- Be direct and specific; skip generic advice.`;

function context(app: Application, resume: string) {
  return `<job>
Company: ${app.company}
Role: ${app.role}
Location: ${app.location || "n/a"}
<description>
${app.jobDescription}
</description>
</job>

<resume>
${resume}
</resume>`;
}

export class AiError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

function friendly(err: unknown): AiError {
  if (err instanceof AiError) return err;
  if (err instanceof Anthropic.AuthenticationError)
    return new AiError(
      "Claude API credentials are missing or invalid. Set ANTHROPIC_API_KEY in .env.local (or run `ant auth login`) and restart the dev server.",
      401,
    );
  if (err instanceof Anthropic.RateLimitError)
    return new AiError("Rate limited by the Claude API. Try again in a minute.", 429);
  if (err instanceof Anthropic.APIError)
    return new AiError(`Claude API error (${err.status}): ${err.message}`, 502);
  if (err instanceof Error && /api key|auth/i.test(err.message))
    return new AiError(
      "No Claude API credentials found. Set ANTHROPIC_API_KEY in .env.local and restart the dev server.",
      401,
    );
  return new AiError(err instanceof Error ? err.message : "Unknown error");
}

export async function analyzeFit(app: Application, resume: string): Promise<AiAnalysis> {
  try {
    const response = await anthropic().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      ...fallback(),
      output_config: { effort: "medium", format: zodOutputFormat(AnalysisSchema) },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `${context(app, resume)}\n\nAnalyze how well this candidate fits the job.`,
        },
      ],
    });
    if (response.stop_reason === "refusal")
      throw new AiError("Claude declined to analyze this posting.", 422);
    const parsed = response.parsed_output;
    if (!parsed) throw new AiError("Claude returned an unexpected response. Try again.", 502);
    return {
      ...parsed,
      matchScore: Math.max(0, Math.min(100, Math.round(parsed.matchScore))),
    };
  } catch (err) {
    throw friendly(err);
  }
}

export async function draftCoverLetter(app: Application, resume: string): Promise<string> {
  try {
    const response = await anthropic().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      ...fallback(),
      output_config: { effort: "medium" },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `${context(app, resume)}

Write a cover letter for this application: 250-350 words, three or four short paragraphs, confident and warm rather than formal. Open with why this company and role specifically, connect two or three concrete achievements from the resume to the posting's needs, and close with a clear call to action. Return only the letter text, starting with "Dear Hiring Team," and ending with the candidate's name from the resume.`,
        },
      ],
    });
    if (response.stop_reason === "refusal")
      throw new AiError("Claude declined to write this letter.", 422);
    const text = response.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    if (!text) throw new AiError("Claude returned an empty letter. Try again.", 502);
    return text;
  } catch (err) {
    throw friendly(err);
  }
}
