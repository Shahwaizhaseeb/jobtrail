import { authEnabled, checkPassword, endSession, isOwner, startSession } from "@/lib/auth";
import { handler, HttpError, parseBody } from "@/lib/http";
import { SignInSchema } from "@/lib/schemas";
import { createRateLimiter } from "@/lib/session";

// 5 attempts per 15 minutes per client IP.
const limiter = createRateLimiter(5, 15 * 60 * 1000);

export const GET = handler(async () =>
  Response.json({ owner: await isOwner(), authEnabled: authEnabled() }),
);

export const POST = handler(async (request: Request) => {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const retryMs = limiter.hit(ip);
  if (retryMs > 0) {
    throw new HttpError(429, `Too many attempts. Try again in ${Math.ceil(retryMs / 60_000)} min.`);
  }
  const { password } = await parseBody(request, SignInSchema);
  if (!checkPassword(password)) throw new HttpError(401, "Wrong password");
  limiter.reset(ip);
  await startSession();
  return Response.json({ owner: true });
});

export const DELETE = handler(async () => {
  await endSession();
  return Response.json({ owner: false });
});
