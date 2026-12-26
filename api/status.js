const TOPIC_RE = /^[a-zA-Z0-9_-]{4,80}$/;
const SINCE_RE = /^[a-zA-Z0-9]{1,16}$/;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const topic = String((req.query && req.query.topic) || "").trim();
  const since = String((req.query && req.query.since) || "30s").trim();

  if (!TOPIC_RE.test(topic)) {
    return res.status(400).json({ ok: false, error: "Invalid topic" });
  }
  if (!SINCE_RE.test(since)) {
    return res.status(400).json({ ok: false, error: "Invalid since" });
  }

  try {
    const url = `https://ntfy.sh/${encodeURIComponent(topic)}/json?poll=1&since=${encodeURIComponent(since)}`;
    const upstream = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": "hp-remote-vercel-relay/1.0"
      }
    });

    const text = await upstream.text().catch(() => "");
    if (!upstream.ok) {
      return res.status(upstream.status).send(text || `Upstream HTTP ${upstream.status}`);
    }

    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    return res.status(200).send(text);
  } catch (err) {
    return res.status(502).send((err && err.message) ? err.message : "Upstream fetch failed");
  }
};
