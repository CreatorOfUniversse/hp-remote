const TOPIC_RE = /^[a-zA-Z0-9_-]{4,80}$/;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (_) {
      return res.status(400).json({ ok: false, error: "Invalid JSON" });
    }
  }

  const topic = String((body && body.topic) || "").trim();
  const message = String((body && body.message) || "").trim();

  if (!TOPIC_RE.test(topic)) {
    return res.status(400).json({ ok: false, error: "Invalid topic" });
  }
  if (!message || message.length > 256) {
    return res.status(400).json({ ok: false, error: "Invalid message" });
  }

  try {
    const upstream = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "User-Agent": "hp-remote-vercel-relay/1.0"
      },
      body: message
    });

    const text = await upstream.text().catch(() => "");
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        ok: false,
        status: upstream.status,
        error: text.slice(0, 200) || `Upstream HTTP ${upstream.status}`
      });
    }

    return res.status(200).json({ ok: true, status: upstream.status });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: (err && err.message) ? err.message : "Upstream fetch failed"
    });
  }
};
