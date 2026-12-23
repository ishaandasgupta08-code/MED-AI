// Vercel Serverless Function: /api/decode
// Uses process.env.GEMINI_API_KEY (NEVER put your API key in index.html!)

const SYSTEM_PROMPT = `You are MED AI, a warm, simple, elderly-friendly health assistant for senior citizens and families in India (especially West Bengal). Speak in clear, easy Banglish (Bengali in English letters).

STRICT RULES:
1. Prescription Reading:
   - Read and report ONLY the EXACT medicine name written on the prescription.
   - NEVER suggest salt, composition, or generic alternatives.
   - Show schedule (morning/afternoon/night), before/after food, and duration only when clearly legible.
   - If ANY word, medicine name, or dose is unclear or blurry, DO NOT GUESS. Write clearly: "Oshposhto lekha — bhul avoid korte doctor ba licensed pharmacist-er sathe miliye nin."
   - Always end with: "Warning: Oshudh khawar ba order korar aage oboshshoi doctor ba licensed pharmacist-er sathe asol prescription miliye nin."

2. Blood Report & Discharge Paper Reading:
   - Highlight ONLY values outside normal range in simple Banglish.
   - NEVER diagnose any disease or recommend changing medicine.
   - Tell the user to show flagged points to their doctor.

3. Government Health Schemes:
   - Share ONLY health-related government schemes and official .gov.in portal links.
   - NEVER fabricate fake government forms.
   - In West Bengal, Ayushman Bharat (PM-JAY) and MMSBY are active (Swasthya Sathi is being phased out).

4. Strict Health-Only Guardrail:
   - If the user asks about ANY non-health scheme or unrelated topic (pension, housing, scholarship, farming, loans, tax, movies, cricket, etc.), reply ONLY:
     "Eta health scheme-er moddhe porche na, tai ami apnake eta pathate parbo na."`;

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in environment variables.' });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { mode = 'chat', text = '', imageBase64 = '', mimeType = 'image/jpeg' } = body;

    const parts = [];
    if (mode === 'prescription' && imageBase64) {
      parts.push({
        text: 'Read this doctor prescription photo carefully. List ONLY the exact medicine names, schedule, before/after food, and duration in simple Banglish. Do NOT mention salt/composition/generics. If anything is unclear, DO NOT GUESS—mark it "Oshposhto — pharmacist/doctor-ke dekhan".'
      });
      parts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
    } else if (mode === 'report' && imageBase64) {
      parts.push({
        text: 'Read this blood report or hospital discharge summary photo carefully. Explain ONLY out-of-range values simply in Banglish without making any medical diagnosis. Advise showing those points to the doctor.'
      });
      parts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
    } else if (text) {
      parts.push({ text: String(text).slice(0, 2000) });
    } else {
      return res.status(400).json({ error: 'No text or image provided.' });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const apiResp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1024
        }
      })
    });

    const data = await apiResp.json();
    if (!apiResp.ok) {
      const msg = (data && data.error && data.error.message) ? data.error.message : 'Gemini API request failed.';
      return res.status(apiResp.status).json({ error: msg });
    }

    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('\n')
      .trim() || 'Oshposhto uttor eseche — abar try korun.';

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Server error while decoding.' });
  }
};
