/**
 * voiceHandler.js — NammaVandi
 * ---------------------------------------------------------------
 * Wraps the Web Speech Recognition API (SpeechRecognition).
 * Emits clean events:  onResult, onStart, onEnd, onError.
 *
 * UX reason: Abstracted so the UI layer has zero knowledge of
 * browser API quirks — and future swap to a cloud STT is trivial.
 * ---------------------------------------------------------------
 */

/**
 * VoiceHandler class
 * ---------------------------------------------------------------
 * Usage:
 *   const voice = new VoiceHandler({ lang: 'ta-IN', onResult, onStart, onEnd, onError });
 *   voice.start();
 *   voice.stop();
 */
class VoiceHandler {
  /**
   * @param {object} opts
   * @param {string}   [opts.lang='ta-IN']      BCP-47 language tag
   * @param {boolean}  [opts.continuous=false]  Keep listening after first result
   * @param {boolean}  [opts.interimResults=true]
   * @param {Function} [opts.onResult]  Called with (rawTranscript: string, isFinal: boolean)
   * @param {Function} [opts.onStart]   Called when recognition starts
   * @param {Function} [opts.onEnd]     Called when recognition ends
   * @param {Function} [opts.onError]   Called with (errorType: string, message: string)
   */
  constructor(opts = {}) {
    this.lang            = opts.lang            ?? 'ta-IN';
    this.continuous      = opts.continuous      ?? false;
    this.interimResults  = opts.interimResults  ?? true;
    this.onResult        = opts.onResult        ?? (() => {});
    this.onStart         = opts.onStart         ?? (() => {});
    this.onEnd           = opts.onEnd           ?? (() => {});
    this.onError         = opts.onError         ?? (() => {});

    this._recognition    = null;
    this.isListening     = false;
    this._supported      = this._checkSupport();
  }

  /** True if Web Speech API is available in this browser */
  get supported() { return this._supported; }

  /** @private */
  _checkSupport() {
    return !!(
      window.SpeechRecognition ||
      window.webkitSpeechRecognition ||
      window.mozSpeechRecognition ||
      window.msSpeechRecognition
    );
  }

  /** @private — build the recognition instance */
  _build() {
    const SpeechRecognition =
      window.SpeechRecognition       ||
      window.webkitSpeechRecognition ||
      window.mozSpeechRecognition    ||
      window.msSpeechRecognition;

    const rec = new SpeechRecognition();
    rec.lang             = this.lang;
    rec.continuous       = this.continuous;
    rec.interimResults   = this.interimResults;
    rec.maxAlternatives  = 1;

    rec.onstart = () => {
      this.isListening = true;
      this.onStart();
    };

    rec.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript   = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text   = result[0].transcript;
        if (result.isFinal) {
          finalTranscript += text;
        } else {
          interimTranscript += text;
        }
      }

      if (finalTranscript) {
        this.onResult(finalTranscript.trim(), true);
      } else if (interimTranscript) {
        this.onResult(interimTranscript.trim(), false);
      }
    };

    rec.onerror = (event) => {
      this.isListening = false;
      // Map error codes to friendly strings
      const friendlyMsg = {
        'not-allowed':  'Microphone access was denied. Please allow mic permission in browser settings.',
        'no-speech':    'No speech detected. Please speak clearly into your microphone.',
        'audio-capture':'Microphone not found. Please check your device.',
        'network':      'Network error during speech recognition. Please check your connection.',
        'aborted':      'Listening stopped.',
      }[event.error] ?? `Speech recognition error: ${event.error}`;
      this.onError(event.error, friendlyMsg);
    };

    rec.onend = () => {
      this.isListening = false;
      this.onEnd();
    };

    this._recognition = rec;
  }

  /**
   * Start listening.
   * Bilingual: tries ta-IN first, silently falls back to en-IN
   * if browser refuses Tamil (happens on some Android WebViews).
   */
  start() {
    if (!this._supported) {
      this.onError('not-supported', 'Voice input is not supported in this browser. Please type your number.');
      return;
    }
    if (this.isListening) this.stop();

    this._build();
    try {
      this._recognition.start();
    } catch (e) {
      // Recovery: if ta-IN fails, retry with en-IN
      if (this.lang !== 'en-IN') {
        this.lang = 'en-IN';
        this._build();
        try {
          this._recognition.start();
        } catch (e2) {
          this.onError('start-failed', 'Could not start microphone. Please type your number.');
        }
      } else {
        this.onError('start-failed', 'Could not start microphone. Please type your number.');
      }
    }
  }

  /** Stop listening (no-op if not active). */
  stop() {
    if (this._recognition && this.isListening) {
      try { this._recognition.stop(); } catch (_) { /* ignore */ }
    }
    this.isListening = false;
  }

  /** Toggle start/stop. */
  toggle() {
    this.isListening ? this.stop() : this.start();
  }
}
