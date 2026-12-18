import { isOwner, requireOwner } from "@/lib/auth";
import { createApplication, listApplications } from "@/lib/db";
import { demoApplications } from "@/lib/demo";

export async function GET() {
  // Visitors see sample data, never the owner's real job search.
  return Response.json((await isOwner()) ? listApplications() : demoApplications());
}

export async function POST(request: Request) {
  const denied = await requireOwner();
  if (denied) return denied;
  try {
    const body = await request.json();
    return Response.json(createApplication(body), { status: 201 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Invalid request" },
      { status: 400 },
    );
  }
}
