import { analyzeFit } from "@/lib/ai";
import { getApplication, saveAnalysis } from "@/lib/db";
import { handler } from "@/lib/http";
import { loadAiContext } from "../context";

export const maxDuration = 120;

export const POST = handler(async (request: Request) => {
  const { app, resume } = await loadAiContext(request);
  saveAnalysis(app.id, await analyzeFit(app, resume));
  return Response.json(getApplication(app.id));
});
