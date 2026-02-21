/* ============================================================
   routeSearch.js — Route Search & Results Controller
   Depends on: transitData.js, voiceHandler.js (loaded before)
   ============================================================ */

const RouteSearchCtrl = {
  query:         '',
  results:       [],   /* Array of { type:'direct'|'transfer', route?, combo? } */
  _voiceSearch:  null,

  init() {
    this._$input  = document.getElementById('search-input');
    this._$voice  = document.getElementById('search-voice-btn');
    this._$submit = document.getElementById('search-submit-btn');
    this._$backH  = document.getElementById('back-to-home-btn');    // back from routes → home
    this._$dest   = document.getElementById('routes-dest-label');
    this._$list   = document.getElementById('route-cards-list');
    this._$empty  = document.getElementById('routes-empty');

    /* Search input behaviour */
    if (this._$input) {
      this._$input.addEventListener('input', () => {
        if (this._$submit) this._$submit.disabled = !this._$input.value.trim();
      });
      this._$input.addEventListener('keydown', e => {
        if (e.key === 'Enter') this._doSearch();
      });
    }
    if (this._$submit) this._$submit.addEventListener('click', () => this._doSearch());
    if (this._$backH)  this._$backH.addEventListener('click',  () => ScreenRouter.show('screen-home'));

    /* Voice search handler (en-IN + ta-IN) */
    this._voiceSearch = new VoiceHandler({
      lang: 'en-IN',
      continuous: false,
      interimResults: false,
      onResult: (transcript) => {
        if (this._$input) this._$input.value = transcript;
        this._doSearch();
      },
      onEnd:  () => { if (this._$voice) this._$voice.classList.remove('listening'); },
      onError:() => { if (this._$voice) this._$voice.classList.remove('listening'); },
    });

    if (this._$voice) {
      this._$voice.addEventListener('click', () => {
        this._$voice.classList.add('listening');
        this._voiceSearch.start();
      });
    }
  },

  /* ── Public: programmatically open a search  ── */
  search(query) {
    if (this._$input) this._$input.value = query;
    this._doSearch();
  },

  /* ── Run search, build results, navigate ── */
  _doSearch() {
    const raw = (this._$input ? this._$input.value : '').trim();
    if (!raw) return;
    this.query = raw;

    ScreenRouter.show('screen-routes');
    if (this._$dest) this._$dest.textContent = raw;

    const destStopIds = this._resolveDestination(raw.toLowerCase());
    this.results = [];

    /* Direct routes whose terminal or any stop matches the destination */
    CHENNAI_ROUTES.forEach(r => {
      if (destStopIds.includes(r.toId) ||
          destStopIds.some(d => r.stopIds.includes(d))) {
        this.results.push({ type: 'direct', route: r });
      }
    });

    /* Transfer combos whose final stop matches */
    TRANSFER_COMBOS.forEach(tc => {
      const lastLeg = tc.legs[tc.legs.length - 1];
      if (destStopIds.includes(lastLeg.alightStop)) {
        this.results.push({ type: 'transfer', combo: tc });
      }
    });

    /* Sort: soonest next bus first */
    this.results.sort((a, b) => {
      const na = a.type === 'direct' ? a.route.nextBusMin : a.combo.nextBusMin;
      const nb = b.type === 'direct' ? b.route.nextBusMin : b.combo.nextBusMin;
      return na - nb;
    });

    this._renderCards();
  },

  /* ── Resolve a text query to stop ids ── */
  _resolveDestination(q) {
    // 1. Check alias map
    for (const alias in STOP_ALIASES) {
      if (q.includes(alias)) return STOP_ALIASES[alias];
    }
    // 2. Fuzzy substring match on stop name / Tamil name
    const fuzzy = CHENNAI_STOPS
      .filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.nameTa.includes(q)
      )
      .map(s => s.id);
    return fuzzy.length ? fuzzy : ['s_tmb']; // fallback: Tambaram
  },

  /* ── Render result cards ── */
  _renderCards() {
    if (!this._$list) return;

    if (!this.results.length) {
      this._$list.innerHTML = '';
      if (this._$empty) this._$empty.style.display = 'flex';
      return;
    }
    if (this._$empty) this._$empty.style.display = 'none';

    this._$list.innerHTML = this.results.map((res, idx) => {
      if (res.type === 'direct')   return this._directCard(res.route, idx);
      if (res.type === 'transfer') return this._transferCard(res.combo, idx);
      return '';
    }).join('');

    /* Attach tap-to-track handlers */
    this._$list.querySelectorAll('.route-card').forEach(card => {
      card.addEventListener('click',  () => {
        const idx = parseInt(card.dataset.idx, 10);
        LiveTrackCtrl.load(this.results[idx]);
      });
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') card.click();
      });
    });
  },

  /* ── Crowd level metadata ── */
  _crowdMeta(level) {
    return {
      LOW:    { label: 'LOW',    dot: '🟢', cls: 'crowd-low'  },
      MEDIUM: { label: 'MEDIUM', dot: '🟡', cls: 'crowd-med'  },
      HIGH:   { label: 'HIGH',   dot: '🔴', cls: 'crowd-high' },
    }[level] || { label: 'MEDIUM', dot: '🟡', cls: 'crowd-med' };
  },

  /* ── Direct route card HTML ── */
  _directCard(r, idx) {
    const crowd = this._crowdMeta(r.crowd);
    return `
<article class="route-card" role="button" tabindex="0" data-idx="${idx}"
         aria-label="Route ${r.number} from ${r.from} to ${r.to}. Next bus in ${r.nextBusMin} minutes.">

  <!-- Top row: badge + route info + next-bus pill -->
  <div class="rc-top">
    <span class="rc-num-badge" style="--badge-color:${r.color}">${r.number}</span>
    <div class="rc-route-info">
      <span class="rc-from-to">${r.from} <span class="rc-arrow">→</span> ${r.to}</span>
      <span class="rc-sub">${r.desc}</span>
    </div>
    <span class="rc-next-pill">⏱ ${r.nextBusMin} min</span>
  </div>

  <!-- Meta chips row -->
  <div class="rc-meta">
    <span class="rc-chip rc-duration">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="8" cy="8" r="6.5"/><polyline points="8,4 8,8 10.5,10.5"/>
      </svg>
      ${r.durationMin} min
      <span class="rc-delay">±${r.delayRisk} min</span>
    </span>
    <span class="rc-chip rc-crowd ${crowd.cls}">${crowd.dot} ${crowd.label}</span>
    <span class="rc-chip rc-walk">🚶 ${r.walkMin} min</span>
    <span class="rc-chip rc-fare">💰 ₹${r.fare}</span>
  </div>

  <!-- Track CTA -->
  <div class="rc-cta">Track live <span class="rc-cta-arrow">→</span></div>
</article>`;
  },

  /* ── Transfer combo card HTML ── */
  _transferCard(tc, idx) {
    const r1    = CHENNAI_ROUTES.find(r => r.id === tc.legs[0].routeId);
    const r2    = CHENNAI_ROUTES.find(r => r.id === tc.legs[1].routeId);
    const ts    = getStop(tc.transferStop);
    const crowd = this._crowdMeta(tc.totalCrowd);
    if (!r1 || !r2) return '';

    const totalFare = r1.fare + r2.fare;

    return `
<article class="route-card transfer-card" role="button" tabindex="0" data-idx="${idx}"
         aria-label="Transfer: ${r1.number} then ${r2.number}. Next bus in ${tc.nextBusMin} minutes.">

  <!-- Top row -->
  <div class="rc-top">
    <div class="rc-transfer-legs">
      <span class="rc-num-badge" style="--badge-color:${r1.color}">${r1.number}</span>
      <span class="rc-transfer-arrow">→</span>
      <span class="rc-num-badge" style="--badge-color:${r2.color}">${r2.number}</span>
    </div>
    <div class="rc-route-info">
      <span class="rc-from-to">${r1.from} <span class="rc-arrow">→</span> ${r2.to}</span>
      <span class="rc-sub">🔄 Transfer at ${ts ? ts.name : '?'} (${tc.transferWalk} min walk)</span>
    </div>
    <span class="rc-next-pill">⏱ ${tc.nextBusMin} min</span>
  </div>

  <!-- Meta chips -->
  <div class="rc-meta">
    <span class="rc-chip rc-duration">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="8" cy="8" r="6.5"/><polyline points="8,4 8,8 10.5,10.5"/>
      </svg>
      ${tc.totalDurationMin} min
      <span class="rc-delay">±${tc.totalDelayRisk} min</span>
    </span>
    <span class="rc-chip rc-crowd ${crowd.cls}">${crowd.dot} ${crowd.label}</span>
    <span class="rc-chip rc-fare">💰 ₹${r1.fare}+₹${r2.fare} = <b>₹${totalFare}</b></span>
  </div>

  <span class="rc-transfer-tag">Transfer</span>
  <div class="rc-cta">Track live <span class="rc-cta-arrow">→</span></div>
</article>`;
  },
};
