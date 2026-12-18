import type { NextRequest } from "next/server";
import { requireOwner } from "@/lib/auth";
import { deleteApplication, updateApplication } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/applications/[id]">,
) {
  const denied = await requireOwner();
  if (denied) return denied;
  const { id } = await ctx.params;
  const updated = updateApplication(Number(id), await request.json());
  if (!updated) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/applications/[id]">,
) {
  const denied = await requireOwner();
  if (denied) return denied;
  const { id } = await ctx.params;
  if (!deleteApplication(Number(id)))
    return Response.json({ error: "Not found" }, { status: 404 });
  return new Response(null, { status: 204 });
}
