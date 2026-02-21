/**
 * i18n.js — NammaVandi
 * ---------------------------------------------------------------
 * Bilingual (Tamil + English) translation system.
 * Usage:
 *   I18n.setLang('ta');        // switch to Tamil
 *   I18n.t('phone.title');     // get translated string
 *   I18n.apply();              // re-render all data-i18n elements
 * ---------------------------------------------------------------
 */

const TRANSLATIONS = {

  /* ── English ── */
  en: {
    lang_toggle:        'தமிழ்',          // shown on btn when EN is active (switches to TA)
    lang_label:         'EN',

    // Header
    tagline:            'Tamil Nadu Smart Mobility',

    // Screen 1 — Phone
    phone_welcome:      'Welcome! 👋',
    phone_subtitle:     'Enter or speak your mobile number to continue.',
    mic_helper:         '📣 Tap the mic and say your phone number',
    mic_tap:            'Tap to speak',
    mic_listening:      'Listening…',
    mic_captured:       '✓ Number captured',
    or_type:            'or type manually',
    phone_label:        'Mobile Number',
    phone_placeholder:  '98765 43210',
    send_otp:           'Get OTP',
    trust_badge:        'Government of Tamil Nadu — Secure Login',

    // Screen 2 — OTP
    otp_title:          'Verify OTP',
    otp_subtitle:       'We sent a 6-digit code to',
    change_number:      'Change Number',
    resend_otp:         'Resend OTP',
    verify_login:       'Verify & Login',
    demo_hint:          '🔒 Demo mode — Use OTP 123456',
    resend_in:          'Resend in',

    // Screen 3 — User Details
    details_title:      'Your Details',
    details_subtitle:   'Help us personalise your journey.',
    first_name_label:   'First Name',
    first_name_ph:      'e.g. Arjun',
    last_name_label:    'Last Name',
    last_name_ph:       'e.g. Kumar',
    age_label:          'Age',
    age_ph:             'e.g. 35',
    gender_label:       'Gender',
    gender_male:        'Male',
    gender_female:      'Female',
    gender_other:       'Other',
    gender_pnts:        'Prefer not to say',
    details_next:       'Continue',
    err_first_name:     'Please enter your first name.',
    err_last_name:      'Please enter your last name.',
    err_age:            'Please enter a valid age (1–120).',
    err_gender:         'Please select your gender.',

    // Screen 4 — Blood Group
    blood_title:        'Blood Group',
    blood_subtitle:     'Your blood group helps us in emergencies.',
    blood_hint:         'Select your blood group',
    blood_skip:         'Skip for now',
    blood_next:         'Continue',

    // Screen 5 — Profile Confirmation
    profile_title:      'Profile Summary',
    profile_subtitle:   'Review and confirm your details.',
    profile_name:       'Name',
    profile_age:        'Age',
    profile_gender:     'Gender',
    profile_blood:      'Blood Group',
    profile_edit:       'Edit',
    profile_finish:     'Finish Setup',
    profile_years:      'years',
    profile_noBlood:    'Not specified',

    // Success
    success_title:      'Login Successful!',
    success_sub:        'Welcome aboard NammaVandi. 🚌',
    setup_success_title:'Profile Saved!',
    setup_success_sub:  'Your NammaVandi profile is ready. Safe travels!',
  },

  /* ── Tamil ── */
  ta: {
    lang_toggle:        'English',        // shown on btn when TA is active (switches to EN)
    lang_label:         'த',

    tagline:            'தமிழ்நாடு திறன் இயக்கம்',

    // Screen 1
    phone_welcome:      'வணக்கம்! 👋',
    phone_subtitle:     'தொடர உங்கள் மொபைல் எண்ணை உள்ளிடவும் அல்லது கூறவும்.',
    mic_helper:         '📣 மைக்கை தட்டி உங்கள் தொலைபேசி எண்ணை கூறுங்கள்',
    mic_tap:            'பேச தட்டவும்',
    mic_listening:      'கேட்கிறது…',
    mic_captured:       '✓ எண் கிடைத்தது',
    or_type:            'அல்லது கைமுறையாக தட்டச்சு செய்யுங்கள்',
    phone_label:        'மொபைல் எண்',
    phone_placeholder:  '98765 43210',
    send_otp:           'OTP பெறுக',
    trust_badge:        'தமிழ்நாடு அரசு — பாதுகாப்பான உள்நுழைவு',

    // Screen 2
    otp_title:          'OTP சரிபார்க்க',
    otp_subtitle:       'ஒரு 6 இலக்க குறியீடு அனுப்பப்பட்டது',
    change_number:      'எண்ணை மாற்று',
    resend_otp:         'OTP மீண்டும் அனுப்பு',
    verify_login:       'சரிபார்க்க & உள்நுழைக',
    demo_hint:          '🔒 டெமோ — OTP 123456 வேலை செய்யும்',
    resend_in:          'மீண்டும் அனுப்ப',

    // Screen 3
    details_title:      'உங்கள் விவரங்கள்',
    details_subtitle:   'உங்கள் பயணத்தை தனிப்பயனாக்க உதவுங்கள்.',
    first_name_label:   'முதல் பெயர்',
    first_name_ph:      'எ.கா. அர்ஜுன்',
    last_name_label:    'கடைசி பெயர்',
    last_name_ph:       'எ.கா. குமார்',
    age_label:          'வயது',
    age_ph:             'எ.கா. 35',
    gender_label:       'பாலினம்',
    gender_male:        'ஆண்',
    gender_female:      'பெண்',
    gender_other:       'மற்றவை',
    gender_pnts:        'சொல்ல விரும்பவில்லை',
    details_next:       'தொடரவும்',
    err_first_name:     'உங்கள் முதல் பெயரை உள்ளிடவும்.',
    err_last_name:      'உங்கள் கடைசி பெயரை உள்ளிடவும்.',
    err_age:            'சரியான வயதை உள்ளிடவும் (1–120).',
    err_gender:         'உங்கள் பாலினத்தை தேர்ந்தெடுக்கவும்.',

    // Screen 4
    blood_title:        'இரத்த வகை',
    blood_subtitle:     'அவசரகால சமயங்களில் உங்கள் இரத்த வகை உதவும்.',
    blood_hint:         'உங்கள் இரத்த வகையை தேர்ந்தெடுக்கவும்',
    blood_skip:         'இப்போதைக்கு தவிர்க்கவும்',
    blood_next:         'தொடரவும்',

    // Screen 5
    profile_title:      'சுயவிவர சுருக்கம்',
    profile_subtitle:   'விவரங்களை சரிபார்த்து உறுதிப்படுத்தவும்.',
    profile_name:       'பெயர்',
    profile_age:        'வயது',
    profile_gender:     'பாலினம்',
    profile_blood:      'இரத்த வகை',
    profile_edit:       'திருத்து',
    profile_finish:     'அமைப்பை முடிக்கவும்',
    profile_years:      'ஆண்டுகள்',
    profile_noBlood:    'குறிப்பிடவில்லை',

    // Success
    success_title:      'உள்நுழைவு வெற்றி!',
    success_sub:        'NammaVandi-க்கு வரவேற்கிறோம். 🚌',
    setup_success_title:'சுயவிவரம் சேமிக்கப்பட்டது!',
    setup_success_sub:  'உங்கள் NammaVandi சுயவிவரம் தயார். பாதுகாப்பான பயணம்!',
  },
};

/* ============================================================
   I18n MODULE
   ============================================================ */
const I18n = (() => {
  let _lang = localStorage.getItem('nv_lang') || 'en';

  /** Get current language code */
  function lang() { return _lang; }

  /** Translate a key */
  function t(key) {
    return TRANSLATIONS[_lang]?.[key] ?? TRANSLATIONS['en']?.[key] ?? key;
  }

  /** Persist + re-render */
  function setLang(newLang) {
    _lang = (newLang === 'ta') ? 'ta' : 'en';
    localStorage.setItem('nv_lang', _lang);
    document.documentElement.lang = _lang;
    apply();
    _notifyListeners();
  }

  /** Toggle between en ↔ ta */
  function toggle() {
    setLang(_lang === 'en' ? 'ta' : 'en');
  }

  /**
   * Apply translations to all [data-i18n] elements.
   * Also handles [data-i18n-placeholder] and [data-i18n-aria].
   */
  function apply() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.placeholder = t(key);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      const key = el.getAttribute('data-i18n-aria');
      if (key) el.setAttribute('aria-label', t(key));
    });
    // Update lang toggle button text
    const toggleBtn = document.getElementById('lang-toggle-btn');
    if (toggleBtn) {
      toggleBtn.textContent = t('lang_toggle');
      toggleBtn.setAttribute('aria-label', `Switch language to ${t('lang_toggle')}`);
    }
  }

  /* Listener list for re-renders from controllers */
  const _listeners = [];
  function onLangChange(fn) { _listeners.push(fn); }
  function _notifyListeners() { _listeners.forEach(fn => fn(_lang)); }

  return { lang, t, setLang, toggle, apply, onLangChange };
})();
