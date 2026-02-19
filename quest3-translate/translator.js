const axios = require('axios');

const API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY;

async function translateOfficial(text, sourceLang = 'ko', targetLang = 'en') {
  if (!text.trim()) return '';

  const url = `https://translation.googleapis.com/language/translate/v2?key=${API_KEY}`;
  const { data } = await axios.post(url, {
    q: text,
    source: sourceLang,
    target: targetLang,
    format: 'text',
  });

  return data.data.translations[0].translatedText;
}

async function translateFree(text, sourceLang = 'ko', targetLang = 'en') {
  if (!text.trim()) return '';

  const encoded = encodeURIComponent(text);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encoded}`;

  const { data } = await axios.get(url, { timeout: 10000 });

  const translated = data[0]
    .filter(Boolean)
    .map((chunk) => chunk[0])
    .join('');

  return translated;
}

async function translatePages(pages) {
  const translate = API_KEY ? translateOfficial : translateFree;
  const strategy = API_KEY ? 'Cloud Translation API' : 'Free endpoint (dev only)';
  console.log(`[Translator] Using: ${strategy}`);

  const { default: pLimit } = await import('p-limit');
  const limit = pLimit(3);

  return Promise.all(
    pages.map((text, i) =>
      limit(async () => {
        if (!text.trim()) return '';
        try {
          const result = await translate(text);
          console.log(`Translator Page ${i + 1} translated (${text.length} chars)`);
          return result;
        } catch (err) {
          console.error(`Translator Page ${i + 1} failed: ${err.message}`);
          return text;
        }
      })
    )
  );
}

module.exports = { translatePages };