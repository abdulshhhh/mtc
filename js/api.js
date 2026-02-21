/**
 * api.js — NammaVandi
 * ---------------------------------------------------------------
 * Thin, promise-based API client.
 * Replace BASE_URL with real backend. Mock mode is enabled by
 * default (MOCK = true) so the UI can be demoed without a server.
 * ---------------------------------------------------------------
 */

const BASE_URL = 'https://api.nammavandi.tn.gov.in'; // ← swap with real API
const MOCK     = true;  // Set false in production

/** Token storage helpers (sessionStorage for short-term auth) */
const TokenStore = {
  save:   (token) => sessionStorage.setItem('nv_token', token),
  get:    ()      => sessionStorage.getItem('nv_token'),
  clear:  ()      => sessionStorage.removeItem('nv_token'),
  exists: ()      => !!sessionStorage.getItem('nv_token'),
};

/**
 * Generic fetch wrapper with consistent error shape.
 * @returns {Promise<{ok:boolean, data?:any, error?:string}>}
 */
async function request(endpoint, options = {}) {
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.message ?? `Error ${response.status}` };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: 'Network error. Please check your connection.' };
  }
}

/* ── Mock helpers ── */
function mockDelay(ms = 1200) {
  return new Promise(res => setTimeout(res, ms));
}

/* Mock OTP storage (demo only — never do this in prod) */
let _mockOtp = '';

/**
 * sendOtp(phone)
 * ---------------------------------------------------------------
 * Sends OTP to the given phone number.
 * POST /auth/send-otp  { phone }
 *
 * @param {string} phone — 10-digit Indian mobile number
 * @returns {Promise<{ok:boolean, error?:string}>}
 */
async function sendOtp(phone) {
  if (MOCK) {
    await mockDelay(1400);
    _mockOtp = '123456'; // Fixed demo OTP; surface in console only
    console.info('[NammaVandi Mock] OTP generated:', _mockOtp);
    return { ok: true };
  }
  return request('/auth/send-otp', {
    method: 'POST',
    body:   JSON.stringify({ phone }),
  });
}

/**
 * verifyOtp(phone, otp)
 * ---------------------------------------------------------------
 * Verifies OTP and returns auth token on success.
 * POST /auth/verify-otp  { phone, otp }
 *
 * @param {string} phone
 * @param {string} otp — 6-digit string
 * @returns {Promise<{ok:boolean, token?:string, error?:string}>}
 */
async function verifyOtp(phone, otp) {
  if (MOCK) {
    await mockDelay(1200);
    if (otp === _mockOtp) {
      const token = `mock_token_${Date.now()}`;
      TokenStore.save(token);
      return { ok: true, token };
    }
    return { ok: false, error: 'Incorrect OTP. Please try again.' };
  }
  const result = await request('/auth/verify-otp', {
    method: 'POST',
    body:   JSON.stringify({ phone, otp }),
  });
  if (result.ok && result.data?.token) {
    TokenStore.save(result.data.token);
  }
  return result;
}

/**
 * resendOtp(phone)
 * ---------------------------------------------------------------
 * Requests a new OTP for the same phone number.
 *
 * @param {string} phone
 * @returns {Promise<{ok:boolean, error?:string}>}
 */
async function resendOtp(phone) {
  if (MOCK) {
    await mockDelay(1000);
    _mockOtp = '123456';
    console.info('[NammaVandi Mock] OTP resent:', _mockOtp);
    return { ok: true };
  }
  return request('/auth/send-otp', {
    method: 'POST',
    body:   JSON.stringify({ phone }),
  });
}
