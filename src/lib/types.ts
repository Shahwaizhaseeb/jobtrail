export const STATUSES = [
  "wishlist",
  "applied",
  "interview",
  "offer",
  "rejected",
] as const;

export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  wishlist: "Wishlist",
  applied: "Applied",
  interview: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
};

export interface AiAnalysis {
  matchScore: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  tailoredBullets: string[];
  interviewTips: string[];
}

export interface Application {
  id: number;
  company: string;
  role: string;
  location: string;
  url: string;
  salary: string;
  status: Status;
  jobDescription: string;
  notes: string;
  appliedAt: string | null;
  createdAt: string;
  updatedAt: string;
  analysis: AiAnalysis | null;
  coverLetter: string | null;
}

export type ApplicationInput = Partial<
  Omit<Application, "id" | "createdAt" | "updatedAt" | "analysis" | "coverLetter">
>;
