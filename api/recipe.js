// Vercel function: keeps the Gemini key on the server.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const { prompt, image, useLink } = req.body || {};
  if (typeof prompt !== 'string' || !prompt || prompt.length > 20000)
    return res.status(400).json({ error: 'Missing or too long input' });

  const parts = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: 'image/jpeg', data: image } });
  const body = { contents: [{ role: 'user', parts }] };
  // Links: let Gemini open the page. Everything else: ask for pure JSON.
  if (useLink) body.tools = [{ url_context: {} }];
  else body.generationConfig = { responseMimeType: 'application/json' };

  // Try the main model, then a backup, retrying when Google is busy (503/429).
  const models = [process.env.GEMINI_MODEL || 'gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  try {
    let data, ok = false, status = 500;
    for (let round = 0; round < 3 && !ok; round++) {
      for (const model of models) {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
          body: JSON.stringify(body)
        });
        data = await r.json(); ok = r.ok; status = r.status;
        if (ok) break;
        console.error(model, data.error);
        if (status !== 503 && status !== 429 && status !== 404) break;
      }
      if (!ok && (status === 503 || status === 429)) await new Promise(t => setTimeout(t, 1500));
      else if (!ok) break;
    }
    if (!ok) return res.status(status).json({ error: 'AI request failed' });
    const text = data.candidates[0].content.parts.map(p => p.text || '').join('');
    res.status(200).json(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Something went wrong' });
  }
}
