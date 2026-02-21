/* ============================================================
   liveTrack.js — Live Bus Tracking Controller
   Simulates a bus moving along a route with ETA countdown
   and browser Notification when bus is approaching.
   Depends on: transitData.js, Leaflet JS
   ============================================================ */

const LiveTrackCtrl = {
  _map:             null,
  _busMarker:       null,
  _routePolyline:   null,
  _stopMarkersList: [],
  _etaInterval:     null,
  _busInterval:     null,
  _notified:        false,
  _route:           null,
  _stops:           [],
  _etaSec:          0,
  _legIdx:          0,
  _legT:            0,   /* interpolation 0→1 within current leg */

  init() {
    const $back = document.getElementById('back-to-routes-btn');
    if ($back) {
      $back.addEventListener('click', () => {
        this._stopSimulation();
        ScreenRouter.show('screen-routes');
      });
    }
  },

  /* ── Public entry point ─────────────────────────────────── */
  load(result) {
    this._stopSimulation();
    this._notified = false;
    this._legIdx   = 0;
    this._legT     = 0;

    /* Resolve route + stop sequence */
    if (result.type === 'direct') {
      this._route = result.route;
      this._stops = result.route.stopIds.map(id => getStop(id)).filter(Boolean);
    } else {
      const legRoute = CHENNAI_ROUTES.find(r => r.id === result.combo.legs[0].routeId);
      this._route = legRoute || CHENNAI_ROUTES[0];
      this._stops = this._route.stopIds.map(id => getStop(id)).filter(Boolean);
    }

    this._etaSec = (this._route.nextBusMin || 4) * 60;

    ScreenRouter.show('screen-live');
    this._renderLivePanel();

    /* Two rAFs: ensure display:block is applied before Leaflet measures container */
    setTimeout(() => {
      this._initOrRefreshMap();
      this._startEtaCountdown();
      this._startBusSimulation();
    }, 150);
  },

  /* ── Leaflet map setup / refresh ───────────────────────── */
  _initOrRefreshMap() {
    const container = document.getElementById('live-map');
    if (!container) return;

    if (!this._map) {
      /* Inline-style the container to viewport size so Leaflet measures correctly */
      Object.assign(container.style, {
        position: 'fixed',
        top:      '0',
        left:     '0',
        width:    '100vw',
        height:   '100vh',
        zIndex:   '201',
      });

      this._map = L.map(container, { zoomControl: true });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(this._map);
    } else {
      /* Clean up previous-route layers */
      if (this._routePolyline) { this._routePolyline.remove(); this._routePolyline = null; }
      if (this._busMarker)     { this._busMarker.remove();     this._busMarker = null; }
      this._stopMarkersList.forEach(m => m.remove());
      this._stopMarkersList = [];
    }

    /* Draw route polyline */
    const path = this._stops.map(s => [s.lat, s.lng]);
    this._routePolyline = L.polyline(path, {
      color:   this._route.color || '#00897B',
      opacity: 0.9,
      weight:  5,
    }).addTo(this._map);

    /* Fit map to route bounds */
    const bounds = L.latLngBounds(this._stops.map(s => [s.lat, s.lng]));
    this._map.fitBounds(bounds, { paddingTopLeft: [24, 80], paddingBottomRight: [24, 220] });

    /* Stop markers */
    this._stopMarkersList = [];
    this._stops.forEach((stop, i) => {
      const isFirst = i === 0;
      const isLast  = i === this._stops.length - 1;
      const icon = L.divIcon({
        className:  '',
        html:       `<div class="lt-stop-pin${isFirst ? ' first' : ''}${isLast ? ' last' : ''}">${isFirst ? '🚏' : isLast ? '🏁' : ''}</div>`,
        iconSize:   [28, 28],
        iconAnchor: [14, 14],
      });
      const m = L.marker([stop.lat, stop.lng], { icon, title: stop.name, zIndexOffset: 500 })
        .addTo(this._map);
      this._stopMarkersList.push(m);
    });

    /* User location dot */
    const userIcon = L.divIcon({
      className:  '',
      html:       '<div class="user-loc-dot"><div class="user-loc-pulse"></div></div>',
      iconSize:   [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([MOCK_USER_LOC.lat, MOCK_USER_LOC.lng], { icon: userIcon, title: 'You are here', zIndexOffset: 1500 })
      .addTo(this._map);

    /* Bus marker — starts at first stop */
    const busIcon = L.divIcon({
      className:  '',
      html:       '<div class="lt-bus-marker">🚌</div>',
      iconSize:   [32, 32],
      iconAnchor: [16, 16],
    });
    this._busMarker = L.marker(
      [this._stops[0].lat, this._stops[0].lng],
      { icon: busIcon, zIndexOffset: 2000 }
    ).addTo(this._map);

    /* Force Leaflet to recalculate container size */
    this._map.invalidateSize();
  },

  /* ── Animate bus along route ─────────────────────────────── */
  _startBusSimulation() {
    clearInterval(this._busInterval);
    this._legIdx = 0;
    this._legT   = 0;

    this._busInterval = setInterval(() => {
      if (!this._map || !this._busMarker) return;
      if (this._legIdx >= this._stops.length - 1) {
        clearInterval(this._busInterval);
        return;
      }

      this._legT += 0.012;
      if (this._legT >= 1) { this._legT = 0; this._legIdx++; }

      const from = this._stops[this._legIdx];
      const to   = this._stops[this._legIdx + 1];
      if (!from || !to) return;

      const lat = from.lat + (to.lat - from.lat) * this._legT;
      const lng = from.lng + (to.lng - from.lng) * this._legT;
      this._busMarker.setLatLng([lat, lng]);

      /* Gently pan if bus drifts out of view */
      if (!this._map.getBounds().contains([lat, lng])) {
        this._map.panTo([lat, lng]);
      }

      this._updateStopProgress();
    }, 250);
  },

  /* ── ETA countdown ───────────────────────────────────────── */
  _startEtaCountdown() {
    clearInterval(this._etaInterval);
    this._updateEtaDisplay();

    this._etaInterval = setInterval(() => {
      this._etaSec = Math.max(0, this._etaSec - 1);
      this._updateEtaDisplay();

      /* Approaching notification at 60 s */
      if (this._etaSec === 60 && !this._notified) {
        this._notified = true;
        this._showApproachingToast();
        this._fireNotification();
      }
      if (this._etaSec === 0) clearInterval(this._etaInterval);
    }, 1000);
  },

  _updateEtaDisplay() {
    const $eta = document.getElementById('live-eta');
    if (!$eta) return;
    const m = Math.floor(this._etaSec / 60);
    const s = this._etaSec % 60;
    $eta.textContent = m > 0 ? `${m} min` : `${s} sec`;
    $eta.classList.toggle('eta-arriving', this._etaSec <= 60);
  },

  /* ── Populate live panel once when a route loads ── */
  _renderLivePanel() {
    const r = this._route;
    if (!r) return;

    const $label = document.getElementById('live-bus-label');
    if ($label) $label.textContent = `Bus ${r.number}`;

    const $routeLbl = document.getElementById('live-route-label');
    if ($routeLbl) $routeLbl.textContent = `${r.from} → ${r.to}`;

    const $fare = document.getElementById('live-fare');
    if ($fare) $fare.textContent = `₹${r.fare}`;

    const $crowd = document.getElementById('live-crowd');
    if ($crowd) {
      const meta = { LOW:'🟢 Low', MEDIUM:'🟡 Medium', HIGH:'🔴 High' };
      $crowd.textContent = meta[r.crowd] || '🟡 Medium';
    }

    this._updateStopProgress();
  },

  /* ── Upcoming-stops progress list ── */
  _updateStopProgress() {
    const $list = document.getElementById('live-stops-list');
    if (!$list || !this._stops.length) return;

    $list.innerHTML = this._stops.map((stop, i) => {
      const done    = i < this._legIdx;
      const current = i === this._legIdx;
      return `
        <div class="lt-stop-row ${done ? 'done' : ''} ${current ? 'current' : ''}">
          <span class="lt-stop-dot"></span>
          <span class="lt-stop-name">${stop.name}</span>
          ${current ? '<span class="lt-next-tag">Next stop</span>' : ''}
          ${i === this._stops.length - 1 ? '<span class="lt-dest-tag">Destination</span>' : ''}
        </div>`;
    }).join('');
  },

  /* ── Toast overlay ── */
  _showApproachingToast() {
    const $t = document.getElementById('bus-approaching-toast');
    if (!$t) return;
    $t.classList.remove('hidden');
    $t.classList.add('visible');
    if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 200]);
    setTimeout(() => {
      $t.classList.remove('visible');
      setTimeout(() => $t.classList.add('hidden'), 400);
    }, 5000);
  },

  /* ── Web Notification (requested once) ── */
  _fireNotification() {
    if (!('Notification' in window)) return;
    const num = this._route ? this._route.number : '';

    const doFire = () => {
      new Notification('🚌 NammaVandi — Bus Approaching!', {
        body:              `Bus ${num} is 1 minute away. Head to the stop now!`,
        tag:               'nv-bus-approaching',
        requireInteraction: false,
      });
    };

    if (Notification.permission === 'granted') {
      doFire();
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(p => { if (p === 'granted') doFire(); });
    }
  },

  /* ── Clean up intervals when leaving the screen ── */
  _stopSimulation() {
    clearInterval(this._etaInterval);
    clearInterval(this._busInterval);
  },
};
