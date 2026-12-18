import type { NextRequest } from "next/server";
import { deleteApplication, updateApplication } from "@/lib/db";
import { assertOwner, handler, HttpError, parseBody, parseId } from "@/lib/http";
import { UpdateApplicationSchema } from "@/lib/schemas";

type Ctx = RouteContext<"/api/applications/[id]">;

export const PATCH = handler(async (request: NextRequest, ctx: Ctx) => {
  await assertOwner();
  const id = parseId((await ctx.params).id);
  const updated = updateApplication(id, await parseBody(request, UpdateApplicationSchema));
  if (!updated) throw new HttpError(404, "Application not found");
  return Response.json(updated);
});

export const DELETE = handler(async (_request: NextRequest, ctx: Ctx) => {
  await assertOwner();
  const id = parseId((await ctx.params).id);
  if (!deleteApplication(id)) throw new HttpError(404, "Application not found");
  return new Response(null, { status: 204 });
});
