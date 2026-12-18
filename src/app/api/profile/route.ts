import { requireOwner } from "@/lib/auth";
import { getResume, setResume } from "@/lib/db";

export async function GET() {
  const denied = await requireOwner();
  if (denied) return denied;
  return Response.json({ resume: getResume() });
}

export async function PUT(request: Request) {
  const denied = await requireOwner();
  if (denied) return denied;
  const { resume } = (await request.json()) as { resume?: unknown };
  setResume(typeof resume === "string" ? resume : "");
  return Response.json({ resume: getResume() });
}
