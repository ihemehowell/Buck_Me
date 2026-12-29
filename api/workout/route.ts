// Forwards to the Python API from the server, so the shared secret never reaches the browser.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 2000) return Response.json({ error: "Request too large" }, { status: 413 });

  try {
    const res = await fetch(`${API_URL}/api/workout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": process.env.API_SECRET ?? "" },
      body,
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 422) return Response.json({ error: "No exercises fit" }, { status: 422 });
    if (!res.ok) {
      console.error(`Workout API answered ${res.status}`);
      return Response.json({ error: "Workout API failed" }, { status: 502 });
    }
    return Response.json(await res.json());
  } catch (error) {
    console.error("Workout API unreachable", error);
    return Response.json({ error: "Workout API unreachable" }, { status: 502 });
  }
}