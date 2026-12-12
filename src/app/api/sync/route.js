// Demo-only cross-device relay so a customer's phone and the kasir laptop stay in sync over LAN.
// State lives in server memory (lost on restart, not shared between serverless instances).
// In production this is replaced by the real backend + realtime channel (see docs/BACKEND_GUIDELINE.md).

const store = globalThis.__posSync || (globalThis.__posSync = { rev: 0, state: null, events: [], evSeq: 0 });

export async function GET(request) {
  const url = new URL(request.url);
  const rev = Number(url.searchParams.get("rev")) || 0;
  const ev = Number(url.searchParams.get("ev")) || 0;
  return Response.json({
    rev: store.rev,
    state: store.state && store.rev > rev ? store.state : null,
    events: store.events.filter((e) => e.id > ev),
    evSeq: store.evSeq,
  });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body harus JSON" }, { status: 400 });
  }
  if (body.state && typeof body.state.rev === "number" && body.state.rev >= store.rev) {
    store.rev = body.state.rev;
    store.state = body.state;
  }
  if (body.event) {
    store.evSeq += 1;
    store.events.push({ id: store.evSeq, from: body.from, event: body.event });
    if (store.events.length > 100) store.events.splice(0, store.events.length - 100);
  }
  return Response.json({ ok: true, rev: store.rev, evSeq: store.evSeq });
}
