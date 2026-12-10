// Noticeboard local web server. Uses only Node's built-in modules.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const aiRequests = [];
const AI_LIMIT = Number(process.env.AI_REQUESTS_PER_MINUTE || 12);

function send(res, status, data, type = 'application/json; charset=utf-8') {
  const body = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data));
  res.writeHead(status, { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'POST' && pathname === '/api/analyze') {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 30000) req.destroy(); });
    req.on('end', async () => {
      try {
        const notice = String(JSON.parse(raw).notice || '').slice(0, 20000);
        if (notice.trim().length < 20) return send(res, 400, { error: 'Paste a little more of the notice first.' });
        if (!process.env.GEMINI_API_KEY) return send(res, 200, { mode: 'demo' });
        const now = Date.now();
        while (aiRequests.length && aiRequests[0] < now - 60_000) aiRequests.shift();
        if (aiRequests.length >= AI_LIMIT) return send(res, 429, { error: 'This demo has reached its short-term request limit. Please try again in a minute.' });
        aiRequests.push(now);
        const prompt = `You help teenagers understand school notices. Extract only facts stated in the notice. Never invent missing details; use "Not stated in the notice". Keep language plain, warm, and concise. Do not give medical, legal, or safety guarantees. Return JSON only with exactly these fields: title, summary, when, where, bring, deadline (strings), tasks (array of up to 4 short action strings).\n\nNOTICE:\n${notice}`;
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }),
          signal: AbortSignal.timeout(25000)
        });
        if (!response.ok) throw new Error('AI service could not analyze this notice. Check the API key and try again.');
        const data = await response.json();
        const answer = JSON.parse(data.candidates[0].content.parts[0].text);
        return send(res, 200, { ...answer, mode: 'ai' });
      } catch (err) {
        return send(res, 502, { error: err.message || 'AI response incomplete. Please try again.' });
      }
    });
    return;
  }
  const file = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
  const full = path.resolve(root, file);
  if (!full.startsWith(root + path.sep)) return send(res, 403, 'Forbidden', 'text/plain');
  fs.readFile(full, (err, data) => {
    if (err) return send(res, 404, 'File not found', 'text/plain; charset=utf-8');
    const type = full.endsWith('.html') ? 'text/html; charset=utf-8' : full.endsWith('.css') ? 'text/css' : full.endsWith('.js') ? 'text/javascript' : 'text/plain';
    send(res, 200, data, type);
  });
});

const port = Number(process.env.PORT || 8000);
const host = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
server.listen(port, host, () => console.log(`Noticeboard listening on ${host}:${port}`));
