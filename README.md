# MED AI — Live Gemini API Deploy Guide (Banglish)

Ei zip folder-e **MED AI**-er complete live website (`index.html`) ebong secure Gemini API backend (`api/decode.js`) dewa ache.

## Ki kore 5 minute-e LIVE korbe (Vercel — Free):

1. Ei zip file-ta **unzip** koro.
2. **[vercel.com](https://vercel.com/)**-e giye free account khulo (Google/GitHub diye sign in).
3. Tomar folder-ta (`index.html`, `api/decode.js`, `vercel.json`) ekta GitHub repository-te upload koro ebong Vercel-e **Import Project** koro.
4. Vercel dashboard-e jao: **Settings → Environment Variables**.
5. Notun variable add koro:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** *(Tomar Google AI Studio theke pawa `AIza...` key-ta — ekdom secret rakhbe!)*
   - *(Optional)* **Name:** `GEMINI_MODEL` — **Value:** `gemini-2.5-flash` (ba Google AI Studio-te active jekono Flash Vision model naam)
6. **Deploy / Redeploy** button-e click koro!

## Important Safety & Privacy Reminders
- **API Key kokhono `index.html`-e paste korbe na** — shudhu Vercel Environment Variables-ei rakhbe.
- Public user-der real prescription photo process korar age **Paid Tier** use kora safe (Google Free Tier-e data product improvement-e use korte pare).
- Public launch-er aage Terms of Use, Privacy Policy ebong Medical Disclaimer ekjon lawyer-ke diye review koriye nio.
