import { draftCoverLetter } from "@/lib/ai";
import { getApplication, saveCoverLetter } from "@/lib/db";
import { errorResponse, loadContext } from "../_shared";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const { app, resume } = await loadContext(request);
    saveCoverLetter(app.id, await draftCoverLetter(app, resume));
    return Response.json(getApplication(app.id));
  } catch (err) {
    return errorResponse(err);
  }
}
