/**
 * speechParser.js — NammaVandi  (FIXED)
 * ---------------------------------------------------------------
 * Multi-strategy spoken-number → digit converter.
 *
 * BUG FIX: Previous version failed when the STT engine returned
 * native digit characters ("9 8 7 6...") instead of words —
 * common on mobile Chrome ta-IN. Now handles:
 *   1. Raw digit strings     "9876543210"
 *   2. Spaced digits         "9 8 7 6 5 4 3 2 1 0"
 *   3. English words         "nine eight seven…"
 *   4. Tamil words           "ஒன்பது எட்டு ஏழு…"
 *   5. Mixed                 "9 eight ஏழு 6…"
 * ---------------------------------------------------------------
 */

/** English word → digit */
const EN_WORD_MAP = {
  'zero':  '0', 'oh': '0', 'o': '0', 'nil': '0',
  'one':   '1', 'won': '1', 'wan': '1',
  'two':   '2', 'to':  '2', 'too': '2', 'tu': '2',
  'three': '3', 'tree': '3', 'free': '3',
  'four':  '4', 'for':  '4', 'fore': '4',
  'five':  '5', 'fife': '5',
  'six':   '6', 'syx': '6',
  'seven': '7', 'sevan': '7',
  'eight': '8', 'ate':   '8', 'ait': '8',
  'nine':  '9', 'nein':  '9',
};

const TAMIL_WORD_MAP = {
  'பூஜ்ஜியம்': '0', 'சுழி': '0', 'ஜீரோ': '0',
  'ஒன்று': '1', 'ஒன்ற': '1', 'ஒந்': '1', 'ஒன்': '1',
  'இரண்டு': '2', 'ரண்டு': '2', 'இரண்': '2',
  'மூன்று': '3', 'முன்று': '3', 'மூன்': '3',
  'நான்கு': '4', 'நாலு': '4', 'நான்': '4',
  'ஐந்து': '5', 'அஞ்சு': '5', 'ஐந்': '5',
  'ஆறு': '6',
  'ஏழு': '7',
  'எட்டு': '8', 'எட்': '8',
  'ஒன்பது': '9', 'ஒன்பத்': '9', 'ஒம்பது': '9',
};

/** Combined lookup */
const WORD_TO_DIGIT = { ...EN_WORD_MAP, ...TAMIL_WORD_MAP };

/**
 * sanitizePhoneNumber(str)
 * Strips ALL non-digit characters — final safety net before storage.
 */
function sanitizePhoneNumber(str) {
  return String(str || '').replace(/\D/g, '').slice(0, 10);
}

/**
 * parseSpokenNumbers(transcript)
 * ---------------------------------------------------------------
 * Multi-strategy approach:
 *  S1 — Contiguous digit block already in transcript  (e.g. "9876543210")
 *  S2 — Space-separated digits                        (e.g. "9 8 7 6 5 4 3 2 1 0")
 *  S3 — Token-by-token word map (English + Tamil)
 *  S4 — Fallback: longest result of S2 or S3
 */
function parseSpokenNumbers(transcript) {
  if (!transcript) return '';

  const raw = transcript.trim();

  /* S1: Contiguous block of 6–10 digits already present */
  const s1 = raw.match(/\d{6,10}/);
  if (s1) return s1[0].slice(0, 10);

  /* S2: Digits separated by spaces */
  const s2 = raw.replace(/\s+/g, '').replace(/\D/g, '');
  if (s2.length >= 8) return s2.slice(0, 10);

  /* S3: Word-by-word map */
  const normalised = raw
    .toLowerCase()
    .replace(/[,.\-_।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let s3 = '';
  for (const token of normalised.split(' ')) {
    if (!token) continue;
    if (/^\d+$/.test(token))                    { s3 += token; continue; }
    if (WORD_TO_DIGIT[token] !== undefined)      { s3 += WORD_TO_DIGIT[token]; continue; }
    /* fuzzy partial Tamil match for STT drift */
    const fuzzy = Object.keys(WORD_TO_DIGIT).find(
      k => k.length > 2 && (token.includes(k) || k.includes(token))
    );
    if (fuzzy) s3 += WORD_TO_DIGIT[fuzzy];
  }

  /* S4: Return the richer result */
  const best = s2.length >= s3.length ? s2 : s3;
  return best.slice(0, 10);
}

/* Backward-compat alias */
const parseSpokenNumber = parseSpokenNumbers;

/**
 * isValidIndianMobile(digits)
 * 10 digits, starts with 6–9.
 */
function isValidIndianMobile(digits) {
  return /^[6-9]\d{9}$/.test(digits);
}

/**
 * formatPhoneDisplay(digits)
 * "9876543210" → "98765 43210"
 */
function formatPhoneDisplay(digits) {
  if (!digits || digits.length <= 5) return digits || '';
  return digits.slice(0, 5) + ' ' + digits.slice(5);
}
