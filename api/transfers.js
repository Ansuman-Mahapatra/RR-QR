// Vercel Serverless Function for 6-digit share code lookup.
// Uses Upstash/Vercel KV REST API when configured, with an in-memory warm fallback.

const MEMORY_STORE = globalThis.__rrTransfers || (globalThis.__rrTransfers = new Map());
const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const TTL_SEC = 86400;

function getKvConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

function pruneExpiredMemory() {
  const now = Date.now();
  for (const [key, entry] of MEMORY_STORE.entries()) {
    if (now - entry.createdAt > TTL_MS) {
      MEMORY_STORE.delete(key);
    }
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const kv = getKvConfig();

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const code = String(body?.code || '').replace(/\D/g, '');
      const url = String(body?.url || '').trim();
      const type = String(body?.type || 'link');
      const title = body?.title ? String(body.title).slice(0, 120) : undefined;

      if (code.length !== 6 || !url) {
        return res.status(400).json({ error: 'Valid 6-digit code and url are required.' });
      }

      const record = {
        code,
        url,
        type,
        title,
        createdAt: Number(body?.createdAt) || Date.now(),
      };

      if (kv) {
        const kvRes = await fetch(`${kv.url}/set/rr_code_${code}/${encodeURIComponent(JSON.stringify(record))}?EX=${TTL_SEC}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${kv.token}` },
        });
        if (!kvRes.ok) {
          throw new Error(`KV write failed: ${kvRes.status}`);
        }
        return res.status(200).json({ ok: true, storage: 'kv', record });
      }

      pruneExpiredMemory();
      MEMORY_STORE.set(code, record);
      return res.status(200).json({ ok: true, storage: 'memory', record });
    } catch (err) {
      return res.status(500).json({ error: err?.message || 'Failed to save transfer code.' });
    }
  }

  if (req.method === 'GET') {
    try {
      const code = String(req.query?.code || '').replace(/\D/g, '');
      if (code.length !== 6) {
        return res.status(400).json({ error: 'A 6-digit code query parameter is required.' });
      }

      if (kv) {
        const kvRes = await fetch(`${kv.url}/get/rr_code_${code}`, {
          headers: { Authorization: `Bearer ${kv.token}` },
        });
        if (kvRes.ok) {
          const data = await kvRes.json();
          if (data?.result) {
            const record = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
            return res.status(200).json({ ok: true, storage: 'kv', record });
          }
        }
        return res.status(404).json({ ok: false, error: 'Code not found.' });
      }

      pruneExpiredMemory();
      const record = MEMORY_STORE.get(code);
      if (!record) {
        return res.status(404).json({ ok: false, error: 'Code not found.' });
      }
      return res.status(200).json({ ok: true, storage: 'memory', record });
    } catch (err) {
      return res.status(500).json({ error: err?.message || 'Failed to look up transfer code.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}
