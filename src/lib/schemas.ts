/**
 * Single source of truth for data shapes. The same Zod schemas validate API
 * input on the server, type the client, and constrain Claude's structured output.
 */
import { z } from "zod";

export const STATUSES = ["wishlist", "applied", "interview", "offer", "rejected"] as const;
export const StatusSchema = z.enum(STATUSES);
export type Status = z.infer<typeof StatusSchema>;

export const STATUS_LABELS: Record<Status, string> = {
  wishlist: "Wishlist",
  applied: "Applied",
  interview: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
};

const text = (max: number) => z.string().trim().max(max);

/** "" or null both mean "no date"; otherwise YYYY-MM-DD. */
const optionalDate = z
  .union([z.iso.date(), z.literal(""), z.null()])
  .transform((v) => (v ? v : null));

export const ApplicationFieldsSchema = z.object({
  company: text(200).min(1, "Company is required"),
  role: text(200).min(1, "Role is required"),
  location: text(200).default(""),
  url: text(2000).default(""),
  salary: text(100).default(""),
  status: StatusSchema.default("wishlist"),
  jobDescription: text(50_000).default(""),
  notes: text(10_000).default(""),
  appliedAt: optionalDate.default(null),
});

export const CreateApplicationSchema = ApplicationFieldsSchema;
export type CreateApplicationInput = z.input<typeof CreateApplicationSchema>;
export type ApplicationFields = z.output<typeof ApplicationFieldsSchema>;

// For updates, every field is optional and defaults must NOT be applied.
export const UpdateApplicationSchema = z
  .object({
    company: text(200).min(1, "Company is required"),
    role: text(200).min(1, "Role is required"),
    location: text(200),
    url: text(2000),
    salary: text(100),
    status: StatusSchema,
    jobDescription: text(50_000),
    notes: text(10_000),
    appliedAt: optionalDate,
  })
  .partial();
export type UpdateApplicationInput = z.output<typeof UpdateApplicationSchema>;

export const AiAnalysisSchema = z.object({
  matchScore: z.number().describe("0-100: how well the candidate's resume fits this job"),
  summary: z
    .string()
    .describe("Two sentences: the overall fit and the single biggest lever to improve it"),
  matchedSkills: z
    .array(z.string())
    .describe("Skills/requirements from the posting the resume already shows (max 10, short)"),
  missingSkills: z
    .array(z.string())
    .describe("Important requirements the resume lacks or doesn't show (max 8, short)"),
  tailoredBullets: z
    .array(z.string())
    .describe("4-6 resume bullets rewritten from the candidate's real experience to fit this job"),
  interviewTips: z.array(z.string()).describe("3-5 specific things to prepare for this interview"),
});
export type AiAnalysis = z.infer<typeof AiAnalysisSchema>;

/** What Claude extracts from a pasted posting or a fetched job page. */
export const ExtractedJobSchema = z.object({
  found: z.boolean().describe("false if the input is not a job posting or could not be read"),
  company: z.string().describe("Hiring company name, or empty"),
  role: z.string().describe("Job title, or empty"),
  location: z.string().describe("City/region and remote policy, e.g. 'Remote (US)', or empty"),
  salary: z.string().describe("Pay range exactly as stated, e.g. '$120k–$140k', or empty"),
  jobDescription: z
    .string()
    .describe(
      "The posting's responsibilities and requirements as clean plain text (bullets with '- '), without boilerplate like EEO statements, benefits lists or cookie notices",
    ),
});
export type ExtractedJob = z.infer<typeof ExtractedJobSchema>;

export const ImportRequestSchema = z.object({
  input: z.string().trim().min(20, "Paste a job posting or a link to one").max(60_000),
});

export const AiRequestSchema = z.object({ id: z.number().int().positive() });
export const ResumeSchema = z.object({ resume: z.string().max(100_000) });
export const SignInSchema = z.object({ password: z.string().min(1).max(500) });

export interface Application extends ApplicationFields {
  id: number;
  createdAt: string;
  updatedAt: string;
  analysis: AiAnalysis | null;
  coverLetter: string | null;
}
