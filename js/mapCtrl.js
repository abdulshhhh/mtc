/* ============================================================
   mapCtrl.js - Home Screen Map Controller (Leaflet)
   Depends on: transitData.js, Leaflet JS
   ============================================================ */

const MapCtrl = {
  homeMap:       null,
  _userLat:      MOCK_USER_LOC.lat,
  _userLng:      MOCK_USER_LOC.lng,
  _stopMarkers:  [],

  initHomeMap() {
    const container = document.getElementById('home-map');
    if (!container) return;

    if (this.homeMap) {
      this.homeMap.invalidateSize();
      this.homeMap.setView([this._userLat, this._userLng]);
      return;
    }

    /* Force full-viewport inline styles so Leaflet always measures non-zero */
    container.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:200;';

    this.homeMap = L.map(container, {
      center:      [this._userLat, this._userLng],
      zoom:        14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(this.homeMap);

    this._addUserMarker();
    this._addStopMarkers();
    this._renderNearbyList();

    this.homeMap.on('click', () => {
      const sheet = document.getElementById('nearby-sheet');
      if (sheet) sheet.classList.remove('expanded');
    });

    setTimeout(() => this.homeMap.invalidateSize(), 100);
    setTimeout(() => this.homeMap.invalidateSize(), 400);
  },

  _addUserMarker() {
    const icon = L.divIcon({
      className:  '',
      html:       '<div class="user-loc-dot"><div class="user-loc-pulse"></div></div>',
      iconSize:   [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([this._userLat, this._userLng], { icon, title: 'You are here', zIndexOffset: 1000 })
      .addTo(this.homeMap);
  },

  _addStopMarkers() {
    const nearby = nearestStops(this._userLat, this._userLng, 5);
    this._stopMarkers = [];
    nearby.forEach((stop, i) => {
      const icon = L.divIcon({
        className:  '',
        html:       '<div class="map-stop-pin">' + (i + 1) + '</div>',
        iconSize:   [28, 28],
        iconAnchor: [14, 14],
      });
      const marker = L.marker([stop.lat, stop.lng], {
        icon,
        title:        stop.name + ' (' + stop.nameTa + ')',
        zIndexOffset: 500,
      }).addTo(this.homeMap);
      marker.bindPopup(
        '<b style="font-family:sans-serif">' + stop.name + '</b>' +
        '<br/><small style="color:#555">' + stop.nameTa + '</small>'
      );
      this._stopMarkers.push(marker);
    });
  },

  _renderNearbyList() {
    const nearby = nearestStops(this._userLat, this._userLng, 5);
    const $list  = document.getElementById('nearby-stops-list');
    if (!$list) return;
    $list.innerHTML = nearby.map((s, i) =>
      '<div class="stop-row" role="button" tabindex="0" data-stop-id="' + s.id + '"' +
      ' aria-label="' + s.name + ', ' + Math.round(s.distKm * 1000) + ' metres away">' +
      '<span class="stop-badge">' + (i + 1) + '</span>' +
      '<div class="stop-info">' +
        '<span class="stop-name">' + s.name + '</span>' +
        '<span class="stop-sub">' + s.nameTa + ' &bull; <b>' + Math.round(s.distKm * 1000) + ' m</b></span>' +
      '</div>' +
      '<svg class="chevron-icon" viewBox="0 0 24 24" aria-hidden="true">' +
        '<polyline points="9,6 15,12 9,18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg></div>'
    ).join('');
    $list.querySelectorAll('.stop-row').forEach(function(row) {
      var activate = function() {
        var stop = getStop(row.dataset.stopId);
        if (stop) {
          var input = document.getElementById('search-input');
          if (input) input.value = stop.name;
          RouteSearchCtrl.search(stop.name);
        }
      };
      row.addEventListener('click', activate);
      row.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') activate();
      });
    });
  },

  panToUser() {
    if (this.homeMap) {
      this.homeMap.setView([this._userLat, this._userLng], 15);
    }
  },
};
