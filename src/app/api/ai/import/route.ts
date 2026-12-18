import { extractJob } from "@/lib/ai";
import { assertOwner, handler, parseBody } from "@/lib/http";
import { ImportRequestSchema } from "@/lib/schemas";

export const maxDuration = 120;

/** Extracts tracker fields from a pasted posting or a link. Doesn't save: the user reviews first. */
export const POST = handler(async (request: Request) => {
  await assertOwner("Sign in to use the AI assistant.");
  const { input } = await parseBody(request, ImportRequestSchema);
  return Response.json(await extractJob(input));
});
