/* ============================================================
   transitData.js — NammaVandi Mock Transit Data (Chennai MTC)
   All in global scope — no import/export required.
   ============================================================ */

/* ── Stops ── */
const CHENNAI_STOPS = [
  { id:'s_bwy',   name:'Broadway',          nameTa:'பிராட்வே',           lat:13.0961, lng:80.2866 },
  { id:'s_parry', name:"Parry's Corner",    nameTa:'பாரி மூலை',          lat:13.0847, lng:80.2785 },
  { id:'s_koyam', name:'Koyambedu',         nameTa:'கோயம்பேடு',           lat:13.0724, lng:80.1960 },
  { id:'s_anna',  name:'Anna Nagar Tower',  nameTa:'அண்ணா நகர் டவர்',    lat:13.0850, lng:80.2101 },
  { id:'s_vdp',   name:'Vadapalani',        nameTa:'வடபழனி',              lat:13.0522, lng:80.2120 },
  { id:'s_tng',   name:'T. Nagar',          nameTa:'டி. நகர்',            lat:13.0418, lng:80.2341 },
  { id:'s_kkdn',  name:'Kodambakkam',       nameTa:'கோடம்பாக்கம்',       lat:13.0536, lng:80.2271 },
  { id:'s_myl',   name:'Mylapore',          nameTa:'மயிலாப்பூர்',        lat:13.0368, lng:80.2676 },
  { id:'s_adyar', name:'Adyar',             nameTa:'அடையாறு',             lat:13.0012, lng:80.2565 },
  { id:'s_gnd',   name:'Guindy',            nameTa:'கிண்டி',              lat:13.0079, lng:80.2121 },
  { id:'s_mbt',   name:'Meenambakkam',      nameTa:'மீனம்பாக்கம்',       lat:12.9941, lng:80.1760 },
  { id:'s_chr',   name:'Chrompet',          nameTa:'குரோம்பேட்டை',       lat:12.9516, lng:80.1436 },
  { id:'s_tmb',   name:'Tambaram',          nameTa:'தாம்பரம்',            lat:12.9249, lng:80.1000 },
  { id:'s_poc',   name:'Poonamallee',       nameTa:'பூனமல்லி',            lat:13.0474, lng:80.1105 },
  { id:'s_usr',   name:'Usman Road',        nameTa:'உஸ்மான் சாலை',       lat:13.0428, lng:80.2376 },
];

/* ── Routes ── */
const CHENNAI_ROUTES = [
  {
    id:'r_21G', number:'21G', color:'#E91E63',
    from:'Broadway', to:'Tambaram',
    fromId:'s_bwy', toId:'s_tmb',
    stopIds:['s_bwy','s_parry','s_kkdn','s_vdp','s_tng','s_gnd','s_chr','s_tmb'],
    durationMin:45, delayRisk:8, crowd:'MEDIUM',
    walkMin:3, fare:18, nextBusMin:4,
    desc:'Direct — via T. Nagar & Guindy',
  },
  {
    id:'r_27C', number:'27C', color:'#2196F3',
    from:'Broadway', to:'Guindy',
    fromId:'s_bwy', toId:'s_gnd',
    stopIds:['s_bwy','s_parry','s_myl','s_adyar','s_gnd'],
    durationMin:35, delayRisk:5, crowd:'LOW',
    walkMin:2, fare:14, nextBusMin:12,
    desc:'Via Mylapore & Adyar',
  },
  {
    id:'r_M70', number:'M70', color:'#4CAF50',
    from:'Guindy', to:'Tambaram',
    fromId:'s_gnd', toId:'s_tmb',
    stopIds:['s_gnd','s_mbt','s_chr','s_tmb'],
    durationMin:20, delayRisk:3, crowd:'LOW',
    walkMin:5, fare:10, nextBusMin:8,
    desc:'Mini — Guindy to Tambaram',
  },
  {
    id:'r_15F', number:'15F', color:'#FF9800',
    from:'Koyambedu', to:'Tambaram',
    fromId:'s_koyam', toId:'s_tmb',
    stopIds:['s_koyam','s_anna','s_vdp','s_kkdn','s_tng','s_gnd','s_mbt','s_chr','s_tmb'],
    durationMin:65, delayRisk:12, crowd:'HIGH',
    walkMin:6, fare:22, nextBusMin:2,
    desc:'Express — via Anna Nagar & T. Nagar',
  },
  {
    id:'r_5C', number:'5C', color:'#9C27B0',
    from:'Adyar', to:'Koyambedu',
    fromId:'s_adyar', toId:'s_koyam',
    stopIds:['s_adyar','s_myl','s_tng','s_vdp','s_koyam'],
    durationMin:40, delayRisk:6, crowd:'MEDIUM',
    walkMin:4, fare:16, nextBusMin:7,
    desc:'Via T. Nagar & Vadapalani',
  },
];

/* ── Transfer Combos (2-leg journeys) ── */
const TRANSFER_COMBOS = [
  {
    id:'tc_27C_M70',
    legs:[
      { routeId:'r_27C', boardStop:'s_bwy', alightStop:'s_gnd' },
      { routeId:'r_M70', boardStop:'s_gnd', alightStop:'s_tmb' },
    ],
    transferStop:'s_gnd', transferWalk:5,
    totalDurationMin:52, totalDelayRisk:5, totalCrowd:'LOW',
    nextBusMin:12,
  },
];

/* ── Stop name aliases for search ── */
const STOP_ALIASES = {
  'tambaram'     : ['s_tmb'],
  'தாம்பரம்'    : ['s_tmb'],
  'broadway'     : ['s_bwy'],
  'பிராட்வே'    : ['s_bwy'],
  'parry'        : ['s_parry'],
  "parry's"      : ['s_parry'],
  'guindy'       : ['s_gnd'],
  'கிண்டி'      : ['s_gnd'],
  'anna nagar'   : ['s_anna'],
  'annanagar'    : ['s_anna'],
  'koyambedu'    : ['s_koyam'],
  'கோயம்பேடு'   : ['s_koyam'],
  't nagar'      : ['s_tng'],
  'tnagar'       : ['s_tng'],
  'டி நகர்'      : ['s_tng'],
  'adyar'        : ['s_adyar'],
  'அடையாறு'     : ['s_adyar'],
  'mylapore'     : ['s_myl'],
  'மயிலாப்பூர்': ['s_myl'],
  'chrompet'     : ['s_chr'],
  'meenambakkam' : ['s_mbt'],
  'vadapalani'   : ['s_vdp'],
  'kodambakkam'  : ['s_kkdn'],
  'poonamallee'  : ['s_poc'],
};

/* ── Simulated user location (near Adyar) ── */
const MOCK_USER_LOC = { lat: 13.0082, lng: 80.2590 };

/* ── Helpers ── */
/** Return a stop object by id */
function getStop(id) {
  return CHENNAI_STOPS.find(s => s.id === id) || null;
}

/** Haversine distance in kilometres */
function haverDist(lat1, lng1, lat2, lng2) {
  const R    = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a    = Math.sin(dLat / 2) ** 2
             + Math.cos(lat1 * Math.PI / 180)
             * Math.cos(lat2 * Math.PI / 180)
             * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Return the N stops nearest to a given coordinate */
function nearestStops(lat, lng, n) {
  return CHENNAI_STOPS
    .map(s => ({ ...s, distKm: haverDist(lat, lng, s.lat, s.lng) }))
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, n);
}
