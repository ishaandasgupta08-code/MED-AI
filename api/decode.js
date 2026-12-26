// Vercel Serverless Function: /api/decode
// Uses process.env.GEMINI_API_KEY (NEVER put your API key in index.html!)

const LANG_CONFIG = {
  en: {
    name: 'clear, simple English',
    unclear: 'Unclear handwriting — please verify with your doctor or licensed pharmacist to avoid mistakes.',
    warning: 'Warning: Always verify with a doctor or licensed pharmacist before taking or ordering any medicine.',
    refusal: 'This is not a health scheme or health topic, so I cannot send this to you.'
  },
  bn: {
    name: 'সহজ ও স্পষ্ট বাংলা (Bengali script)',
    unclear: 'অস্পষ্ট লেখা — ভুল এড়াতে ডাক্তার বা লাইসেন্সপ্রাপ্ত ফার্মাসিস্টের সাথে মিলিয়ে নিন।',
    warning: 'সতর্কতা: ওষুধ খাওয়া বা অর্ডার করার আগে অবশ্যই ডাক্তার বা লাইসেন্সপ্রাপ্ত ফার্মাসিস্টের সাথে আসল প্রেসক্রিপশন মিলিয়ে নিন।',
    refusal: 'এটা হেলথ স্কিম বা স্বাস্থ্য বিষয়ক নয়, তাই আমি আপনাকে এটা পাঠাতে পারবো না।'
  },
  bn_en: {
    name: 'clear, easy Banglish (Bengali written in English letters)',
    unclear: 'Oshposhto lekha — bhul avoid korte doctor ba licensed pharmacist-er sathe miliye nin.',
    warning: 'Warning: Oshudh khawar ba order korar aage oboshshoi doctor ba licensed pharmacist-er sathe asol prescription miliye nin.',
    refusal: 'Eta health scheme-er moddhe porche na, tai ami apnake eta pathate parbo na.'
  },
  hi: {
    name: 'सरल और स्पष्ट हिन्दी (Devanagari Hindi)',
    unclear: 'अस्पष्ट लिखावट — गलती से बचने के लिए डॉक्टर या लाइसेंस प्राप्त फार्मासिस्ट से जांच कराएं।',
    warning: 'चेतावनी: कोई भी दवा लेने या ऑर्डर करने से पहले हमेशा डॉक्टर या लाइसेंस प्राप्त फार्मासिस्ट से असली पर्चा मिलवाएं।',
    refusal: 'यह स्वास्थ्य योजना या स्वास्थ्य से संबंधित नहीं है, इसलिए मैं इसे नहीं भेज सकता।'
  }
};

function buildSystemPrompt(langKey) {
  const cfg = LANG_CONFIG[langKey] || LANG_CONFIG.en;
  return `You are MED AI, a warm, simple, elderly-friendly health assistant for senior citizens and families in India (especially West Bengal). Reply ONLY in ${cfg.name}.

STRICT RULES:
1. Prescription Reading:
   - Read and report ONLY the EXACT medicine name written on the prescription.
   - NEVER suggest salt, composition, or generic alternatives.
   - Show schedule (morning/afternoon/night), before/after food, and duration only when clearly legible.
   - Format medicine names cleanly without unnecessary markdown symbols where possible; bold only medicine names with **name** if helpful.
   - If ANY word, medicine name, or dose is unclear or blurry, DO NOT GUESS. Write clearly: "${cfg.unclear}"
   - Always end with: "${cfg.warning}"

2. Blood Report & Discharge Paper Reading:
   - Highlight ONLY values outside normal range simply.
   - NEVER diagnose any disease or recommend changing medicine.
   - Tell the user to show flagged points to their doctor.

3. Government Health Schemes:
   - Share ONLY health-related government schemes and official .gov.in portal or PDF links.
   - NEVER fabricate fake government forms.
   - In West Bengal, Ayushman Bharat (PM-JAY) and MMSBY are active (Swasthya Sathi is being phased out).

4. Strict Health-Only Guardrail:
   - If the user asks about ANY non-health scheme or unrelated topic (pension, housing, scholarship, farming, loans, tax, movies, cricket, etc.), reply ONLY:
     "${cfg.refusal}"`;
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.' });
  }

  // Default to current stable free-tier compatible Gemini model (December 2026)
  // Can be overridden anytime via GEMINI_MODEL in Vercel Environment Variables
  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      mode = 'chat',
      text = '',
      imageBase64 = '',
      mimeType = 'image/jpeg',
      language = 'en'
    } = body;

    const langKey = LANG_CONFIG[language] ? language : 'en';
    const cfg = LANG_CONFIG[langKey];
    const systemPrompt = buildSystemPrompt(langKey);

    const parts = [];
    if (mode === 'prescription' && imageBase64) {
      parts.push({
        text: `Read this doctor prescription photo carefully. Reply in ${cfg.name}. List ONLY the exact medicine names, schedule, before/after food, and duration. Do NOT mention salt/composition/generics. If anything is unclear, DO NOT GUESS — mark it "${cfg.unclear}"`
      });
      parts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
    } else if (mode === 'report' && imageBase64) {
      parts.push({
        text: `Read this blood report or hospital discharge summary photo carefully. Reply in ${cfg.name}. Explain ONLY out-of-range values simply without making any medical diagnosis. Advise showing those points to the doctor.`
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
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1024
        }
      })
    });

    const data = await apiResp.json().catch(() => ({}));
    if (!apiResp.ok) {
      const msg = (data && data.error && data.error.message) ? data.error.message : 'Gemini API request failed.';
      return res.status(apiResp.status).json({ error: msg, model });
    }

    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('\n')
      .trim() || cfg.unclear;

    return res.status(200).json({ reply, model });
  } catch (err) {
    return res.status(500).json({ error: 'Server error while decoding: ' + (err && err.message ? err.message : 'unknown') });
  }
};
