import {
  authEnabled,
  checkPassword,
  endSession,
  isOwner,
  startSession,
} from "@/lib/auth";

// Who am I?
export async function GET() {
  return Response.json({ owner: await isOwner(), authEnabled: authEnabled() });
}

// Sign in
export async function POST(request: Request) {
  const { password } = (await request.json().catch(() => ({}))) as {
    password?: unknown;
  };
  if (typeof password !== "string" || !checkPassword(password)) {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: "Wrong password" }, { status: 401 });
  }
  await startSession();
  return Response.json({ owner: true });
}

// Sign out
export async function DELETE() {
  await endSession();
  return Response.json({ owner: false });
}
