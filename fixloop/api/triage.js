const words = (value = '') => new Set(String(value).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((word) => word.length > 2));
const score = (a, b) => {
  const left = words(a); const right = words(b);
  return Math.round([...left].filter((word) => right.has(word)).length / Math.max(1, new Set([...left, ...right]).size) * 100);
};

function redact(text = '') {
  return String(text).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b(?:\+?\d[\d .()-]{7,}\d)\b/g, '[phone]');
}

export default async function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Use POST.' });
  const issue = request.body?.issue;
  if (request.body?.action === 'link') {
    const relatedKey = String(request.body?.relatedKey || '').slice(0, 80);
    if (!issue?.key || !relatedKey) return response.status(400).json({ error: 'Issue and related keys are required.' });
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return response.status(200).json({ saved: false, mode: 'local demo' });
    const saved = await fetch(`${process.env.SUPABASE_URL}/rest/v1/ticket_links`, {
      method: 'POST',
      headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ issue_key: String(issue.key).slice(0, 80), related_key: relatedKey })
    });
    return response.status(saved.ok ? 200 : 502).json({ saved: saved.ok, mode: 'Supabase' });
  }
  const candidates = Array.isArray(request.body?.candidates) ? request.body.candidates : [];
  if (!issue?.summary) return response.status(400).json({ error: 'An issue summary is required.' });

  const ranked = candidates.map((item) => ({ key: item.key, score: score(issue.summary, item.summary), summary: item.summary }))
    .sort((a, b) => b.score - a.score).slice(0, 5);
  let summary = `This report describes: ${redact(issue.summary)}. Review the closest matches and confirm the reproduction steps before creating a handoff.`;
  let mode = 'local demo';

  if (process.env.GROQ_API_KEY) {
    try {
      const groq = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
          temperature: 0.2,
          max_tokens: 180,
          messages: [
            { role: 'system', content: 'Summarize the issue and possible duplicate matches in 2 concise sentences. Do not invent facts or claim that issues are duplicates. Ask a human to verify.' },
            { role: 'user', content: JSON.stringify({ issue: redact(issue.summary), candidates: ranked.map((item) => ({ key: item.key, summary: redact(item.summary), similarity: item.score })) }) }
          ]
        })
      });
      if (groq.ok) {
        const result = await groq.json();
        summary = result.choices?.[0]?.message?.content || summary;
        mode = 'Groq AI';
      }
    } catch { /* Keep deterministic summary if AI is offline or rate-limited. */ }
  }

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      await fetch(`${process.env.SUPABASE_URL}/rest/v1/triage_events`, {
        method: 'POST',
        headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ issue_key: String(issue.key || '').slice(0, 80), candidate_count: ranked.length, created_at: new Date().toISOString() })
      });
    } catch { /* Storage is optional; never block the triage response. */ }
  }
  return response.status(200).json({ summary, ranked, mode });
}
