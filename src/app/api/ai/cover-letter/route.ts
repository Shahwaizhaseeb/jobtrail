import { streamCoverLetter } from "@/lib/ai";
import { saveCoverLetter } from "@/lib/db";
import { handler } from "@/lib/http";
import { loadAiContext } from "../context";

export const maxDuration = 120;

/** Streams the letter as plain text; it's saved once complete. */
export const POST = handler(async (request: Request) => {
  const { app, resume } = await loadAiContext(request);
  const body = streamCoverLetter(app, resume, (letter) => saveCoverLetter(app.id, letter));
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
});
