import type { AiAnalysis, Application, Status } from "./types";

/** Sample data: seeds a fresh database and is what signed-out visitors see. */
export const SAMPLES: {
  company: string;
  role: string;
  location: string;
  status: Status;
  daysAgo: number | null;
  salary: string;
}[] = [
  {
    company: "Stripe",
    role: "Software Engineer, New Grad",
    location: "Remote (US)",
    status: "interview",
    daysAgo: 12,
    salary: "$140k–$165k",
  },
  {
    company: "Figma",
    role: "Frontend Engineer",
    location: "San Francisco, CA",
    status: "applied",
    daysAgo: 5,
    salary: "$130k–$160k",
  },
  {
    company: "Notion",
    role: "Full-Stack Engineer",
    location: "New York, NY",
    status: "applied",
    daysAgo: 8,
    salary: "",
  },
  {
    company: "Datadog",
    role: "Software Engineer I",
    location: "Boston, MA",
    status: "rejected",
    daysAgo: 20,
    salary: "",
  },
  {
    company: "Vercel",
    role: "Developer Experience Engineer",
    location: "Remote",
    status: "wishlist",
    daysAgo: null,
    salary: "",
  },
  {
    company: "Linear",
    role: "Product Engineer",
    location: "Remote",
    status: "wishlist",
    daysAgo: null,
    salary: "",
  },
  {
    company: "Shopify",
    role: "Backend Developer",
    location: "Toronto, ON",
    status: "offer",
    daysAgo: 30,
    salary: "$125k CAD",
  },
];

const STRIPE_JD = `Software Engineer, New Grad (sample posting)

You'll build the APIs and dashboards that millions of businesses use to move money.
- Ship production code in TypeScript/React and a backend language (Ruby, Java or Go)
- Design reliable, well-tested APIs
- Work with SQL databases and reason about data consistency
- Collaborate across product, design and infrastructure
Nice to have: payments or fintech exposure, distributed systems coursework, open-source work.`;

const STRIPE_ANALYSIS: AiAnalysis = {
  matchScore: 78,
  summary:
    "Strong frontend and full-stack fundamentals line up well with this role. The biggest lever is showing backend reliability work: tests, data consistency and API design.",
  matchedSkills: [
    "TypeScript",
    "React",
    "REST API design",
    "SQL",
    "Git & code review",
    "Cross-functional teamwork",
  ],
  missingSkills: ["Ruby / Java / Go", "Distributed systems", "Payments domain"],
  tailoredBullets: [
    "Designed and shipped a typed REST API (Next.js, SQLite) serving a kanban app, with input validation and optimistic UI updates",
    "Integrated an LLM with schema-validated structured outputs, cutting malformed responses reaching the UI to zero",
    "Built reusable React + TypeScript components used across [N] views, reducing duplicate UI code by [X%]",
    "Partnered with a designer to run [N] usability tests and shipped fixes that raised task completion by [X%]",
  ],
  interviewTips: [
    "Prepare to design a small API end to end: idempotency keys, pagination and error formats",
    "Review SQL transactions and isolation levels: expect a data-consistency question",
    "Have a story about debugging a production-like issue under time pressure",
    "Read a recent Stripe engineering blog post and connect it to your work",
  ],
};

const STRIPE_LETTER = `Dear Hiring Team,

Stripe's APIs were the first I ever read and thought, "this is what good developer experience feels like." That is why the New Grad Software Engineer role stands out to me: I want to build the kind of reliable, well-designed systems I learned from.

(Sample cover letter: sign in to generate real ones from your own resume.)

Best regards,
Alex Rivera`;

export function demoApplications(): Application[] {
  const now = Date.now();
  const iso = (daysAgo: number) => new Date(now - daysAgo * 86_400_000).toISOString();
  return SAMPLES.map((s, i) => {
    const isStripe = s.company === "Stripe";
    return {
      id: -(i + 1), // negative ids never collide with real rows
      company: s.company,
      role: s.role,
      location: s.location,
      url: "",
      salary: s.salary,
      status: s.status,
      jobDescription: isStripe ? STRIPE_JD : `Sample posting for ${s.role} at ${s.company}.`,
      notes: "Demo data: sign in to track your own applications.",
      appliedAt: s.daysAgo === null ? null : iso(s.daysAgo).slice(0, 10),
      createdAt: iso((s.daysAgo ?? 2) + 1),
      updatedAt: iso(s.daysAgo === null ? i : Math.max(0, s.daysAgo - 3)),
      analysis: isStripe ? STRIPE_ANALYSIS : null,
      coverLetter: isStripe ? STRIPE_LETTER : null,
    };
  });
}
