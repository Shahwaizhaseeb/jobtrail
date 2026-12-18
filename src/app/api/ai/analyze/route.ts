import { analyzeFit } from "@/lib/ai";
import { getApplication, saveAnalysis } from "@/lib/db";
import { errorResponse, loadContext } from "../_shared";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const { app, resume } = await loadContext(request);
    saveAnalysis(app.id, await analyzeFit(app, resume));
    return Response.json(getApplication(app.id));
  } catch (err) {
    return errorResponse(err);
  }
}
