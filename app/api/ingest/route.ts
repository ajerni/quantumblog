import { runSaturdayIssue } from "@/lib/ingest/run";

export async function POST(request: Request) {
  const secret = process.env.INGEST_SECRET?.trim();
  if (!secret) {
    return Response.json({ error: "INGEST_SECRET is not set." }, { status: 503 });
  }
  if (request.headers.get("x-ingest-secret") !== secret) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await runSaturdayIssue();
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Saturday run failed.";
    return Response.json({ error: message }, { status: 500 });
  }
}
