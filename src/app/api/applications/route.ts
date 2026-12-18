import { isOwner } from "@/lib/auth";
import { createApplication, listApplications } from "@/lib/db";
import { demoApplications } from "@/lib/demo";
import { assertOwner, handler, parseBody } from "@/lib/http";
import { CreateApplicationSchema } from "@/lib/schemas";

// Visitors get sample data, never the owner's real job search.
export const GET = handler(async () =>
  Response.json((await isOwner()) ? listApplications() : demoApplications()),
);

export const POST = handler(async (request: Request) => {
  await assertOwner();
  const input = await parseBody(request, CreateApplicationSchema);
  return Response.json(createApplication(input), { status: 201 });
});
