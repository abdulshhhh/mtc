/**
 * app.js — NammaVandi
 * ---------------------------------------------------------------
 * Main application controller.
 * Orchestrates: Screen routing, VoiceHandler, PhoneAuth, OTP flow,
 * User Details, Blood Group, Profile Confirmation, i18n.
 * ---------------------------------------------------------------
 */

/* Dependencies: speechParser.js, voiceHandler.js, api.js, i18n.js (loaded before this) */

/* ============================================================
   SCREEN ROUTER
   ============================================================ */
const ScreenRouter = {
  screens: {},

  init() {
    document.querySelectorAll('.screen').forEach(el => {
      this.screens[el.id] = el;
    });
  },

  /** @param {'screen-phone'|'screen-otp'|'screen-home'|'screen-routes'|'screen-live'} id */
  show(id) {
    Object.values(this.screens).forEach(s => s.classList.remove('active'));
    const target = this.screens[id];
    if (target) target.classList.add('active');

    /* Toggle body.map-mode for fullscreen map screens */
    const isMapScreen = target && target.classList.contains('screen-fullmap');
    document.body.classList.toggle('map-mode', !!isMapScreen);

    /* Trigger Leaflet init / resize.
       250 ms gives the browser time to paint display:block and compute layout. */
    if (id === 'screen-home') {
      setTimeout(() => {
        if (!MapCtrl.homeMap) {
          MapCtrl.initHomeMap();
        } else {
          MapCtrl.homeMap.invalidateSize();
          setTimeout(() => MapCtrl.homeMap && MapCtrl.homeMap.invalidateSize(), 300);
        }
      }, 250);
    }
    if (id === 'screen-live' && LiveTrackCtrl._map) {
      setTimeout(() => LiveTrackCtrl._map.invalidateSize(), 250);
    }
  },
};

/* ============================================================
   PHONE AUTH CONTROLLER  (Screen 1)
   ============================================================ */
const PhoneAuthCtrl = {
  // State
  phone:        '',
  isLoading:    false,

  // DOM refs (assigned in init)
  $phoneInput:  null,
  $clearBtn:    null,
  $micBtn:      null,
  $micStatus:   null,
  $waveform:    null,
  $sendOtpBtn:  null,
  $errorMsg:    null,

  /** VoiceHandler instance */
  voice: null,

  init() {
    this.$phoneInput = document.getElementById('phone-input');
    this.$clearBtn   = document.getElementById('clear-btn');
    this.$micBtn     = document.getElementById('mic-btn');
    this.$micStatus  = document.getElementById('mic-status');
    this.$waveform   = document.getElementById('waveform');
    this.$sendOtpBtn = document.getElementById('send-otp-btn');
    this.$errorMsg   = document.getElementById('phone-error');

    // Phone input syncs to state
    this.$phoneInput.addEventListener('input', () => this._onPhoneInput());
    this.$clearBtn.addEventListener('click', () => this._clearPhone());

    // Send OTP button
    this.$sendOtpBtn.addEventListener('click', () => this._sendOtp());

    // Enter key support
    this.$phoneInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._sendOtp();
    });

    // Init voice handler
    this.voice = new VoiceHandler({
      lang: 'ta-IN',
      continuous: false,
      interimResults: true,
      onStart:  () => this._onVoiceStart(),
      onResult: (transcript, isFinal) => this._onVoiceResult(transcript, isFinal),
      onEnd:    () => this._onVoiceEnd(),
      onError:  (type, msg) => this._onVoiceError(type, msg),
    });

    // Mic button
    this.$micBtn.addEventListener('click', () => this._toggleVoice());
    this.$micBtn.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') this._toggleVoice();
    });

    // Hide browser unsupported mic btn
    if (!this.voice.supported) {
      this.$micBtn.setAttribute('title', 'Voice input not supported in this browser');
      this.$micBtn.style.opacity = '0.5';
    }
  },

  /* ── Phone input helper ── */
  _onPhoneInput() {
    // Strip non-digits, limit to 10
    const raw = this.$phoneInput.value.replace(/\D/g, '').slice(0, 10);
    this.phone = raw;
    this.$phoneInput.value = raw;
    this._syncClearBtn();
    this._syncSendBtn();
    this._hideError();
  },

  _clearPhone() {
    this.phone = '';
    this.$phoneInput.value = '';
    this._syncClearBtn();
    this._syncSendBtn();
    this.$phoneInput.focus();
  },

  _syncClearBtn() {
    this.$clearBtn.classList.toggle('visible', this.phone.length > 0);
  },

  _syncSendBtn() {
    const valid = isValidIndianMobile(this.phone);
    this.$sendOtpBtn.disabled = !valid || this.isLoading;
  },

  _hideError()  { this.$errorMsg.classList.remove('show'); },
  _showError(m) {
    this.$errorMsg.textContent = m;
    this.$errorMsg.classList.add('show');
  },

  /* ── Voice interaction ── */
  _toggleVoice() {
    if (this.voice.isListening) {
      this.voice.stop();
    } else {
      this._hideError();
      this.voice.start();
    }
  },

  _onVoiceStart() {
    this.$micBtn.classList.add('listening');
    this.$micBtn.setAttribute('aria-pressed', 'true');
    this.$micStatus.textContent  = I18n.t('mic_listening');
    this.$micStatus.className    = 'mic-status-label listening';
    this.$waveform.classList.add('active');
    this._announce(I18n.t('mic_listening') + ' ' + I18n.t('mic_helper'));
  },

  _onVoiceResult(transcript, isFinal) {
    const digits = sanitizePhoneNumber(parseSpokenNumbers(transcript));
    // Only update when we got MORE digits — prevents interim-result overwrites
    if (digits && digits.length >= this.phone.length) {
      this.phone = digits;
      this.$phoneInput.value = digits;
      this._syncClearBtn();
      this._syncSendBtn();
    }

    if (isFinal && this.phone.length >= 6) {
      this.$micStatus.textContent = I18n.t('mic_captured');
      this.$micStatus.className   = 'mic-status-label success-text';
      if (navigator.vibrate) navigator.vibrate([30, 10, 30]);
    }
  },

  _onVoiceEnd() {
    this.$micBtn.classList.remove('listening');
    this.$micBtn.setAttribute('aria-pressed', 'false');
    this.$waveform.classList.remove('active');
    if (!this.$micStatus.classList.contains('success-text')) {
      this.$micStatus.textContent = I18n.t('mic_tap');
      this.$micStatus.className   = 'mic-status-label';
    }
  },

  _onVoiceError(type, msg) {
    this.$micBtn.classList.remove('listening');
    this.$micBtn.setAttribute('aria-pressed', 'false');
    this.$waveform.classList.remove('active');
    this.$micStatus.textContent = I18n.t('mic_tap');
    this.$micStatus.className   = 'mic-status-label';
    if (type !== 'aborted') this._showError(msg);
  },

  /* ── Send OTP ── */
  async _sendOtp() {
    if (!isValidIndianMobile(this.phone) || this.isLoading) return;
    this._hideError();
    this._setLoading(true);

    const result = await sendOtp(this.phone);
    this._setLoading(false);

    if (result.ok) {
      OtpCtrl.open(this.phone);
    } else {
      this._showError(result.error ?? 'Failed to send OTP. Please try again.');
    }
  },

  _setLoading(state) {
    this.isLoading = state;
    this.$sendOtpBtn.classList.toggle('loading', state);
    this.$sendOtpBtn.disabled = state;
    this.$phoneInput.disabled  = state;
  },

  /* ARIA live region helper */
  _announce(msg) {
    const el = document.getElementById('aria-live');
    if (el) { el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 50); }
  },
};

/* ============================================================
   OTP CONTROLLER  (Screen 2)
   ============================================================ */
const OtpCtrl = {
  // State
  phone:        '',
  isLoading:    false,
  timerSeconds: 30,
  _timerRef:    null,

  // DOM refs
  $boxes:       [],
  $verifyBtn:   null,
  $resendLink:  null,
  $timerText:   null,
  $errorMsg:    null,
  $targetPhone: null,

  init() {
    this.$boxes      = Array.from(document.querySelectorAll('.otp-box'));
    this.$verifyBtn  = document.getElementById('verify-otp-btn');
    this.$resendLink = document.getElementById('resend-link');
    this.$timerText  = document.getElementById('resend-timer');
    this.$errorMsg   = document.getElementById('otp-error');
    this.$targetPhone= document.getElementById('otp-target-phone');

    document.getElementById('back-btn').addEventListener('click', () => this._goBack());

    this._initBoxes();

    this.$verifyBtn.addEventListener('click', () => this._verify());

    this.$resendLink.addEventListener('click', () => this._resend());
  },

  /** Called from PhoneAuthCtrl when OTP is sent successfully. */
  open(phone) {
    this.phone = phone;
    // Display formatted number (e.g. +91 98765 43210)
    const display = phone.slice(0, 5) + ' ' + phone.slice(5);
    this.$targetPhone.innerHTML =
      `+91 <span>${display}</span>`;
    this._resetBoxes();
    this._startTimer();
    ScreenRouter.show('screen-otp');
    // Focus first box after animation
    setTimeout(() => this.$boxes[0]?.focus(), 400);
  },

  /* ── OTP box interactions ── */
  _initBoxes() {
    this.$boxes.forEach((box, idx) => {
      box.addEventListener('input', (e) => {
        // Allow only digits
        const val = e.target.value.replace(/\D/g, '').slice(-1);
        e.target.value = val;
        box.classList.toggle('filled', !!val);
        this._hideError();
        if (val && idx < this.$boxes.length - 1) {
          this.$boxes[idx + 1].focus();
        }
        // Auto-verify when all filled
        if (this._getOtp().length === 6) {
          setTimeout(() => this._verify(), 120);
        }
      });

      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && idx > 0) {
          this.$boxes[idx - 1].focus();
          this.$boxes[idx - 1].value = '';
          this.$boxes[idx - 1].classList.remove('filled');
        }
        // Allow arrow navigation
        if (e.key === 'ArrowLeft'  && idx > 0) this.$boxes[idx - 1].focus();
        if (e.key === 'ArrowRight' && idx < 5) this.$boxes[idx + 1].focus();
      });

      // Handle paste of full OTP
      box.addEventListener('paste', (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData || window.clipboardData)
          .getData('text').replace(/\D/g, '').slice(0, 6);
        if (!pasted) return;
        pasted.split('').forEach((ch, i) => {
          if (this.$boxes[i]) {
            this.$boxes[i].value = ch;
            this.$boxes[i].classList.add('filled');
          }
        });
        const nextEmpty = this.$boxes.findIndex(b => !b.value);
        (nextEmpty >= 0 ? this.$boxes[nextEmpty] : this.$boxes[5]).focus();
        if (this._getOtp().length === 6) setTimeout(() => this._verify(), 120);
      });
    });
  },

  _getOtp() {
    return this.$boxes.map(b => b.value).join('');
  },

  _resetBoxes() {
    this.$boxes.forEach(b => {
      b.value = '';
      b.classList.remove('filled', 'error-shake');
    });
    this._hideError();
    this._syncVerifyBtn();
  },

  _shakeBoxes() {
    this.$boxes.forEach(b => {
      b.classList.remove('error-shake');
      void b.offsetWidth; // force reflow
      b.classList.add('error-shake');
    });
    if (navigator.vibrate) navigator.vibrate([50, 30, 50]);
  },

  _syncVerifyBtn() {
    this.$verifyBtn.disabled = this._getOtp().length < 6 || this.isLoading;
  },

  _hideError()  { this.$errorMsg.classList.remove('show'); },
  _showError(m) {
    this.$errorMsg.textContent = m;
    this.$errorMsg.classList.add('show');
    this._shakeBoxes();
  },

  /* ── Timer ── */
  _startTimer() {
    clearInterval(this._timerRef);
    this.timerSeconds = 30;
    this.$resendLink.disabled = true;
    this._updateTimerUI();
    this._timerRef = setInterval(() => {
      this.timerSeconds--;
      this._updateTimerUI();
      if (this.timerSeconds <= 0) {
        clearInterval(this._timerRef);
        this.$resendLink.disabled = false;
      }
    }, 1000);
  },

  _updateTimerUI() {
    if (this.timerSeconds > 0) {
      this.$timerText.innerHTML =
        `Resend in <strong>${this.timerSeconds}s</strong>`;
    } else {
      this.$timerText.textContent = '';
    }
  },

  /* ── Verify ── */
  async _verify() {
    const otp = this._getOtp();
    if (otp.length < 6 || this.isLoading) return;
    this._hideError();
    this._setLoading(true);

    const result = await verifyOtp(this.phone, otp);
    this._setLoading(false);

    if (result.ok) {
      clearInterval(this._timerRef);
      SuccessCtrl.showOtpSuccess(this.phone);
    } else {
      this._showError(result.error ?? 'Incorrect OTP. Please try again.');
      this._resetBoxes();
      this.$boxes[0]?.focus();
    }
  },

  /* ── Resend ── */
  async _resend() {
    if (this.$resendLink.disabled) return;
    this.$resendLink.disabled = true;
    this._hideError();
    this._resetBoxes();

    const result = await resendOtp(this.phone);
    if (result.ok) {
      this._startTimer();
      this.$boxes[0]?.focus();
    } else {
      this.$resendLink.disabled = false;
      this._showError(result.error ?? 'Could not resend OTP. Please try again.');
    }
  },

  _setLoading(state) {
    this.isLoading = state;
    this.$verifyBtn.classList.toggle('loading', state);
    this.$verifyBtn.disabled = state;
    this.$boxes.forEach(b => b.disabled = state);
  },

  /* ── Back navigation ── */
  _goBack() {
    clearInterval(this._timerRef);
    this._resetBoxes();
    ScreenRouter.show('screen-phone');
    setTimeout(() => document.getElementById('phone-input')?.focus(), 300);
  },
};

/* ============================================================
   GLOBAL USER PROFILE STATE
   Populated progressively across setup screens.
   ============================================================ */
const userProfile = {
  phone:       '',
  firstName:   '',
  lastName:    '',
  age:         '',
  gender:      '',   // 'male' | 'female' | 'other' | 'pnts'
  bloodGroup:  '',   // 'A+' | 'A-' | etc. | ''
};

/* ============================================================
   SUCCESS CTRL — OTP verified → show flash → go to setup
   ============================================================ */
const SuccessCtrl = {
  _isSetupFlow: false,   // false = OTP success, true = profile saved

  showOtpSuccess(phone) {
    this._isSetupFlow = false;
    userProfile.phone = phone;
    const overlay = document.getElementById('success-overlay');
    document.getElementById('success-title').setAttribute('data-i18n', 'success_title');
    document.getElementById('success-sub').setAttribute('data-i18n', 'success_sub');
    I18n.apply();
    overlay.classList.add('show');
    // After 1.6s dismiss overlay and go to User Details screen
    setTimeout(() => {
      overlay.classList.remove('show');
      UserDetailsCtrl.open();
    }, 1600);
  },

  showProfileSaved() {
    this._isSetupFlow = true;
    const overlay = document.getElementById('success-overlay');
    document.getElementById('success-title').setAttribute('data-i18n', 'setup_success_title');
    document.getElementById('success-sub').setAttribute('data-i18n', 'setup_success_sub');
    I18n.apply();
    overlay.classList.add('show');
    setTimeout(() => {
      overlay.classList.remove('show');
      setTimeout(() => {
        ScreenRouter.show('screen-home');
        // ScreenRouter.show already schedules MapCtrl.initHomeMap() via setTimeout
      }, 300);
    }, 2200);
  },
};

/* ============================================================
   USER DETAILS CONTROLLER  (Screen 3)
   ============================================================ */
const UserDetailsCtrl = {
  // Per-field voice instances
  _voiceMap: {},

  open() {
    ScreenRouter.show('screen-details');
    setTimeout(() => document.getElementById('first-name-input')?.focus(), 350);
  },

  init() {
    // Back button
    document.getElementById('details-back-btn').addEventListener('click', () => {
      ScreenRouter.show('screen-otp');
    });

    // Text inputs — sync to state
    document.getElementById('first-name-input').addEventListener('input', (e) => {
      userProfile.firstName = e.target.value.trim();
      e.target.classList.toggle('has-value', !!e.target.value);
    });
    document.getElementById('last-name-input').addEventListener('input', (e) => {
      userProfile.lastName = e.target.value.trim();
      e.target.classList.toggle('has-value', !!e.target.value);
    });
    document.getElementById('age-input').addEventListener('input', (e) => {
      userProfile.age = e.target.value;
    });

    // Gender cards
    document.getElementById('gender-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.gender-card');
      if (!card) return;
      document.querySelectorAll('.gender-card').forEach(c => {
        c.classList.remove('selected');
        c.setAttribute('aria-pressed', 'false');
      });
      card.classList.add('selected');
      card.setAttribute('aria-pressed', 'true');
      userProfile.gender = card.dataset.value;
      this._hideError();
    });

    // Field mic buttons (one voice handler each — text mode)
    document.querySelectorAll('.field-mic-btn').forEach(btn => {
      const field = btn.dataset.field;
      const inputId = (field === 'first-name') ? 'first-name-input' : 'last-name-input';
      const statusId = `${field}-voice-status`;

      const voice = new VoiceHandler({
        lang: I18n.lang() === 'ta' ? 'ta-IN' : 'en-IN',
        continuous: false,
        interimResults: true,
        onStart: () => this._onFieldVoiceStart(btn, statusId),
        onResult: (transcript, isFinal) =>
          this._onFieldVoiceResult(transcript, isFinal, inputId, statusId, field),
        onEnd: () => this._onFieldVoiceEnd(btn, statusId),
        onError: (type, msg) => this._onFieldVoiceError(btn, statusId, msg),
      });
      this._voiceMap[field] = voice;

      btn.addEventListener('click', () => {
        if (voice.isListening) {
          voice.stop();
        } else {
          // Stop all other active field voices first
          Object.entries(this._voiceMap).forEach(([k, v]) => {
            if (k !== field && v.isListening) v.stop();
          });
          voice.start();
        }
      });
    });

    // Next button
    document.getElementById('details-next-btn').addEventListener('click', () => {
      if (this._validate()) BloodGroupCtrl.open();
    });
  },

  _onFieldVoiceStart(btn, statusId) {
    btn.classList.add('active');
    const el = document.getElementById(statusId);
    if (el) {
      el.innerHTML = '<div class="voice-dot"></div> ' + I18n.t('mic_listening');
      el.className = 'voice-field-status listening';
    }
  },

  _onFieldVoiceResult(transcript, isFinal, inputId, statusId, field) {
    // For text fields, use transcript directly (not digit parsing)
    const clean = transcript.replace(/[^a-zA-Z\u0B80-\u0BFF\s]/g, '').trim();
    if (!clean) return;

    const input = document.getElementById(inputId);
    if (input) {
      input.value = clean;
      input.classList.add('has-value');
    }
    // Sync to state
    if (field === 'first-name') userProfile.firstName = clean;
    if (field === 'last-name')  userProfile.lastName  = clean;

    if (isFinal) {
      const el = document.getElementById(statusId);
      if (el) {
        el.textContent = I18n.t('mic_captured');
        el.className = 'voice-field-status captured';
      }
      if (navigator.vibrate) navigator.vibrate([20, 10, 20]);
    }
  },

  _onFieldVoiceEnd(btn, statusId) {
    btn.classList.remove('active');
    setTimeout(() => {
      const el = document.getElementById(statusId);
      if (el && el.classList.contains('captured')) return;
      if (el) { el.textContent = ''; el.className = 'voice-field-status'; }
    }, 2000);
  },

  _onFieldVoiceError(btn, statusId, msg) {
    btn.classList.remove('active');
    const el = document.getElementById(statusId);
    if (el) { el.textContent = msg; el.className = 'voice-field-status'; }
  },

  _validate() {
    this._hideError();
    if (!userProfile.firstName) { this._showError(I18n.t('err_first_name')); return false; }
    if (!userProfile.lastName)  { this._showError(I18n.t('err_last_name'));  return false; }
    const age = parseInt(userProfile.age, 10);
    if (!userProfile.age || isNaN(age) || age < 1 || age > 120) {
      this._showError(I18n.t('err_age')); return false;
    }
    if (!userProfile.gender) { this._showError(I18n.t('err_gender')); return false; }
    return true;
  },

  _hideError()  { document.getElementById('details-error').classList.remove('show'); },
  _showError(m) {
    const el = document.getElementById('details-error');
    el.textContent = m;
    el.classList.add('show');
  },

  // Re-populate form if user comes back via Edit
  populate() {
    const fn = document.getElementById('first-name-input');
    const ln = document.getElementById('last-name-input');
    const ag = document.getElementById('age-input');
    if (fn) { fn.value = userProfile.firstName; fn.classList.toggle('has-value', !!userProfile.firstName); }
    if (ln) { ln.value = userProfile.lastName;  ln.classList.toggle('has-value', !!userProfile.lastName); }
    if (ag) ag.value = userProfile.age;

    document.querySelectorAll('.gender-card').forEach(c => {
      const sel = c.dataset.value === userProfile.gender;
      c.classList.toggle('selected', sel);
      c.setAttribute('aria-pressed', sel ? 'true' : 'false');
    });
  },
};

/* ============================================================
   BLOOD GROUP CONTROLLER  (Screen 4)
   ============================================================ */
const BloodGroupCtrl = {
  open() {
    this._syncChips();
    ScreenRouter.show('screen-blood');
  },

  init() {
    document.getElementById('blood-back-btn').addEventListener('click', () => {
      ScreenRouter.show('screen-details');
    });

    document.getElementById('blood-grid').addEventListener('click', (e) => {
      const chip = e.target.closest('.blood-chip');
      if (!chip) return;
      document.querySelectorAll('.blood-chip').forEach(c => {
        c.classList.remove('selected');
        c.setAttribute('aria-pressed', 'false');
      });
      chip.classList.add('selected');
      chip.setAttribute('aria-pressed', 'true');
      userProfile.bloodGroup = chip.dataset.value;
      document.getElementById('blood-error').classList.remove('show');
    });

    document.getElementById('blood-next-btn').addEventListener('click', () => {
      if (!userProfile.bloodGroup) {
        const el = document.getElementById('blood-error');
        // Blood group is recommended but not enforced — just proceed
        userProfile.bloodGroup = '';
      }
      ProfileCtrl.open();
    });

    document.getElementById('blood-skip-btn').addEventListener('click', () => {
      userProfile.bloodGroup = '';
      ProfileCtrl.open();
    });
  },

  _syncChips() {
    document.querySelectorAll('.blood-chip').forEach(c => {
      const sel = c.dataset.value === userProfile.bloodGroup;
      c.classList.toggle('selected', sel);
      c.setAttribute('aria-pressed', sel ? 'true' : 'false');
    });
  },
};

/* ============================================================
   PROFILE CONTROLLER  (Screen 5)
   ============================================================ */
const ProfileCtrl = {
  open() {
    this._populate();
    ScreenRouter.show('screen-profile');
  },

  init() {
    document.getElementById('profile-back-btn').addEventListener('click', () => {
      ScreenRouter.show('screen-blood');
    });

    // Edit buttons — go back to the relevant screen
    document.querySelectorAll('.profile-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.goto;
        if (target === 'screen-details') {
          UserDetailsCtrl.populate();
          ScreenRouter.show('screen-details');
        } else if (target === 'screen-blood') {
          BloodGroupCtrl.open();
        }
      });
    });

    // Finish Setup
    document.getElementById('profile-finish-btn').addEventListener('click', async () => {
      const btn = document.getElementById('profile-finish-btn');
      btn.classList.add('loading');
      btn.disabled = true;

      // Simulate a profile save API call (replace with real endpoint)
      await new Promise(r => setTimeout(r, 1200));

      btn.classList.remove('loading');
      btn.disabled = false;
      SuccessCtrl.showProfileSaved();
    });
  },

  _populate() {
    // Phone
    const ph = document.getElementById('profile-phone-display');
    if (ph) ph.textContent = '+91 ' + formatPhoneDisplay(userProfile.phone);

    // Name
    const nm = document.getElementById('profile-name-display');
    if (nm) nm.textContent = [userProfile.firstName, userProfile.lastName].filter(Boolean).join(' ') || '—';

    // Age
    const ag = document.getElementById('profile-age-display');
    if (ag) {
      ag.textContent = userProfile.age
        ? `${userProfile.age} ${I18n.t('profile_years')}`
        : '—';
    }

    // Gender
    const gn = document.getElementById('profile-gender-display');
    if (gn) {
      const gmap = { male: 'gender_male', female: 'gender_female', other: 'gender_other', pnts: 'gender_pnts' };
      gn.textContent = userProfile.gender ? I18n.t(gmap[userProfile.gender] || userProfile.gender) : '—';
    }

    // Blood Group
    const bl = document.getElementById('profile-blood-display');
    if (bl) bl.textContent = userProfile.bloodGroup || I18n.t('profile_noBlood');
  },
};

/* ============================================================
   HOME CONTROLLER  (Screen 6)
   ============================================================ */
const HomeCtrl = {
  init() {
    /* My-location FAB */
    const $myLoc = document.getElementById('my-loc-btn');
    if ($myLoc) $myLoc.addEventListener('click', () => MapCtrl.panToUser());

    const $sheet = document.getElementById('nearby-sheet');
    const $fab   = document.getElementById('my-loc-btn');

    if ($sheet) {
      /* Tap anywhere in the collapsed area (handle or header row) to expand */
      const $handle = $sheet.querySelector('.sheet-handle');
      const $topRow = $sheet.querySelector('.sheet-top-row');

      const _toggle = () => {
        const expanding = !$sheet.classList.contains('expanded');
        $sheet.classList.toggle('expanded', expanding);
        /* Slide FAB above expanded sheet */
        if ($fab) $fab.style.bottom = expanding ? '340px' : '';
      };

      [$handle, $topRow].forEach(el => {
        if (el) el.addEventListener('click', _toggle);
      });

      /* Tap map → collapse sheet */
      const $map = document.getElementById('home-map');
      if ($map) $map.addEventListener('click', () => {
        $sheet.classList.remove('expanded');
        if ($fab) $fab.style.bottom = '';
      });
    }
  },
};

/* ============================================================
   LANGUAGE TOGGLE CONTROLLER
   ============================================================ */
const LangCtrl = {
  init() {
    const btn = document.getElementById('lang-toggle-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      I18n.toggle();
      // Re-apply voice handler lang
      if (PhoneAuthCtrl.voice) {
        PhoneAuthCtrl.voice.lang = I18n.lang() === 'ta' ? 'ta-IN' : 'en-IN';
      }
      // Update mic status text if not in active state
      const micStatus = document.getElementById('mic-status');
      if (micStatus && !PhoneAuthCtrl.voice?.isListening) {
        micStatus.textContent = I18n.t('mic_tap');
      }
    });
    // Apply stored language on load
    I18n.apply();
  },
};

/* ============================================================
   BOOTSTRAP
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  ScreenRouter.init();
  LangCtrl.init();

  PhoneAuthCtrl.init();
  OtpCtrl.init();
  UserDetailsCtrl.init();
  BloodGroupCtrl.init();
  ProfileCtrl.init();

  /* Transit / map screens */
  HomeCtrl.init();
  RouteSearchCtrl.init();
  LiveTrackCtrl.init();

  /* Demo shortcut — skip auth and go straight to the home map */
  const $demoBtn = document.getElementById('demo-map-btn');
  if ($demoBtn) {
    $demoBtn.addEventListener('click', () => {
      ScreenRouter.show('screen-home');
    });
  }

  ScreenRouter.show('screen-phone');
});
