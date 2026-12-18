import { getResume, setResume } from "@/lib/db";
import { assertOwner, handler, parseBody } from "@/lib/http";
import { ResumeSchema } from "@/lib/schemas";

export const GET = handler(async () => {
  await assertOwner();
  return Response.json({ resume: getResume() });
});

export const PUT = handler(async (request: Request) => {
  await assertOwner();
  const { resume } = await parseBody(request, ResumeSchema);
  setResume(resume);
  return Response.json({ resume });
});
