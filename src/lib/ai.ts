import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { HttpError } from "./http";
import {
  AiAnalysisSchema,
  ExtractedJobSchema,
  type AiAnalysis,
  type Application,
  type ExtractedJob,
} from "./schemas";

const MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;
/** Resolves ANTHROPIC_API_KEY (or an `ant auth login` profile) on first use. */
function anthropic() {
  client ??= new Anthropic();
  return client;
}

/** Shared request settings. On a policy decline, the API re-runs on a fallback model. */
function base() {
  return {
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
    fallbacks: "default" as const,
  };
}

const COACH_SYSTEM = `You are an expert technical recruiter and resume coach.
You compare a candidate's resume with a job posting and help them apply.
Rules:
- Ground everything in the resume. Never invent jobs, employers, degrees, metrics or skills the candidate does not have. If a bullet would benefit from a number the resume lacks, write a placeholder like [X%] for the candidate to fill in.
- Rewritten bullets start with a strong verb, mirror the posting's key terms where truthful, and stay under 30 words.
- Be direct and specific; skip generic advice.`;

const EXTRACT_SYSTEM = `You extract structured data from job postings for a job-application tracker.
Copy facts exactly as the posting states them; never guess a salary or location that isn't there (leave it empty).
If the input isn't a job posting, or a page could not be fetched or is a login wall, set found to false.`;

function jobContext(app: Application, resume: string) {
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

/** Maps SDK errors to messages a user can act on. */
export function toHttpError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;
  if (err instanceof Anthropic.AuthenticationError) {
    return new HttpError(
      503,
      "The AI isn't configured: set ANTHROPIC_API_KEY on the server and restart it.",
    );
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new HttpError(429, "The AI is rate limited. Try again in a minute.");
  }
  if (err instanceof Anthropic.APIError) {
    return new HttpError(502, `The AI request failed (${err.status}). Try again.`);
  }
  if (err instanceof Error && /api key|credentials/i.test(err.message)) {
    return new HttpError(503, "The AI isn't configured: set ANTHROPIC_API_KEY on the server.");
  }
  return new HttpError(500, "The AI request failed unexpectedly.");
}

export async function analyzeFit(app: Application, resume: string): Promise<AiAnalysis> {
  try {
    const response = await anthropic().beta.messages.parse({
      ...base(),
      output_config: { effort: "medium", format: zodOutputFormat(AiAnalysisSchema) },
      system: COACH_SYSTEM,
      messages: [
        {
          role: "user",
          content: `${jobContext(app, resume)}\n\nAnalyze how well this candidate fits the job.`,
        },
      ],
    });
    if (response.stop_reason === "refusal") {
      throw new HttpError(422, "The AI declined to analyze this posting.");
    }
    const parsed = response.parsed_output;
    if (!parsed) throw new HttpError(502, "The AI returned an unexpected response. Try again.");
    return { ...parsed, matchScore: Math.max(0, Math.min(100, Math.round(parsed.matchScore))) };
  } catch (err) {
    throw toHttpError(err);
  }
}

/**
 * Streams a cover letter as plain-text chunks. `onDone` receives the full text
 * once the model finishes, so the caller can persist it.
 */
export function streamCoverLetter(
  app: Application,
  resume: string,
  onDone: (letter: string) => void,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      try {
        const stream = anthropic().beta.messages.stream({
          ...base(),
          output_config: { effort: "medium" },
          system: COACH_SYSTEM,
          messages: [
            {
              role: "user",
              content: `${jobContext(app, resume)}

Write a cover letter for this application: 250-350 words, three or four short paragraphs, confident and warm rather than formal. Open with why this company and role specifically, connect two or three concrete achievements from the resume to the posting's needs, and close with a clear call to action. Return only the letter text, starting with "Dear Hiring Team," and ending with the candidate's name from the resume.`,
            },
          ],
        });
        let letter = "";
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            letter += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          throw new HttpError(422, "The AI declined to write this letter.");
        }
        onDone(letter.trim());
        controller.close();
      } catch (err) {
        controller.error(toHttpError(err));
      }
    },
  });
}

const isUrl = (s: string) => /^https?:\/\/\S+$/i.test(s.trim());

/**
 * Turns a pasted posting, or a link to one, into tracker fields.
 * Links are fetched by Claude's server-side web_fetch tool, so this server never
 * requests user-supplied URLs itself (no SSRF surface).
 */
export async function extractJob(input: string): Promise<ExtractedJob & { url: string }> {
  const url = isUrl(input) ? input.trim() : "";
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: url
        ? `Fetch this job posting and extract its details: ${url}`
        : `Extract the details of this job posting:\n\n<posting>\n${input}\n</posting>`,
    },
  ];
  try {
    // A server-tool turn can pause; resend to let it continue (bounded).
    for (let turn = 0; turn < 4; turn++) {
      const response = await anthropic().beta.messages.parse({
        ...base(),
        output_config: { effort: "low", format: zodOutputFormat(ExtractedJobSchema) },
        system: EXTRACT_SYSTEM,
        tools: url ? [{ type: "web_fetch_20260318", name: "web_fetch", max_uses: 2 }] : undefined,
        messages,
      });
      if (response.stop_reason === "pause_turn") {
        messages.push({ role: "assistant", content: response.content });
        continue;
      }
      if (response.stop_reason === "refusal") {
        throw new HttpError(422, "The AI declined to read this posting.");
      }
      const job = response.parsed_output;
      if (!job || !job.found) {
        throw new HttpError(
          422,
          url
            ? "Couldn't read a job posting at that link (many job boards block bots). Paste the posting text instead."
            : "That doesn't look like a job posting.",
        );
      }
      return { ...job, url };
    }
    throw new HttpError(504, "Reading the posting took too long. Paste the text instead.");
  } catch (err) {
    throw toHttpError(err);
  }
}
