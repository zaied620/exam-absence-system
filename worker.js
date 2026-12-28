export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/absence") {
      if (request.method === "POST") {
        let data;
        try { data = await request.json(); }
        catch {
          const fd = await request.formData().catch(() => null);
          data = fd ? Object.fromEntries(fd) : null;
        }
        if (!data) return json({ ok: false, error: "بيانات غير صالحة" }, 400);

        const r = await env.DB.prepare(
          "INSERT INTO absence (payload, created_at) VALUES (?, ?)"
        ).bind(JSON.stringify(data), new Date().toISOString()).run();

        return json({ ok: true, id: r.meta.last_row_id });
      }

      if (request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, payload, created_at FROM absence ORDER BY id DESC LIMIT 500"
        ).all();
        return json({
          ok: true,
          rows: results.map(x => ({ id: x.id, created_at: x.created_at, ...JSON.parse(x.payload) }))
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};

function json(o, s = 200) {
  return new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}