
(function(){
'use strict';

var RV_PAGE = document.body && document.body.getAttribute('data-app')==='rv-planner';
var DEFAULT_FROM = 'Omaha, NE';
var DEFAULT_TO = 'Parker, CO';
var OMAHA = {name:'Omaha, NE', lat:41.2565, lon:-95.9345};
var PARKER = {name:'Parker, CO', lat:39.5186, lon:-104.7614};
var DENVER = {lat:39.7392, lon:-104.9903};
var SPECIAL_MINUTES = 25;
var RUNZA_PRESETS = [
  {id:'runza-north-platte', name:'Runza · North Platte', query:'1210 S Dewey St, North Platte, NE 69101', lat:41.1236551, lon:-100.7629240, note:'Runza near I-80 Exit 177, 1210 S Dewey St, North Platte.'},
  {id:'runza-york', name:'Runza · York', query:'3615 S Lincoln Ave, York, NE 68467', lat:40.8280315, lon:-97.5978698, note:'Runza near I-80 Exit 353, 3615 S Lincoln Ave, York.'},
  {id:'runza-kearney', name:'Runza · Kearney', query:'1210 2nd Ave, Kearney, NE 68847', lat:40.6863683, lon:-99.0848340, note:'Runza near I-80 Exit 272, 1210 2nd Ave, Kearney.'}
];

/* Reusable trip configs. Add another object to TRIPS and open roadtrip/?trip=id */
var TRIPS = {
  'omaha-parker-oscar': {
    id: 'omaha-parker-oscar',
    title: 'Omaha to Parker with Oscar',
    tag: 'I-80 W, I-76 W, E-470 S · gas and potty stops for Oscar',
    vehicle: 'GMC Sierra',
    companion: 'Oscar',
    origin: {name:'Omaha, NE', lat:41.2565, lon:-95.9345, tz:'America/Chicago'},
    dest: {name:'Parker, CO', lat:39.5186, lon:-104.7614, tz:'America/Denver'},
    totalMiles: 555,
    cruiseMph: 70,
    stopMinutes: 20,
    tzMile: 315,
    routeApple: 'https://maps.apple.com/?saddr=Omaha%2C%20NE&daddr=41.1186,-102.0830+to:39.8191,-104.7411+to:39.5186,-104.7614&dirflg=d',
    routeGoogle: 'https://www.google.com/maps/dir/?api=1&origin=Omaha%2C+NE&destination=Parker%2C+CO&waypoints=41.1186%2C-102.0830%7C39.8191%2C-104.7411&travelmode=driving',
    windy: 'https://www.windy.com/?gust,40.8,-100.3,6',
    radar: [
      {id:'KOAX', name:'Omaha radar, KOAX', href:'https://radar.weather.gov/station/koax/standard'},
      {id:'KFTG', name:'Denver radar, KFTG', href:'https://radar.weather.gov/station/kftg/standard'}
    ],
    weather: [
      {name:'Omaha', lat:41.2565, lon:-95.9345, station:'KOMA', miles:0, tz:'CT'},
      {name:'Lincoln', lat:40.8136, lon:-96.7026, station:'KLNK', miles:55, tz:'CT'},
      {name:'York', lat:40.8681, lon:-97.5920, station:'KJYR', miles:103, tz:'CT'},
      {name:'Kearney', lat:40.6995, lon:-99.0817, station:'KEAR', miles:185, tz:'CT'},
      {name:'North Platte', lat:41.1403, lon:-100.7601, station:'KLBF', miles:277, tz:'CT'},
      {name:'Ogallala', lat:41.1283, lon:-101.7196, station:'KOGA', miles:330, tz:'CT'},
      {name:'Sterling', lat:40.6255, lon:-103.2077, station:'KSTK', miles:416, tz:'MT'},
      {name:'Fort Morgan', lat:40.2503, lon:-103.8000, station:'KFMM', miles:470, tz:'MT'},
      {name:'Parker', lat:39.5186, lon:-104.7614, station:'KAPA', miles:555, tz:'MT'}
    ],
    stops: [
      {name:'Petro York', exit:'I-80 exit 353', miles:103, kind:'main', note:'Pet area, fuel, Iron Skillet 6 AM to 10 PM. An easy first stretch for Oscar.', lat:40.8188, lon:-97.60018, fuel:'Fuel'},
      {name:"Love's Aurora", exit:'I-80 exit 332', miles:124, kind:'backup', note:'Dog park, open 24 hours. If Oscar needs a break before North Platte.', lat:40.81931, lon:-97.99849, fuel:'Fuel'},
      {name:'Kearney Rest Area westbound', exit:'I-80, milepost 271', miles:185, kind:'backup', note:'Restrooms. Quick potty-only backup; a pet area is not confirmed here.', lat:40.67153, lon:-99.12096},
      {name:"Love's North Platte", exit:'I-80 exit 179', miles:277, kind:'main', note:"Dog park, open 24 hours, Subway and McDonald's.", lat:41.10293, lon:-100.72294, fuel:'Fill up'},
      {name:'TA Ogallala', exit:'I-80 exit 126', miles:330, kind:'backup', note:'Pet area, fuel 24/7. Backup break before I-76.', lat:41.11371, lon:-101.71289, fuel:'Fuel'},
      {name:'Sterling Rest Area', exit:'I-76 exit 125', miles:416, kind:'main', note:'Small fenced dog area with waste-bag stations; listed hours sunrise to sunset. No fuel.', lat:40.62006, lon:-103.17966},
      {name:"Love's Brush", exit:'I-76 exit 89', miles:452, kind:'main', note:"Dog park, open 24 hours, Carl's Jr. About 103 miles from Parker.", lat:40.26634, lon:-103.63916, fuel:'Top off'},
      {name:"Love's Hudson", exit:'I-76 exit 31', miles:509, kind:'main', note:'Dog park, open 24 hours. Last good break for Oscar before E-470.', lat:40.07774, lon:-104.64817, fuel:'Fuel'},
      {name:'Parker', exit:'E-470 exit 5, Parker Road', miles:555, kind:'end', note:'E-470 S to exit 5, then Parker Road south.', lat:39.5186, lon:-104.7614}
    ],
    stopPlans: {
      1: ["Love's North Platte"],
      2: ["Love's North Platte", "Love's Brush"],
      3: ['Petro York', "Love's North Platte", "Love's Brush"],
      4: ['Petro York', "Love's North Platte", "Love's Brush", "Love's Hudson"],
      5: ['Petro York', "Love's North Platte", 'Sterling Rest Area', "Love's Brush", "Love's Hudson"]
    },
    cameras: [
      {label:'Omaha', detail:'I-80 milepost 453, Jct I-480', area:'ne', match:/omaha|jfk|i-480/i, fallback:'https://dot511.nebraska.gov/images/vid-002080453-00.jpg'},
      {label:'Lincoln', detail:'I-80 milepost 404, N 27th St', area:'ne', match:/lincoln.*27th|n 27th/i, fallback:'https://dot511.nebraska.gov/images/vid-001080403-00.jpg'},
      {label:'York', detail:'I-80 milepost 353', area:'ne', match:/york/i, fallback:'https://dot511.nebraska.gov/images/vid-004080353-00.jpg'},
      {label:'Kearney', detail:'I-80 milepost 273, N-44', area:'ne', match:/kearney.*n-44|n-44/i, fallback:'https://dot511.nebraska.gov/images/vid-004080272-00.jpg'},
      {label:'North Platte', detail:'I-80 milepost 179', area:'ne', match:/north platte/i, fallback:'https://dot511.nebraska.gov/images/vid-006080179-01.jpg'},
      {label:'Ogallala', detail:'I-80 milepost 127, N-61', area:'ne', match:/ogallala/i, fallback:'https://dot511.nebraska.gov/images/vid-006080126-01.jpg'},
      {label:'Big Springs', detail:'I-80 milepost 103, I-76 South', area:'ne', match:/big springs/i, fallback:'https://dot511.nebraska.gov/images/vid-006080102-01.jpg'},
      {label:'Julesburg', detail:'I-76 milepost 180, US 385', area:'co', match:/julesburg/i, fallback:'https://cocam.carsprogram.org/Cellular/076W18030CAM1RP1.jpg'},
      {label:'Sterling', detail:'I-76 milepost 124, 1 mile west of US 6', area:'co', match:/sterling/i, fallback:'https://cocam.carsprogram.org/Snapshots/076E12380CAM1RHS.flv.png'},
      {label:'Brush', detail:'I-76 milepost 89, Hospital Rd', area:'co', match:/brush/i, fallback:'https://cocam.carsprogram.org/Snapshots/076W08870CAM1MED.flv.png'},
      {label:'Fort Morgan', detail:'I-76 milepost 80, CO 52', area:'co', match:/fort morgan/i, fallback:'https://cocam.carsprogram.org/Snapshots/076E08010CAM1MED.flv.png'},
      {label:'Hudson', detail:'I-76 milepost 31.5, Main St / CO 52', area:'co', match:/hudson/i, fallback:'https://cocam.carsprogram.org/Snapshots/076W03150CAM1RP1.flv.png'}
    ],
    fuel: { tank: 24, mpg: 17 },
    ndotBBox: {north:41.45, south:40.55, east:-95.70, west:-102.25},
    ndotTiles: [
      {north:41.40, south:40.95, east:-95.70, west:-96.80},
      {north:41.15, south:40.70, east:-96.70, west:-98.00},
      {north:41.05, south:40.55, east:-97.90, west:-99.30},
      {north:41.25, south:40.85, east:-99.20, west:-100.90},
      {north:41.30, south:40.95, east:-100.80, west:-102.25}
    ],
    checklist: [
      {id:'salt', text:'Towel and wipes for road salt on Oscar\'s paws.'},
      {id:'water', text:'Water and a collapsible bowl; keep the water from freezing in the cab.'},
      {id:'leash', text:'Leash and extra waste bags, since high-plains gusts carry loose bags off.'},
      {id:'coat', text:'Warm coat or blanket for short stops in single-digit wind chills.'},
      {id:'paws', text:'Keep walks short and leashed, and check his paws before he gets back in.'},
      {id:'tank', text:'Leave with a full tank and the winter kit in the cab.'},
      {id:'scraper', text:'Ice scraper, gloves, and a phone charger within reach.'},
      {id:'511', text:'Check Nebraska 511 before leaving and COtrip before I-76.'}
    ],
    tollHtml: 'E-470 has no toll booths. With an ExpressToll pass, each mainline plaza is $2.60 to $2.90 for a two-axle vehicle. Without one, cameras read the plate and a <a href="https://e470.com/how-tolling-works/passenger-vehicles/" target="_blank" rel="noopener">License Plate Toll</a> statement goes to the registered owner, at $4.20 to $4.60 per plaza. See <a href="https://e470.com/toll-rates/" target="_blank" rel="noopener">E-470 toll rates</a>.'
  }
};

var params = new URLSearchParams(location.search);
var trip = TRIPS[params.get('trip')] || TRIPS['omaha-parker-oscar'];
var NWS = 'https://api.weather.gov';
var NDOT_GQL = 'https://new.511.nebraska.gov/api/graphql';
var COTRIP_API = 'https://api-511x-co.carsprogram.org';
var NDOT_EV_Q = 'query MapFeatures($input: MapFeaturesArgs!){ mapFeaturesQuery(input:$input){ mapFeatures{ title tooltip uri bbox __typename ... on Event { priority description } } error{ message type } } }';
var NDOT_WINTER_Q = 'query MapFeatures($input: MapFeaturesArgs!){ mapFeaturesQuery(input:$input){ mapFeatures{ title tooltip uri bbox __typename features { geometry } ... on Event { priority description } } error{ message type } } }';
var NDOT_SIGN_Q = 'query MapFeatures($input: MapFeaturesArgs!){ mapFeaturesQuery(input:$input){ mapFeatures{ title tooltip uri bbox __typename ... on Sign { signStatus signDisplayType views { uri category title __typename ... on SignImageView { imageUrl } ... on SignComboView { imageUrl textLines } ... on SignTextView { textLines } ... on SignOverlayView { imageUrl } } } } error{ message type } } }';

var state = {
  depChoice: '7:00',
  depCustom: '',
  roadFilter: 'all',
  signFilter: 'all',
  mapLayer: 'all',
  mapTab: 'corridor',
  stopCount: 2,
  vehicle: 'sierra',
  cruiseNormal: 70,
  cruiseRv: 65,
  mpgSierra: 13.9,
  mpgYukon: 16,
  mpgRv: 9,
  mpgBoat: '',
  boatTow: false,
  fuelType: 'diesel',
  fuelTouched: false,
  tankGal: '',
  fuelStops: [],
  windWarnMph: 35,
  rigHeight: '',
  rigLength: '40',
  combinedLength: '',
  fuelPrice: '',
  fromAddr: DEFAULT_FROM,
  toAddr: DEFAULT_TO,
  specialStops: [],
  weather: null,
  sunset: null,
  roads: null,
  cameras: trip.cameras.map(function(c){ return {label:c.label, detail:c.detail, url:c.fallback, live:c.fallback}; }),
  lastUpdated: null,
  loading: false,
  routing: false
};

var plan = null;

function $(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function dash(v, suf){ return (v===null||v===undefined||v==='') ? '\u2014' : String(v)+(suf||''); }
function cToF(c){ return (c==null||!isFinite(c)) ? null : Math.round(c*9/5+32); }
function kmhToMph(v){ return (v==null||!isFinite(v)) ? null : Math.round(v*0.621371); }
function parseWindMph(s){
  var m=String(s||'').match(/(\d+)(?:\s*to\s*(\d+))?/);
  if(!m) return null;
  return m[2] ? Math.round((+m[1]+ +m[2])/2) : +m[1];
}
function milesBetween(lat1,lon1,lat2,lon2){
  var R=3958.8, p=Math.PI/180;
  var dlat=(lat2-lat1)*p, dlon=(lon2-lon1)*p;
  var a=Math.sin(dlat/2)*Math.sin(dlat/2)+Math.cos(lat1*p)*Math.cos(lat2*p)*Math.sin(dlon/2)*Math.sin(dlon/2);
  return 2*R*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
function clampStops(n){
  n=parseInt(n,10);
  if(!isFinite(n)) return 2;
  return Math.max(1, Math.min(5, n));
}
function normAddr(s){ return String(s||'').replace(/\s+/g,' ').trim(); }
function isDefaultPair(from, to){
  return normAddr(from).toLowerCase()===DEFAULT_FROM.toLowerCase() && normAddr(to).toLowerCase()===DEFAULT_TO.toLowerCase();
}
function isReverseDefault(from, to){
  return normAddr(from).toLowerCase()===DEFAULT_TO.toLowerCase() && normAddr(to).toLowerCase()===DEFAULT_FROM.toLowerCase();
}

function getJSON(url, ms, accept){
  var ctl=('AbortController' in window)?new AbortController():null;
  var to=setTimeout(function(){ if(ctl) ctl.abort(); }, ms||20000);
  var headers={};
  if(accept) headers.Accept=accept;
  return fetch(url,{cache:'no-store', signal:ctl?ctl.signal:undefined, headers:headers})
    .then(function(r){ clearTimeout(to); if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .catch(function(e){ clearTimeout(to); throw e; });
}
function nwsGet(url){
  return getJSON(url, 15000, 'application/geo+json, application/json').catch(function(){
    return new Promise(function(res){ setTimeout(res, 900); }).then(function(){ return getJSON(url, 15000, 'application/geo+json, application/json'); });
  });
}
function pool(items, n, fn){
  var i=0, out=new Array(items.length);
  function next(){
    if(i>=items.length) return Promise.resolve();
    var idx=i++;
    return Promise.resolve(fn(items[idx], idx)).then(function(v){ out[idx]=v; return next(); });
  }
  var workers=[];
  for(var w=0; w<Math.min(n, items.length); w++) workers.push(next());
  return Promise.all(workers).then(function(){ return out; });
}
function wait(ms){ return new Promise(function(res){ setTimeout(res, ms); }); }

function fmtClock(mins){
  var t=((Math.round(mins)%1440)+1440)%1440;
  var h=Math.floor(t/60), m=t%60, ap=h>=12?'PM':'AM';
  h=h%12; if(h===0) h=12;
  return h+':'+(m<10?'0':'')+m+' '+ap;
}
function parseDeparture(v){
  var m=String(v||'').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if(!m) return 7*60;
  var h=parseInt(m[1],10), min=m[2]?parseInt(m[2],10):0, ap=(m[3]||'am').toLowerCase();
  if(h>23||min>59) return 7*60;
  if(ap==='pm' && h<12) h+=12;
  if(ap==='am' && h===12) h=0;
  return h*60+min;
}
function currentDep(){ return state.depCustom.trim() ? parseDeparture(state.depCustom) : parseDeparture(state.depChoice); }
function tzForLon(lon){ return lon <= -102.05 ? {tz:'America/Denver', tag:'MT'} : {tz:'America/Chicago', tag:'CT'}; }
function activeStops(){ return (plan && plan.activeStops) || []; }
function backupStops(){ return (plan && plan.backupStops) || []; }
function destStop(){ return (plan && plan.destStop) || trip.stops[trip.stops.length-1]; }
function mainStopMiles(){ return activeStops().map(function(s){ return s.miles; }); }
function stopDwell(s){ return s && s.special ? SPECIAL_MINUTES : trip.stopMinutes; }
function dwellBefore(miles){
  return activeStops().filter(function(s){ return s.miles < miles; }).reduce(function(sum, s){ return sum + stopDwell(s); }, 0);
}
function totalDwell(){
  return activeStops().reduce(function(sum, s){ return sum + stopDwell(s); }, 0);
}
function arrivalAt(dep, miles){
  var drive = plan.driveMinutes * (miles / Math.max(plan.miles, 1));
  return dep + drive + dwellBefore(miles);
}
function localArrival(dep, stop){
  var t=arrivalAt(dep, stop.miles);
  var zone=tzForLon(stop.lon);
  if(zone.tag==='MT' && plan.startTag==='CT') t -= 60;
  if(zone.tag==='CT' && plan.startTag==='MT') t += 60;
  return fmtClock(t)+' '+zone.tag;
}
function appleStop(s){
  if(s.search) return 'https://maps.apple.com/?q='+encodeURIComponent(s.search)+'&ll='+s.lat+','+s.lon;
  return 'https://maps.apple.com/?daddr='+s.lat+','+s.lon+'&dirflg=d';
}
function googleStop(s){
  if(s.search) return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.search+' near '+s.lat+','+s.lon);
  return 'https://www.google.com/maps/dir/?api=1&destination='+s.lat+'%2C'+s.lon+'&travelmode=driving';
}
function appleSearch(q, lat, lon){ return 'https://maps.apple.com/?q='+encodeURIComponent(q)+'&ll='+lat+','+lon; }
function googleSearch(q, lat, lon){ return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q+' near '+lat+','+lon); }

function htmlText(s){
  if(!s) return {text:'', typ:null, phrases:[]};
  var d=document.createElement('div');
  d.innerHTML=s;
  var typ=null, el=d.querySelector('[data-test-desc-type]');
  if(el) typ=el.getAttribute('data-test-desc-type');
  var phrases=[], spans=d.querySelectorAll('[data-test-desc-phrase]');
  for(var i=0;i<spans.length;i++){
    var ph=(spans[i].textContent||'').replace(/\s+/g,' ').trim();
    if(ph) phrases.push(ph);
  }
  return {text:(d.textContent||'').replace(/\s+/g,' ').trim(), typ:typ, phrases:phrases};
}
function conditionTone(text){
  var t=String(text||'').toLowerCase();
  if(/\b(closed|impassable)\b/.test(t) || (/snowpacked|ice covered|icy/.test(t) && !/icy spots|isolated/.test(t))) return {key:'bad', color:'#ff4d5e', label:'Snowpacked, icy, or closed'};
  if(/icy spots|partial|snow.?pack|slush|icy|frozen precipitation/.test(t) && !/generally clear/.test(t)) return {key:'warn', color:'#f5b73b', label:'Partly snowpacked or icy'};
  if(/wet|slush|frost/.test(t)) return {key:'wet', color:'#7fb3e6', label:'Wet or slush'};
  if(/clear|dry|normal|generally clear/.test(t)) return {key:'ok', color:'#3ecf8e', label:'Clear or dry'};
  return {key:'unk', color:'#93a0b8', label:'Condition reported'};
}
function decodePolyline(str, precision){
  var coords=[], index=0, lat=0, lng=0, factor=Math.pow(10, precision||5);
  str=String(str||'');
  while(index<str.length){
    for(var c=0;c<2;c++){
      var shift=0, result=0, b;
      do{
        b=str.charCodeAt(index++)-63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      }while(b>=0x20 && index<=str.length);
      var d=(result & 1) ? ~(result >> 1) : (result >> 1);
      if(c===0) lat+=d; else lng+=d;
    }
    coords.push([lat/factor, lng/factor]);
  }
  if(coords.length && Math.abs(coords[0][0])>90) coords=coords.map(function(p){ return [p[1], p[0]]; });
  return coords;
}
function dpSimplify(pts, tol){
  if(pts.length<3) return pts;
  var keep=new Array(pts.length); keep[0]=keep[pts.length-1]=true;
  var stack=[[0, pts.length-1]];
  while(stack.length){
    var seg=stack.pop(), a=seg[0], b=seg[1];
    var ax=pts[a][1], ay=pts[a][0], bx=pts[b][1], by=pts[b][0];
    var dx=bx-ax, dy=by-ay, len2=dx*dx+dy*dy, best=-1, bestD=tol;
    for(var i=a+1;i<b;i++){
      var px=pts[i][1], py=pts[i][0], d;
      if(len2===0) d=Math.sqrt((px-ax)*(px-ax)+(py-ay)*(py-ay));
      else { var t=((px-ax)*dx+(py-ay)*dy)/len2; t=Math.max(0,Math.min(1,t)); d=Math.sqrt((px-(ax+t*dx))*(px-(ax+t*dx))+(py-(ay+t*dy))*(py-(ay+t*dy))); }
      if(d>bestD){ bestD=d; best=i; }
    }
    if(best>0){ keep[best]=true; stack.push([a,best],[best,b]); }
  }
  return pts.filter(function(_,i){ return keep[i]; });
}
function pathFromLatLngs(coords){
  var pts=[];
  (coords||[]).forEach(function(c){
    var lat=Number(c[0]), lon=Number(c[1]);
    if(!isFinite(lat)||!isFinite(lon)) return;
    var pt=[Math.round(lat*1e5)/1e5, Math.round(lon*1e5)/1e5];
    var prev=pts[pts.length-1];
    if(!prev || prev[0]!==pt[0] || prev[1]!==pt[1]) pts.push(pt);
  });
  pts=dpSimplify(pts, 0.0004);
  return pts.length>=2?pts:null;
}
function coRoadPaths(geom){
  if(!geom) return [];
  var lines=[];
  if(geom.type==='LineString') lines=[geom.coordinates];
  else if(geom.type==='MultiLineString') lines=geom.coordinates||[];
  var out=[];
  lines.forEach(function(line){
    var latlngs=(line||[]).map(function(c){ return [c[1], c[0]]; });
    var path=pathFromLatLngs(latlngs);
    if(path) out.push(path);
  });
  return out;
}
function neRoadPaths(feature){
  var out=[];
  ((feature&&feature.features)||[]).forEach(function(part){
    var g=part && part.geometry;
    if(!g) return;
    if(typeof g.coordinates==='string'){
      var path=pathFromLatLngs(decodePolyline(g.coordinates, 5));
      if(path) out.push(path);
    }
  });
  return out;
}
function clipTxt(s,n){
  s=String(s||'').replace(/\s+/g,' ').trim();
  if(s.length<=n) return s;
  return s.slice(0,n).replace(/\s+\S*$/,'')+'\u2026';
}
function eventKind(typ, title){
  typ=String(typ||'');
  var t=String(title||'').toLowerCase();
  if(typ==='winterDriving'||typ==='winter') return 'winter';
  if(typ==='roadClosures'||typ==='closures'||typ==='roadClosure') return 'closure';
  if(typ==='chainLaws'||typ==='chain') return 'chain';
  if(typ==='roadWork'||typ==='constructionReports'||typ==='construction') return 'work';
  if(/\b(roadwork|construction|guardrail|paving)\b/.test(t)) return 'work';
  if(/\bclosed\b/.test(t) && !/lane closed/.test(t)) return 'closure';
  return 'incident';
}
function kindLabel(k){ return {winter:'Road conditions', closure:'Closure', incident:'Incident', chain:'Chain / traction', work:'Construction'}[k]||'Report'; }
function bboxCenter(b){
  if(!b || b.length<4) return null;
  var a=b.map(Number);
  var w,s,e,n;
  if(Math.abs(a[0])>90 && Math.abs(a[1])<=90){ w=a[0]; s=a[1]; e=a[2]; n=a[3]; }
  else { s=a[0]; w=a[1]; n=a[2]; e=a[3]; }
  if(!isFinite(w)||!isFinite(s)||!isFinite(e)||!isFinite(n)) return null;
  return {lat:(s+n)/2, lon:(w+e)/2};
}
function featurePoint(f){
  var g=f && f.geometry;
  if(g && g.coordinates){
    var c=g.coordinates, pts=[];
    (function walk(x){ if(typeof x[0]==='number'){ pts.push(x); return; } for(var i=0;i<x.length;i++) walk(x[i]); })(c);
    if(pts.length){
      var lat=0, lon=0;
      pts.forEach(function(p){ lon+=p[0]; lat+=p[1]; });
      return {lat:lat/pts.length, lon:lon/pts.length};
    }
  }
  var loc=(((f.properties||{}).eventReport||{}).location)||{};
  var pp=loc.primaryPoint||{};
  if(isFinite(pp.lat) && isFinite(pp.lon)) return {lat:+pp.lat, lon:+pp.lon};
  return null;
}
var CAM_FALLBACK_LL={
  'Omaha':{lat:41.239, lon:-95.925},
  'Lincoln':{lat:40.826, lon:-96.681},
  'York':{lat:40.868, lon:-97.592},
  'Kearney':{lat:40.705, lon:-99.105},
  'North Platte':{lat:41.123, lon:-100.765},
  'Ogallala':{lat:41.128, lon:-101.719},
  'Big Springs':{lat:41.060, lon:-102.075},
  'Julesburg':{lat:40.988, lon:-102.264},
  'Sterling':{lat:40.625, lon:-103.208},
  'Brush':{lat:40.259, lon:-103.624},
  'Fort Morgan':{lat:40.250, lon:-103.800},
  'Hudson':{lat:40.073, lon:-104.643}
};
function cameraPoint(cam, url, ne, co){
  if(cam.area==='ne' && ne && ne.camFeatures){
    for(var i=0;i<ne.camFeatures.length;i++){
      var a=ne.camFeatures[i].attributes||{}, g=ne.camFeatures[i].geometry||{};
      if((a.PhotoURL||'').trim()===url && isFinite(g.y) && isFinite(g.x)) return {lat:g.y, lon:g.x};
    }
  }
  if(cam.area==='co' && co && co.camFeatures){
    for(var j=0;j<co.camFeatures.length;j++){
      var still=stillFromViews((co.camFeatures[j].properties||{}).views);
      if(still===url){
        var pt=featurePoint(co.camFeatures[j]);
        if(pt) return pt;
      }
    }
  }
  return CAM_FALLBACK_LL[cam.label]||null;
}
function corridorNe(title){
  var s=String(title||'').toUpperCase();
  return /^I-?80\b/.test(s) || /^I-?76\b/.test(s);
}
function corridorCo(route, title){
  var s=((route||'')+' '+(title||'')).toUpperCase().replace(/\s+/g,'');
  return /I-?76/.test(s) || /E-?470/.test(s) || /CO-?83/.test(s);
}
function stillFromViews(views){
  views=views||[];
  var i,v,m;
  for(i=0;i<views.length;i++){
    v=views[i];
    if(v && !v.broken && v.type==='STILL_IMAGE' && v.url) return v.url;
  }
  for(i=0;i<views.length;i++){
    v=views[i];
    if(!v||v.broken) continue;
    if(v.videoPreviewUrl) return v.videoPreviewUrl;
    m=String(v.url||'').match(/\/rtplive\/([^/]+)\/playlist\.m3u8/i);
    if(m) return 'https://cocam.carsprogram.org/Snapshots/'+m[1]+'.flv.png';
  }
  return null;
}
function gridValueAt(series, when){
  var vals=(series&&series.values)||[];
  var t=when.getTime();
  for(var i=0;i<vals.length;i++){
    var vt=String(vals[i].validTime||'');
    var parts=vt.split('/');
    var start=Date.parse(parts[0]);
    if(!isFinite(start)) continue;
    var dur=parts[1]||'PT1H';
    var hours=1;
    var hm=dur.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
    if(hm) hours=(hm[1]?+hm[1]:0)+(hm[2]?+hm[2]/60:0) || 1;
    if(t>=start && t<start+hours*3600000) return vals[i].value;
  }
  return vals.length ? vals[0].value : null;
}
function unitToF(series, val){
  if(val==null||!isFinite(val)) return null;
  var u=String((series&&series.uom)||'');
  return /degC/i.test(u) ? cToF(val) : Math.round(val);
}
function unitToMph(series, val){
  if(val==null||!isFinite(val)) return null;
  var u=String((series&&series.uom)||'');
  return /km_h/i.test(u) ? kmhToMph(val) : Math.round(val);
}
function snowy(text){ return /snow|sleet|ice|freezing|wintry|blizzard|flurr/i.test(text||''); }
function fmtWhen(d, tz, tag){
  try{
    return new Intl.DateTimeFormat('en-US',{timeZone:tz, weekday:'short', hour:'numeric', minute:'2-digit'}).format(d)+' '+tag;
  }catch(e){ return ''; }
}

function inOmahaMetro(geo){
  if(!geo) return false;
  if(milesBetween(geo.lat, geo.lon, OMAHA.lat, OMAHA.lon) <= 40) return true;
  return /omaha|bellevue|papillion|la vista|gretna|council bluffs|ralston/i.test(geo.label||'');
}
function inDenverMetro(geo){
  if(!geo) return false;
  if(milesBetween(geo.lat, geo.lon, PARKER.lat, PARKER.lon) <= 35) return true;
  if(milesBetween(geo.lat, geo.lon, DENVER.lat, DENVER.lon) <= 40) return true;
  return /parker|denver|aurora|centennial|lone tree|castle rock|highlands ranch|lakewood|englewood|littleton/i.test(geo.label||'');
}
function corridorKind(fromGeo, toGeo){
  if(inOmahaMetro(fromGeo) && inDenverMetro(toGeo)) return 'west';
  if(inDenverMetro(fromGeo) && inOmahaMetro(toGeo)) return 'east';
  return '';
}

function curatedStops(kind){
  var list=trip.stops.filter(function(s){ return s.kind!=='end'; }).map(function(s){
    var copy={};
    Object.keys(s).forEach(function(k){ copy[k]=s[k]; });
    if(kind==='east') copy.miles = trip.totalMiles - s.miles;
    return copy;
  });
  list.sort(function(a,b){ return a.miles-b.miles; });
  return list;
}
function pickCorridorStops(kind, count){
  var names=trip.stopPlans[count] || trip.stopPlans[2];
  var all=curatedStops(kind);
  var active=[], backup=[];
  all.forEach(function(s){
    if(names.indexOf(s.name)>=0) active.push(s);
    else backup.push(s);
  });
  active.sort(function(a,b){ return a.miles-b.miles; });
  return {active:active, backup:backup};
}
function destFor(kind, toAddr, toGeo, miles){
  if(kind==='west') return {name: toAddr || 'Parker', exit:'Destination', miles:miles, kind:'end', note:'Arrive at the ending address.', lat:(toGeo&&toGeo.lat)||PARKER.lat, lon:(toGeo&&toGeo.lon)||PARKER.lon};
  if(kind==='east') return {name: toAddr || 'Omaha', exit:'Destination', miles:miles, kind:'end', note:'Arrive at the ending address.', lat:(toGeo&&toGeo.lat)||OMAHA.lat, lon:(toGeo&&toGeo.lon)||OMAHA.lon};
  return {name: toAddr || 'Destination', exit:'Destination', miles:miles, kind:'end', note:'Arrive at the ending address.', lat:toGeo.lat, lon:toGeo.lon};
}
function weatherForCorridor(kind, miles){
  var places=trip.weather.map(function(p){
    var copy={};
    Object.keys(p).forEach(function(k){ copy[k]=p[k]; });
    if(kind==='east') copy.miles = trip.totalMiles - p.miles;
    return copy;
  });
  places.sort(function(a,b){ return a.miles-b.miles; });
  if(miles && miles!==trip.totalMiles){
    places.forEach(function(p){ p.miles = p.miles * (miles/trip.totalMiles); });
  }
  return places;
}
function fuelFills(stops, miles){
  var fills=[{miles:0, gal:trip.fuel.tank}];
  var tank=trip.fuel.tank, mpg=selectedMpg()||trip.fuel.mpg, gal=tank, last=0;
  stops.forEach(function(s){
    gal -= (s.miles-last)/mpg;
    last=s.miles;
    if(s.fuel){
      fills.push({miles:s.miles, gal:Math.max(0, gal)});
      gal=tank;
      fills.push({miles:s.miles, gal:tank});
    }
  });
  gal -= (miles-last)/mpg;
  fills.push({miles:miles, gal:Math.max(0, gal)});
  return fills;
}
function mapsFor(fromAddr, toAddr, kind, stops){
  stops = (stops || []).filter(function(s){ return s && isFinite(s.lat) && isFinite(s.lon); });
  if(!stops.length && kind==='west' && isDefaultPair(fromAddr, toAddr)) return {apple:trip.routeApple, google:trip.routeGoogle};
  var appleVia = stops.map(function(s){ return s.lat+','+s.lon; }).join('+to:');
  var googleVia = stops.map(function(s){ return s.lat+','+s.lon; }).join('|');
  var apple='https://maps.apple.com/?saddr='+encodeURIComponent(fromAddr)+'&daddr='+(appleVia?appleVia+'+to:':'')+encodeURIComponent(toAddr)+'&dirflg=d';
  var google='https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(fromAddr)+'&destination='+encodeURIComponent(toAddr)+(googleVia?'&waypoints='+encodeURIComponent(googleVia):'')+'&travelmode=driving';
  if(!stops.length && kind==='west'){
    apple='https://maps.apple.com/?saddr='+encodeURIComponent(fromAddr)+'&daddr=41.1186,-102.0830+to:39.8191,-104.7411+to:'+encodeURIComponent(toAddr)+'&dirflg=d';
    google='https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(fromAddr)+'&destination='+encodeURIComponent(toAddr)+'&waypoints=41.1186%2C-102.0830%7C39.8191%2C-104.7411&travelmode=driving';
  }
  return {apple:apple, google:google};
}

function buildDefaultPlan(kind, count, fromAddr, toAddr, fromGeo, toGeo, miles, driveMinutes){
  kind = kind || 'west';
  count = clampStops(count);
  miles = miles || trip.totalMiles;
  driveMinutes = driveMinutes || (miles / trip.cruiseMph * 60);
  var picked=pickCorridorStops(kind, count);
  var dest=destFor(kind, toAddr, toGeo, miles);
  var startZone=tzForLon((fromGeo&&fromGeo.lon) || (kind==='east'?PARKER.lon:OMAHA.lon));
  var maps=mapsFor(fromAddr, toAddr, kind, picked.active);
  var built={
    fromAddr: fromAddr, toAddr: toAddr,
    fromGeo: fromGeo || (kind==='east'?PARKER:OMAHA),
    toGeo: toGeo || (kind==='east'?OMAHA:PARKER),
    corridor: kind,
    miles: miles,
    driveMinutes: driveMinutes,
    baseDriveMinutes: driveMinutes,
    startTag: startZone.tag,
    startTz: startZone.tz,
    destTag: tzForLon(dest.lon).tag,
    destTz: tzForLon(dest.lon).tz,
    activeStops: picked.active,
    backupStops: picked.backup,
    destStop: dest,
    weather: weatherForCorridor(kind, miles),
    fills: fuelFills(picked.active, miles),
    routeApple: maps.apple,
    routeGoogle: maps.google,
    showCorridorFeeds: true
  };
  applyVehicleDriveTime(built);
  return built;
}

function routeMiles(coords){
  var total=0;
  for(var i=1;i<(coords||[]).length;i++){
    total += milesBetween(coords[i-1][1], coords[i-1][0], coords[i][1], coords[i][0]);
  }
  return total;
}
function progressOnRoute(lat, lon, coords){
  if(!coords || coords.length<2) return 0;
  var best=Infinity, bestMi=0, walked=0;
  for(var i=1;i<coords.length;i++){
    var a=coords[i-1], b=coords[i];
    var seg=milesBetween(a[1], a[0], b[1], b[0]) || 0.0001;
    var dlat=b[1]-a[1], dlon=b[0]-a[0];
    var t=((lat-a[1])*dlat + (lon-a[0])*dlon) / ((dlat*dlat+dlon*dlon)||1);
    t=Math.max(0, Math.min(1, t));
    var plat=a[1]+dlat*t, plon=a[0]+dlon*t;
    var d=milesBetween(lat, lon, plat, plon);
    if(d<best){ best=d; bestMi=walked+seg*t; }
    walked += seg;
  }
  return bestMi;
}
function specialAsStop(s, miles){
  return {
    id: s.id, name: s.name, query: s.query, lat: s.lat, lon: s.lon,
    special: true, kind: 'special', miles: miles,
    exit: 'About mile '+Math.round(miles),
    note: s.note || 'Food stop added to this trip.'
  };
}
function corridorGuessMiles(stop, kind, total){
  var westMiles = trip.totalMiles * Math.max(0, Math.min(1, (OMAHA.lon - stop.lon) / (OMAHA.lon - PARKER.lon)));
  var miles = kind==='east' ? (trip.totalMiles - westMiles) : westMiles;
  if(total && total!==trip.totalMiles) miles = miles * (total / trip.totalMiles);
  return miles;
}
function orderSpecials(kind){
  var list=state.specialStops.slice();
  list.forEach(function(s){
    if(plan && plan.routeCoords && plan.routeCoords.length) s._mi=progressOnRoute(s.lat, s.lon, plan.routeCoords);
    else if(plan && plan.corridor) s._mi=corridorGuessMiles(s, plan.corridor, plan.miles);
    else s._mi=milesBetween((plan&&plan.fromGeo&&plan.fromGeo.lat)||OMAHA.lat, (plan&&plan.fromGeo&&plan.fromGeo.lon)||OMAHA.lon, s.lat, s.lon);
  });
  list.sort(function(a,b){ return a._mi-b._mi; });
  return list;
}
function applySpecialStopsToPlan(routed){
  if(!plan) return;
  var coords=(routed && routed.coords) || plan.routeCoords || [];
  if(routed){
    plan.miles=routed.miles;
    plan.baseDriveMinutes=routed.minutes;
    plan.driveMinutes=routed.minutes;
    plan.routeCoords=coords;
    if(plan.destStop) plan.destStop.miles=routed.miles;
  }
  var regular=activeStops().filter(function(s){ return !s.special; }).map(function(s){
    var copy={};
    Object.keys(s).forEach(function(k){ copy[k]=s[k]; });
    if(coords.length>1) copy.miles=progressOnRoute(copy.lat, copy.lon, coords);
    return copy;
  });
  var specials=state.specialStops.map(function(s){
    var mi = coords.length>1 ? progressOnRoute(s.lat, s.lon, coords) : corridorGuessMiles(s, plan.corridor, plan.miles);
    return specialAsStop(s, mi);
  });
  plan.activeStops=regular.concat(specials).sort(function(a,b){ return a.miles-b.miles; });
  plan.fills=fuelFills(plan.activeStops, plan.miles);
  var maps=mapsFor(plan.fromAddr, plan.toAddr, plan.corridor, plan.activeStops);
  plan.routeApple=maps.apple;
  plan.routeGoogle=maps.google;
  applyVehicleDriveTime();
}
function routeThroughSpecials(fromGeo, toGeo){
  var ordered=orderSpecials(plan && plan.corridor);
  var points=[fromGeo].concat(ordered).concat([toGeo]);
  var path=points.map(function(p){ return p.lon+','+p.lat; }).join(';');
  var url='https://router.project-osrm.org/route/v1/driving/'+path+'?overview=simplified&geometries=geojson';
  return getJSON(url, 20000).then(function(j){
    if(!j || j.code!=='Ok' || !j.routes || !j.routes[0]) throw new Error('No driving route found');
    var r=j.routes[0];
    return {miles: r.distance/1609.344, minutes: r.duration/60, coords: (r.geometry && r.geometry.coordinates) || []};
  });
}
function syncSpecialStops(opts){
  opts=opts||{};
  if(!state.specialStops.length){
    renderSpecialControls();
    return Promise.resolve();
  }
  var fromGeo=plan.fromGeo, toGeo=plan.toGeo;
  setRouteStatus('Routing through food stops…');
  return routeThroughSpecials(fromGeo, toGeo).then(function(routed){
    applySpecialStopsToPlan(routed);
    persistPlan();
    renderSpecialControls();
    renderPlannerViews();
    setRouteStatus(state.specialStops.length+' food stop'+(state.specialStops.length===1?'':'s')+' added in route order.');
    if(opts.reloadLive) return refreshAll(true);
  }).catch(function(e){
    applySpecialStopsToPlan(null);
    persistPlan();
    renderSpecialControls();
    renderPlannerViews();
    setRouteStatus('Food stops were added, but the router could not refresh distance ('+String(e.message||e)+').', true);
  });
}

function pointAlong(coords, frac){
  if(!coords || !coords.length) return null;
  if(coords.length===1) return {lon:coords[0][0], lat:coords[0][1]};
  var dist=[0], i;
  for(i=1;i<coords.length;i++){
    dist[i]=dist[i-1]+milesBetween(coords[i-1][1], coords[i-1][0], coords[i][1], coords[i][0]);
  }
  var target=dist[dist.length-1]*frac;
  for(i=1;i<coords.length;i++){
    if(dist[i]>=target){
      var span=dist[i]-dist[i-1] || 1;
      var t=(target-dist[i-1])/span;
      return {lon: coords[i-1][0] + (coords[i][0]-coords[i-1][0])*t, lat: coords[i-1][1] + (coords[i][1]-coords[i-1][1])*t};
    }
  }
  var last=coords[coords.length-1];
  return {lon:last[0], lat:last[1]};
}
function sampleWeather(fromGeo, toGeo, coords, miles){
  var fracs=[0, 0.25, 0.5, 0.75, 1];
  return fracs.map(function(f, i){
    var pt = (i===0) ? fromGeo : (i===fracs.length-1) ? toGeo : (pointAlong(coords, f) || fromGeo);
    var zone=tzForLon(pt.lon);
    return {name: i===0 ? 'Start' : (i===fracs.length-1 ? 'End' : ('Mile '+Math.round(miles*f))), lat:pt.lat, lon:pt.lon, miles: miles*f, tz: zone.tag};
  });
}
function generatedStops(coords, miles, count){
  var out=[];
  for(var i=1;i<=count;i++){
    var frac=i/(count+1);
    var pt=pointAlong(coords, frac) || {lat:0, lon:0};
    out.push({
      name: 'Stop '+i,
      exit: 'About mile '+Math.round(miles*frac),
      miles: miles*frac,
      kind: 'main',
      generated: true,
      note: 'Evenly spaced break. Search nearby for gas and a dog park before you leave the highway.',
      lat: pt.lat, lon: pt.lon, fuel: 'Fuel'
    });
  }
  return out;
}

function geocode(q){
  var url='https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&addressdetails=1&q='+encodeURIComponent(q);
  return getJSON(url, 15000, 'application/json').then(function(rows){
    if(!rows || !rows.length) throw new Error('No match for "'+q+'"');
    return {lat:+rows[0].lat, lon:+rows[0].lon, label: rows[0].display_name || q};
  }).catch(function(){
    return getJSON('https://photon.komoot.io/api/?limit=1&q='+encodeURIComponent(q), 15000).then(function(j){
      var f=j && j.features && j.features[0];
      var c=f && f.geometry && f.geometry.coordinates;
      if(!c) throw new Error('No match for "'+q+'"');
      var p=f.properties||{};
      return {lat:+c[1], lon:+c[0], label:[p.name, p.city, p.state].filter(Boolean).join(', ') || q};
    });
  }).catch(function(){
    return getJSON('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&countryCode=US&count=1&language=en&format=json', 15000).then(function(j){
      var r=j && j.results && j.results[0];
      if(!r) throw new Error('No match for "'+q+'"');
      return {lat:r.latitude, lon:r.longitude, label:[r.name, r.admin1, r.country_code].filter(Boolean).join(', ')};
    });
  });
}
function routeOSRM(a, b){
  var url='https://router.project-osrm.org/route/v1/driving/'+a.lon+','+a.lat+';'+b.lon+','+b.lat+'?overview=simplified&geometries=geojson';
  return getJSON(url, 20000).then(function(j){
    if(!j || j.code!=='Ok' || !j.routes || !j.routes[0]) throw new Error('No driving route found');
    var r=j.routes[0];
    return {miles: r.distance/1609.344, minutes: r.duration/60, coords: (r.geometry && r.geometry.coordinates) || []};
  });
}

function viaToken(s){
  return s.name+'@'+Number(s.lat).toFixed(5)+','+Number(s.lon).toFixed(5);
}
function parseVia(raw){
  raw=normAddr(raw);
  if(!raw) return null;
  var preset=RUNZA_PRESETS.filter(function(p){ return p.name.toLowerCase()===raw.toLowerCase() || p.query.toLowerCase()===raw.toLowerCase(); })[0];
  if(preset) return {id:preset.id, name:preset.name, query:preset.query, lat:preset.lat, lon:preset.lon, note:preset.note};
  var m=raw.match(/^(.*)@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  if(m) return {id:'via-'+m[2]+'-'+m[3], name:normAddr(m[1])||raw, query:normAddr(m[1])||raw, lat:+m[2], lon:+m[3], note:'Food stop added to this trip.'};
  return {id:'via-'+raw.toLowerCase(), name:raw, query:raw, pending:true};
}
function normHome(v){ return String(v||'').replace(/\s+/g,' ').trim(); }
function loadHome(){
  try{ return normHome(localStorage.getItem('home-base')||''); }catch(e){ return ''; }
}
function saveHome(v){
  v=normHome(v);
  try{
    if(v) localStorage.setItem('home-base', v);
    else localStorage.removeItem('home-base');
  }catch(e){}
  if($('home-base') && $('home-base').value!==v) $('home-base').value=v;
  return v;
}
function applyHomeParam(){
  var fromUrl=normHome(params.get('home'));
  if(fromUrl) saveHome(fromUrl);
  var home=loadHome();
  if($('home-base')) $('home-base').value=home;
  return home;
}
function useHome(which){
  var home=saveHome($('home-base') ? $('home-base').value : '') || loadHome();
  if(!home){
    setRouteStatus('Set a home base first.', true);
    if($('home-base')) $('home-base').focus();
    return;
  }
  if(which==='from') $('from-addr').value=home;
  else $('to-addr').value=home;
  function go(){
    if(state.routing){ setTimeout(go, 200); return; }
    updateRoute({reloadLive:true});
  }
  go();
}
function sharedSettings(){
  try{ return JSON.parse(localStorage.getItem('rv-shared-settings')||'{}')||{}; }catch(e){ return {}; }
}
function saveSharedSettings(){
  try{
    localStorage.setItem('rv-shared-settings', JSON.stringify({
      vehicle: state.vehicle,
      mpgRv: state.mpgRv,
      cruiseRv: state.cruiseRv,
      rigLength: state.rigLength || '40',
      combinedLength: state.combinedLength || '',
      rigHeight: state.rigHeight || ''
    }));
  }catch(e){}
}
function applySharedSettings(){
  var shared=sharedSettings();
  if(shared.vehicle==='sierra' || shared.vehicle==='yukon' || shared.vehicle==='rv') state.vehicle=shared.vehicle;
  if(shared.mpgRv!=null && shared.mpgRv!=='') state.mpgRv=clampMpg(shared.mpgRv, state.mpgRv);
  if(shared.cruiseRv!=null && shared.cruiseRv!=='') state.cruiseRv=clampAssumption(shared.cruiseRv, state.cruiseRv, 30, 70);
  if(shared.rigLength) state.rigLength=String(shared.rigLength);
  if(shared.combinedLength!=null) state.combinedLength=String(shared.combinedLength||'');
  if(shared.rigHeight!=null) state.rigHeight=String(shared.rigHeight||'');
}
function rvPlannerHref(){
  var q=new URLSearchParams();
  q.set('from', state.fromAddr);
  q.set('to', state.toAddr);
  q.set('vehicle', 'rv');
  var stops=[];
  activeStops().forEach(function(s){ if(s && s.name && stops.indexOf(s.name)<0) stops.push(s.name); });
  state.specialStops.forEach(function(s){ if(s && s.name && stops.indexOf(s.name)<0) stops.push(s.name); });
  if(stops.length) q.set('via', stops.join('; '));
  return '../rv-planner/?'+q.toString();
}
function persistPlan(){
  try{
    localStorage.setItem('roadtrip-plan-'+trip.id, JSON.stringify({from:state.fromAddr, to:state.toAddr, stops:state.stopCount, special:state.specialStops, vehicle:state.vehicle, cruiseNormal:state.cruiseNormal, cruiseRv:state.cruiseRv, windWarnMph:state.windWarnMph, mpgSierra:state.mpgSierra, mpgYukon:state.mpgYukon, mpgRv:state.mpgRv, mpgBoat:state.mpgBoat, boatTow:state.boatTow, fuelType:state.fuelType, fuelTouched:state.fuelTouched, tankGal:state.tankGal, rigHeight:state.rigHeight, rigLength:state.rigLength, combinedLength:state.combinedLength, fuelPrice:state.fuelPrice}));
  }catch(e){}
  saveSharedSettings();
  var rvLink=$('plan-rv-trip');
  if(rvLink) rvLink.href=rvPlannerHref();
  var q=new URLSearchParams();
  var tripParam=params.get('trip');
  if(tripParam) q.set('trip', tripParam);
  q.set('from', state.fromAddr);
  q.set('to', state.toAddr);
  q.set('stops', String(state.stopCount));
  q.set('vehicle', state.vehicle);
  q.set('fuel', state.fuelType);
  state.specialStops.forEach(function(s){ q.append('via', viaToken(s)); });
  if(!RV_PAGE) history.replaceState(null, '', location.pathname+'?'+q.toString());
}
function renderSpecialControls(){
  var chips=$('special-chips');
  if(chips){
    chips.innerHTML=state.specialStops.map(function(s){
      return '<span class="pill">'+esc(s.name)+'<button type="button" data-remove-special="'+esc(s.id)+'" aria-label="Remove '+esc(s.name)+'">×</button></span>';
    }).join('');
  }
  var runza=$('runza-chips');
  if(runza){
    var show=plan && plan.corridor;
    runza.hidden=!show;
    if(show){
      runza.innerHTML=RUNZA_PRESETS.map(function(p){
        var on=state.specialStops.some(function(s){ return s.id===p.id; });
        return '<button type="button" class="chip" data-runza="'+esc(p.id)+'" aria-pressed="'+(on?'true':'false')+'">'+esc(p.name)+'</button>';
      }).join('');
    }
  }
}
function fillPlannerInputs(){
  $('from-addr').value=state.fromAddr;
  $('to-addr').value=state.toAddr;
  renderStopChips();
  renderSpecialControls();
}
function setSpecialStatus(msg){
  var el=$('special-status');
  if(!msg){ el.hidden=true; el.textContent=''; return; }
  el.hidden=false;
  el.textContent=msg;
}
function addSpecialStop(stop){
  if(!stop || !isFinite(stop.lat) || !isFinite(stop.lon)) return Promise.resolve();
  if(state.specialStops.some(function(s){ return s.id===stop.id || (Math.abs(s.lat-stop.lat)<0.0003 && Math.abs(s.lon-stop.lon)<0.0003); })){
    setSpecialStatus('That food stop is already on the trip.');
    return Promise.resolve();
  }
  state.specialStops.push(stop);
  setSpecialStatus('');
  $('special-input').value='';
  return syncSpecialStops({reloadLive:false});
}
function foodParkingNote(lat, lon){
  var d=0.01;
  var bbox=(lat-d)+','+(lon-d)+','+(lat+d)+','+(lon+d);
  var q='[out:json][timeout:20];(node["amenity"="parking"]('+bbox+');way["amenity"="parking"]('+bbox+');node["amenity"~"restaurant|cafe|fast_food"]('+bbox+');way["amenity"~"restaurant|cafe|fast_food"]('+bbox+'););out center tags;';
  var body='data='+encodeURIComponent(q);
  return fetch('https://maps.mail.ru/osm/tools/overpass/api/interpreter',{method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:body})
    .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(j){
      var rv=false, truck=false, any=false;
      (j.elements||[]).forEach(function(el){
        var t=el.tags||{};
        any=true;
        if(t.hgv==='yes' || t.caravan==='yes' || t.rv==='yes' || /truck|rv|trailer/i.test((t.name||'')+' '+(t.parking||''))) {
          if(t.hgv==='yes' || /truck/i.test(t.name||'')) truck=true;
          if(t.caravan==='yes' || t.rv==='yes' || /rv|trailer/i.test((t.name||'')+' '+(t.parking||''))) rv=true;
        }
      });
      if(rv || truck) return (rv?'RV parking tagged nearby. ':'')+(truck?'Truck parking tagged nearby.':'');
      if(any) return 'Nearby parking tags do not confirm RV or truck parking.';
      return 'RV or truck parking Unknown.';
    }).catch(function(){ return 'RV or truck parking Unknown.'; });
}
function addTypedSpecial(){
  var q=normAddr($('special-input').value);
  if(!q){ setSpecialStatus('Type a restaurant, coffee shop, diner, or food-stop address first.'); return; }
  var preset=RUNZA_PRESETS.filter(function(p){ return p.name.toLowerCase()===q.toLowerCase() || p.query.toLowerCase()===q.toLowerCase(); })[0];
  if(preset){ addSpecialStop({id:preset.id, name:preset.name, query:preset.query, lat:preset.lat, lon:preset.lon, note:preset.note}); return; }
  setSpecialStatus('Looking up that place…');
  $('add-special').disabled=true;
  geocode(q).then(function(geo){
    if(!RV_PAGE) return addSpecialStop({id:'custom-'+Date.now(), name:q, query:q, lat:geo.lat, lon:geo.lon, note:geo.label || 'Food stop added to this trip.'});
    return foodParkingNote(geo.lat, geo.lon).then(function(park){
      return addSpecialStop({id:'custom-'+Date.now(), name:q, query:q, lat:geo.lat, lon:geo.lon, note:(geo.label || 'Food stop added to this trip.')+' '+park});
    });
  }).catch(function(e){
    setSpecialStatus(String(e.message||e)+'. Try a clearer place name or address.');
  }).then(function(){ $('add-special').disabled=false; });
}
function removeSpecial(id){
  state.specialStops=state.specialStops.filter(function(s){ return s.id!==id; });
  persistPlan();
  return updateRoute({reloadLive:false});
}
function copyTripLink(){
  persistPlan();
  var url=location.href;
  function done(){
    var el=$('copy-status');
    el.hidden=false;
    setTimeout(function(){ el.hidden=true; }, 1600);
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(url).then(done).catch(function(){ window.prompt('Copy this trip link', url); done(); });
  }else{
    window.prompt('Copy this trip link', url);
    done();
  }
}

function applyCorridorPlan(kind, fromGeo, toGeo, miles, driveMinutes){
  plan=buildDefaultPlan(kind, state.stopCount, state.fromAddr, state.toAddr, fromGeo, toGeo, miles, driveMinutes);
}
function applyCustomPlan(fromGeo, toGeo, routed){
  var stops=generatedStops(routed.coords, routed.miles, state.stopCount);
  var dest=destFor('', state.toAddr, toGeo, routed.miles);
  var startZone=tzForLon(fromGeo.lon);
  plan={
    fromAddr: state.fromAddr, toAddr: state.toAddr,
    fromGeo: fromGeo, toGeo: toGeo,
    corridor: '',
    miles: routed.miles,
    driveMinutes: routed.minutes,
    baseDriveMinutes: routed.minutes,
    startTag: startZone.tag, startTz: startZone.tz,
    destTag: tzForLon(toGeo.lon).tag, destTz: tzForLon(toGeo.lon).tz,
    activeStops: stops, backupStops: [], destStop: dest,
    weather: sampleWeather(fromGeo, toGeo, routed.coords, routed.miles),
    fills: fuelFills(stops, routed.miles),
    routeApple: mapsFor(state.fromAddr, state.toAddr, '', stops).apple,
    routeGoogle: mapsFor(state.fromAddr, state.toAddr, '', stops).google,
    routeCoords: routed.coords,
    showCorridorFeeds: false
  };
  applyVehicleDriveTime();
}

function setRouteStatus(msg, isErr){
  var el=$('route-status');
  el.textContent=msg;
  el.className='small '+(isErr?'err':'muted');
}

function updateRoute(opts){
  opts=opts||{};
  if(state.routing) return Promise.resolve();
  state.fromAddr=normAddr($('from-addr').value) || loadHome() || DEFAULT_FROM;
  state.toAddr=normAddr($('to-addr').value) || DEFAULT_TO;
  persistPlan();
  fillPlannerInputs();

  if(isDefaultPair(state.fromAddr, state.toAddr)){
    applyCorridorPlan('west');
    setRouteStatus('Using the curated Omaha, NE to Parker, CO corridor.');
    renderPlannerViews();
    return syncSpecialStops({reloadLive:opts.reloadLive}).then(function(){
      if(!state.specialStops.length && opts.reloadLive) return refreshAll(true);
    });
  }
  if(isReverseDefault(state.fromAddr, state.toAddr)){
    applyCorridorPlan('east');
    setRouteStatus('Using the curated Parker, CO to Omaha, NE corridor.');
    renderPlannerViews();
    return syncSpecialStops({reloadLive:opts.reloadLive}).then(function(){
      if(!state.specialStops.length && opts.reloadLive) return refreshAll(true);
    });
  }

  state.routing=true;
  $('update-route').disabled=true;
  setRouteStatus('Looking up addresses and the driving route…');
  return geocode(state.fromAddr).then(function(fromGeo){
    return wait(1100).then(function(){ return geocode(state.toAddr); }).then(function(toGeo){
      setRouteStatus('Computing the driving route…');
      return routeOSRM(fromGeo, toGeo).then(function(routed){
        var kind=corridorKind(fromGeo, toGeo);
        if(kind){
          applyCorridorPlan(kind, fromGeo, toGeo, routed.miles, routed.minutes);
          setRouteStatus('Route updated. Start is in the Omaha metro and end is in the Parker/Denver metro, so the curated corridor stops, cameras, and 511 feeds stay on.');
        }else{
          applyCustomPlan(fromGeo, toGeo, routed);
          setRouteStatus('Route updated to '+Math.round(routed.miles)+' miles. Stops are spaced along this drive, with map searches for gas and dog parks.');
        }
        renderPlannerViews();
        return syncSpecialStops({reloadLive:true}).then(function(){
          if(!state.specialStops.length) return refreshAll(true);
        });
      });
    });
  }).catch(function(e){
    var msg=String(e && e.message || e);
    if(/abort/i.test(msg)) msg='The address or routing service took too long. Try again in a moment.';
    setRouteStatus(msg+'. The previous route is still shown.', true);
  }).then(function(){
    state.routing=false;
    $('update-route').disabled=false;
  });
}

function loadPlace(p){
  var out={name:p.name, ok:false, err:null, temp:null, wind:null, gust:null, chill:null, sky:'', hourly:[], alerts:[]};
  return nwsGet(NWS+'/points/'+p.lat.toFixed(4)+','+p.lon.toFixed(4)).then(function(pt){
    var props=pt.properties||{};
    return Promise.all([
      nwsGet(props.forecastHourly).then(function(j){
        var periods=((j.properties||{}).periods)||[];
        out.hourly=periods.slice(0,8).map(function(h){
          return {t:h.startTime, temp:h.temperature, wind:h.windSpeed, dir:h.windDirection, sky:h.shortForecast};
        });
        if(periods[0]){
          out.temp=periods[0].temperature;
          out.wind=parseWindMph(periods[0].windSpeed);
          out.sky=periods[0].shortForecast||'';
        }
      }),
      nwsGet(props.forecastGridData).then(function(j){
        var g=j.properties||{}, now=new Date();
        out.gust=unitToMph(g.windGust, gridValueAt(g.windGust, now));
        out.chill=unitToF(g.windChill, gridValueAt(g.windChill, now));
        if(out.temp==null) out.temp=unitToF(g.temperature, gridValueAt(g.temperature, now));
      }).catch(function(){}),
      nwsGet(NWS+'/alerts/active?point='+p.lat.toFixed(4)+','+p.lon.toFixed(4)).then(function(j){
        out.alerts=j.features||[];
      }).catch(function(){}),
      p.station ? nwsGet(NWS+'/stations/'+p.station+'/observations/latest').then(function(j){
        var o=j.properties||{};
        var tc=o.temperature&&o.temperature.value;
        var gc=o.windGust&&o.windGust.value;
        var wc=o.windChill&&o.windChill.value;
        var ws=o.windSpeed&&o.windSpeed.value;
        if(tc!=null) out.temp=cToF(tc);
        if(gc!=null) out.gust=kmhToMph(gc);
        if(wc!=null) out.chill=cToF(wc);
        if(ws!=null && out.wind==null) out.wind=kmhToMph(ws);
        if(o.textDescription) out.sky=o.textDescription;
        out.obs=true;
      }).catch(function(){}) : Promise.resolve()
    ]).then(function(){ out.ok=out.temp!=null||!!out.sky; return out; });
  }).catch(function(e){ out.err=String(e.message||e); return out; });
}

function loadWeather(){
  var dest=plan.toGeo;
  return Promise.all([
    pool(plan.weather, 3, loadPlace),
    getJSON('https://api.open-meteo.com/v1/forecast?latitude='+dest.lat+'&longitude='+dest.lon+'&daily=sunset&timezone=auto&forecast_days=3', 15000)
      .then(function(j){ return {ok:true, days:(j.daily&&j.daily.time)||[], sunsets:(j.daily&&j.daily.sunset)||[], tz:j.timezone||plan.destTz}; })
      .catch(function(e){ return {ok:false, err:String(e.message||e), days:[], sunsets:[]}; })
  ]).then(function(r){
    state.weather={places:r[0], sunset:r[1]};
    state.sunset=r[1];
  });
}

function ndotQuery(bbox, zoom, slug){
  var input={north:bbox.north, south:bbox.south, east:bbox.east, west:bbox.west, zoom:zoom, layerSlugs:[slug]};
  var url=NDOT_GQL+'?query='+encodeURIComponent(NDOT_EV_Q)+'&variables='+encodeURIComponent(JSON.stringify({input:input}));
  return getJSON(url, 20000).then(function(j){
    if(j.errors) throw new Error((j.errors[0]&&j.errors[0].message)||'GraphQL error');
    var q=(j.data&&j.data.mapFeaturesQuery)||{};
    if(q.error&&q.error.message) throw new Error(q.error.message);
    return (q.mapFeatures||[]).filter(function(f){ return f && f.__typename!=='Cluster'; });
  });
}
function parseNdot(features, slug){
  var events=[];
  (features||[]).forEach(function(f,i){
    var title=clipTxt(f.title||f.tooltip||'', 160);
    if(!corridorNe(title)) return;
    var parsed=htmlText(f.description||'');
    var typ=parsed.typ||slug;
    var detail=parsed.phrases.length?parsed.phrases.join('. '):parsed.text;
    var box=bboxCenter(f.bbox);
    events.push({
      id:f.uri||('ne-'+slug+'-'+i), area:'ne', kind:eventKind(typ, title),
      title:title||'Road report', detail:clipTxt(detail||f.tooltip||'', 280),
      source:'Nebraska 511', lat:box?box.lat:null, lon:box?box.lon:null
    });
  });
  return events;
}
function ndotWinterQuery(){
  var input={north:trip.ndotBBox.north, south:trip.ndotBBox.south, east:trip.ndotBBox.east, west:trip.ndotBBox.west, zoom:8, layerSlugs:['winterDriving']};
  var url=NDOT_GQL+'?query='+encodeURIComponent(NDOT_WINTER_Q)+'&variables='+encodeURIComponent(JSON.stringify({input:input}));
  return getJSON(url, 20000).then(function(j){
    if(j.errors) throw new Error((j.errors[0]&&j.errors[0].message)||'GraphQL error');
    var q=(j.data&&j.data.mapFeaturesQuery)||{};
    if(q.error&&q.error.message) throw new Error(q.error.message);
    return (q.mapFeatures||[]).filter(function(f){ return f && f.__typename!=='Cluster'; });
  });
}
function parseNeConditions(features){
  var out=[];
  (features||[]).forEach(function(f,i){
    var title=String(f.title||'');
    if(!corridorNe(title)) return;
    var parsed=htmlText(f.description||'');
    var detail=parsed.phrases.length?parsed.phrases.join('. '):parsed.text;
    var paths=neRoadPaths(f);
    var tone=conditionTone(detail||title);
    out.push({
      id:f.uri||('ne-cond-'+i), area:'ne', name:title||'I-80',
      detail:clipTxt(detail||'Nebraska 511 reported a road-surface condition.', 280),
      tone:tone, paths:paths, source:'Nebraska 511', updated:null
    });
  });
  return out;
}
function loadNdot(){
  var winter=ndotWinterQuery().then(function(f){ return {ok:true, events:parseNdot(f,'winterDriving'), conditions:parseNeConditions(f)}; }, function(e){ return {ok:false, err:String(e.message||e), events:[], conditions:[]}; });
  var tiles=[];
  trip.ndotTiles.forEach(function(bb){
    ['roadReports','roadClosures','constructionReports'].forEach(function(slug){
      tiles.push(ndotQuery(bb, 12, slug).then(function(f){ return {ok:true, events:parseNdot(f, slug)}; }, function(e){ return {ok:false, err:String(e.message||e), events:[]}; }));
    });
  });
  var cams=getJSON('https://giscat.ne.gov/dot/rest/services/HighwayCamerasDOT/MapServer/0/query?where=1%3D1&outFields=name,city,route,location,Status,PhotoURL&f=json&outSR=4326&inSR=4326&geometry='+trip.ndotBBox.west+','+trip.ndotBBox.south+','+trip.ndotBBox.east+','+trip.ndotBBox.north+'&geometryType=esriGeometryEnvelope&spatialRel=esriSpatialRelIntersects', 20000)
    .then(function(j){ return {ok:true, features:j.features||[]}; }, function(e){ return {ok:false, err:String(e.message||e), features:[]}; });
  return Promise.all([winter, cams].concat(tiles)).then(function(parts){
    var evOk=parts[0].ok || parts.slice(2).some(function(p){ return p.ok; });
    var events=parts[0].events.slice();
    parts.slice(2).forEach(function(p){ events=events.concat(p.events); });
    var seen={}, dedup=[];
    events.forEach(function(e){
      var k=(e.area||'')+'|'+(e.kind||'')+'|'+(e.title||'');
      if(seen[k]) return;
      seen[k]=1; dedup.push(e);
    });
    return {ok:evOk, err:evOk?null:(parts[0].err||'Nebraska 511 unavailable'), events:dedup, conditions:parts[0].conditions||[], condOk:!!parts[0].ok, camOk:parts[1].ok, camErr:parts[1].err||null, camFeatures:parts[1].features};
  });
}
function loadCotrip(){
  var classes=['winterDriving','roadClosures','roadReports','chainLaws','roadWork'];
  var jobs=classes.map(function(c){
    return getJSON(COTRIP_API+'/events/map-features?eventClassifications='+c, 45000).then(function(j){ return {ok:true, cls:c, features:(j&&j.features)||[]}; }, function(e){ return {ok:false, cls:c, err:String(e.message||e), features:[]}; });
  });
  jobs.push(getJSON(COTRIP_API+'/cameras/map-features', 30000).then(function(j){ return {ok:true, cls:'cameras', features:(j&&j.features)||[]}; }, function(e){ return {ok:false, cls:'cameras', err:String(e.message||e), features:[]}; }));
  return Promise.all(jobs).then(function(parts){
    var evOk=parts.slice(0,-1).some(function(p){ return p.ok; });
    var events=[];
    var conditions=[];
    parts.slice(0,-1).forEach(function(p){
      if(!p.ok) return;
      (p.features||[]).forEach(function(f,i){
        var pr=f.properties||{};
        if(pr.active===false) return;
        var parsed=htmlText(pr.description||'');
        if(parsed.typ==='wazeReports'||parsed.typ==='truckersReports') return;
        var title=clipTxt(String(pr.tooltip||pr.title||'').replace(/<[^>]+>/g,' '), 160);
        var route=pr.route||(((pr.eventReport||{}).location||{}).routeDesignator)||'';
        if(!corridorCo(route, title)) return;
        var detail=parsed.phrases.length?parsed.phrases.join('. '):parsed.text;
        var pt=featurePoint(f);
        var paths=coRoadPaths(f.geometry);
        events.push({
          id:pr.id||('co-'+p.cls+'-'+i), area:'co', kind:eventKind(parsed.typ||p.cls, title),
          title:title||(route||'Road report'), detail:clipTxt(detail, 280),
          updated:pr.updated, source:'CDOT COtrip', route:route,
          lat:pt?pt.lat:null, lon:pt?pt.lon:null, paths:paths
        });
        if(p.cls==='winterDriving' && (/I-?76/i.test(route) || /E-?470/i.test(route))){
          var seg=(String(pr.description||'').match(/data-test-desc-segments='([^']*)'/)||[])[1]||route;
          conditions.push({
            id:pr.id||('co-cond-'+i), area:'co', name:(route||'Colorado')+' · '+seg,
            detail:clipTxt(detail||title, 280), tone:conditionTone(detail||title),
            paths:paths, source:'CDOT COtrip', updated:pr.updated, route:route, segment:seg
          });
        }
      });
    });
    var seen={}, dedup=[];
    events.forEach(function(e){
      var k=(e.area||'')+'|'+(e.kind||'')+'|'+(e.title||'');
      if(seen[k]) return;
      seen[k]=1; dedup.push(e);
    });
    var cams=parts[parts.length-1];
    return {ok:evOk, err:evOk?null:'COtrip unavailable', events:dedup, conditions:conditions, condOk:parts.some(function(p){ return p.cls==='winterDriving' && p.ok; }), camOk:!!cams.ok, camErr:cams.err||null, camFeatures:cams.features||[]};
  });
}

function resolveCameras(ne, co){
  var resolved=trip.cameras.map(function(c){
    var url=c.fallback;
    if(c.area==='ne' && ne && ne.camOk){
      var fallbackHit=false, alt=null;
      (ne.camFeatures||[]).forEach(function(f){
        var a=f.attributes||{};
        var photo=(a.PhotoURL||'').trim();
        if(!photo) return;
        if(photo===c.fallback){ fallbackHit=true; return; }
        var route=String(a.route||'').replace(/^0+/,'');
        var blob=((a.location||'')+' '+(a.city||'')+' '+(a.name||''));
        if(route==='80' && c.match.test(blob) && !alt) alt=photo;
      });
      if(!fallbackHit && alt) url=alt;
    }
    if(c.area==='co' && co && co.camOk){
      var fallbackHitCo=false, altCo=null;
      (co.camFeatures||[]).forEach(function(f){
        var p=f.properties||{};
        var still=stillFromViews(p.views);
        if(!still) return;
        if(still===c.fallback){ fallbackHitCo=true; return; }
        var route=String(p.route||'').toUpperCase();
        var name=String(p.name||'')+' '+(p.tooltip||'');
        if(route.indexOf('I-76')<0 && route.indexOf('I76')<0) return;
        if(/creek|snowmass|glenwood/i.test(name)) return;
        if(c.match.test(name) && !altCo) altCo=still;
      });
      if(!fallbackHitCo && altCo) url=altCo;
    }
    var ll=cameraPoint(c, url, ne, co);
    return {label:c.label, detail:c.detail, url:url, live:url, lat:ll?ll.lat:null, lon:ll?ll.lon:null};
  });
  if(plan && plan.corridor==='east') resolved=resolved.slice().reverse();
  state.cameras=resolved;
}

function ndotSignQuery(){
  var input={north:trip.ndotBBox.north, south:trip.ndotBBox.south, east:trip.ndotBBox.east, west:trip.ndotBBox.west, zoom:8, layerSlugs:['electronicSigns']};
  var url=NDOT_GQL+'?query='+encodeURIComponent(NDOT_SIGN_Q)+'&variables='+encodeURIComponent(JSON.stringify({input:input}));
  return getJSON(url, 20000).then(function(j){
    if(j.errors) throw new Error((j.errors[0]&&j.errors[0].message)||'GraphQL error');
    var q=(j.data&&j.data.mapFeaturesQuery)||{};
    if(q.error&&q.error.message) throw new Error(q.error.message);
    return (q.mapFeatures||[]).filter(function(f){ return f && f.__typename==='Sign'; });
  });
}
function signMessageFromTooltip(tooltip, title){
  var tip=String(tooltip||'').trim();
  var name=String(title||'').trim();
  if(name && tip.indexOf(name)===0) tip=tip.slice(name.length).replace(/^:\s*/, '');
  return tip;
}
function parseNeSigns(features){
  var out=[];
  (features||[]).forEach(function(f,i){
    var title=String(f.title||'');
    if(!corridorNe(title)) return;
    var lines=[], img='';
    (f.views||[]).forEach(function(v){
      if(v && v.imageUrl && !img) img=v.imageUrl;
      (v && v.textLines || []).forEach(function(line){ if(line) lines.push(String(line)); });
    });
    if(!lines.length){
      var msg=signMessageFromTooltip(f.tooltip, title);
      if(msg) lines=msg.split(/\s{2,}|\n/).filter(Boolean);
    }
    var box=bboxCenter(f.bbox);
    var blank=!img && !lines.length;
    out.push({
      id:f.uri||('ne-sign-'+i), area:'ne', source:'Nebraska 511',
      name:title||'Nebraska highway sign', img:img, lines:lines, blank:blank,
      status:f.signStatus||'', lat:box?box.lat:null, lon:box?box.lon:null
    });
  });
  return out;
}
function loadNeSigns(){
  return ndotSignQuery().then(function(f){ return {ok:true, signs:parseNeSigns(f)}; }, function(e){ return {ok:false, err:String(e.message||e), signs:[]}; });
}
function corridorSignCo(route, name){
  var r=String(route||'').toUpperCase().replace(/\s+/g,'');
  var n=String(name||'').toUpperCase();
  if((/I-?76/.test(r) && r.indexOf('BUS')<0) || /E-?470/.test(r)) return true;
  return /E-?470/.test(n);
}
function parseCoSigns(features){
  var out=[];
  (features||[]).forEach(function(f,i){
    var p=f.properties||{};
    var route=p.route||((p.location||{}).routeId)||'';
    var name=p.name||p.tooltip||'';
    if(!corridorSignCo(route, name)) return;
    var imgs=[];
    (p.pages||[]).forEach(function(pg){ (pg.lines||[]).forEach(function(l){ if(/^https?:/i.test(l)) imgs.push(l); }); });
    if(!imgs.length) return;
    var pt=featurePoint(f);
    out.push({
      id:p.id||('co-sign-'+i), area:'co', source:'CDOT COtrip',
      name:name||route||'CDOT highway sign', route:route, img:imgs[0], lines:[], blank:false,
      updated:p.updated, status:p.status||'', lat:pt?pt.lat:null, lon:pt?pt.lon:null
    });
  });
  out.sort(function(a,b){ return String(a.name).localeCompare(String(b.name)); });
  return out;
}
function loadCoSigns(){
  return getJSON(COTRIP_API+'/signs/map-features', 30000).then(function(j){
    return {ok:true, signs:parseCoSigns((j&&j.features)||[])};
  }, function(e){ return {ok:false, err:String(e.message||e), signs:[]}; });
}

function loadRoads(){
  if(!plan.showCorridorFeeds){
    state.roads={ne:{ok:true, events:[], signsOk:true, signs:[], conditions:[], condOk:true}, co:{ok:true, events:[], signsOk:true, signs:[], conditions:[], condOk:true}, skipped:true};
    return Promise.resolve();
  }
  return Promise.all([
    loadNdot().catch(function(e){ return {ok:false, err:String(e.message||e), events:[], camOk:false, camFeatures:[]}; }),
    loadCotrip().catch(function(e){ return {ok:false, err:String(e.message||e), events:[], camOk:false, camFeatures:[]}; }),
    loadNeSigns(),
    loadCoSigns()
  ]).then(function(r){
    r[0].signsOk=r[2].ok; r[0].signsErr=r[2].err||null; r[0].signs=r[2].signs||[];
    r[1].signsOk=r[3].ok; r[1].signsErr=r[3].err||null; r[1].signs=r[3].signs||[];
    state.roads={ne:r[0], co:r[1]};
    resolveCameras(r[0], r[1]);
  });
}

function sunsetMinutes(){
  var s=state.sunset;
  var tag=plan.destTag || 'MT';
  if(!s || !s.ok || !s.sunsets.length) return {mins:16*60+40, label:'about 4:40 PM '+tag, live:false};
  var now=new Date();
  var dep=currentDep();
  var arrive=arrivalAt(dep, plan.miles);
  if(plan.startTag==='CT' && plan.destTag==='MT') arrive -= 60;
  var dayIdx=0;
  var localHour=Number(new Intl.DateTimeFormat('en-US',{timeZone:plan.startTz, hour:'numeric', hour12:false}).format(now));
  if(localHour>=14) dayIdx=Math.min(1, s.sunsets.length-1);
  if(arrive>=24*60) dayIdx=Math.min(dayIdx+1, s.sunsets.length-1);
  var iso=s.sunsets[dayIdx]||s.sunsets[0];
  var hm=String(iso).slice(11,16).split(':');
  var mins=(+hm[0])*60+(+hm[1]);
  return {mins:mins, label:fmtClock(mins)+' '+tag, live:true, date:s.days[dayIdx]};
}

function renderStopChips(){
  $('stop-chips').innerHTML=[1,2,3,4,5].map(function(n){
    return '<button type="button" class="chip" data-stops="'+n+'" aria-pressed="'+(state.stopCount===n?'true':'false')+'">'+n+' stop'+(n===1?'':'s')+'</button>';
  }).join('');
}

function clampAssumption(n, fallback, min, max){
  n=Number(n);
  if(!isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}
function vehicleLabel(id){
  return {
    sierra:'2021 GMC Sierra 3500HD AT4 Duramax',
    yukon:'2022 GMC Yukon AT4 6.2L',
    rv:'Pulling with RV: Keystone Fuzion 379 fifth wheel'
  }[id]||'2021 GMC Sierra 3500HD AT4 Duramax';
}
function clampMpg(n, fallback){
  if(n==='' || n==null) return fallback;
  n=Number(n);
  if(!isFinite(n)) return fallback;
  return Math.max(4, Math.min(40, Math.round(n*10)/10));
}
function selectedMpg(){
  if(state.vehicle==='yukon') return state.mpgYukon;
  if(state.vehicle==='rv') return state.boatTow ? (state.mpgBoat===''?null:state.mpgBoat) : state.mpgRv;
  return state.mpgSierra;
}
function tripGallons(){
  var mpg=selectedMpg();
  if(!plan || !mpg) return null;
  return plan.miles / mpg;
}
function applyVehicleDriveTime(target){
  target=target||plan;
  if(!target) return;
  if(target.baseDriveMinutes==null) target.baseDriveMinutes=target.driveMinutes;
  var mph=state.vehicle==='rv' ? state.cruiseRv : state.cruiseNormal;
  target.driveMinutes=target.miles / Math.max(mph, 1) * 60;
}
function renderVehicleControls(){
  var chips=$('vehicle-chips');
  if(!chips) return;
  chips.innerHTML=[
    ['sierra','2021 GMC Sierra 3500HD AT4 Duramax', state.mpgSierra],
    ['yukon','2022 GMC Yukon AT4 6.2L', state.mpgYukon],
    ['rv','Pulling with RV: Keystone Fuzion 379 fifth wheel', state.boatTow ? (state.mpgBoat||'MPG needed') : state.mpgRv]
  ].map(function(v){
    return '<button type="button" class="chip" data-vehicle="'+v[0]+'" aria-pressed="'+(state.vehicle===v[0]?'true':'false')+'">'+esc(v[1])+'<span class="mpg">'+esc(v[2])+(typeof v[2]==='number'?' MPG':'')+'</span></button>';
  }).join('');
  var gal=tripGallons();
  $('vehicle-assumptions').innerHTML=
    '<div><label for="mpg-sierra">Sierra MPG assumption</label><input id="mpg-sierra" type="text" inputmode="decimal" value="'+esc(state.mpgSierra)+'"></div>'+
    '<div><label for="mpg-yukon">Yukon MPG assumption</label><input id="mpg-yukon" type="text" inputmode="decimal" value="'+esc(state.mpgYukon)+'"></div>'+
    '<div><label for="mpg-rv">Fuzion towing MPG assumption</label><input id="mpg-rv" type="text" inputmode="decimal" value="'+esc(state.mpgRv)+'"></div>'+
    '<div><label for="mpg-boat">Boat towing MPG, if towing a boat</label><input id="mpg-boat" type="text" inputmode="decimal" value="'+esc(state.mpgBoat)+'" placeholder="Enter MPG"></div>'+
    '<div><label for="cruise-normal">Sierra / Yukon cruise assumption (mph)</label><input id="cruise-normal" type="text" inputmode="decimal" value="'+esc(state.cruiseNormal)+'"></div>'+
    '<div><label for="cruise-rv">Towing cruise assumption (mph)</label><input id="cruise-rv" type="text" inputmode="decimal" value="'+esc(state.cruiseRv)+'"></div>'+
    '<div><label for="wind-warn">Towing crosswind warning gust (mph)</label><input id="wind-warn" type="text" inputmode="decimal" value="'+esc(state.windWarnMph)+'"></div>'+
    '<div><label for="rig-length">Fuzion trailer length (ft)</label><input id="rig-length" type="text" inputmode="decimal" value="'+esc(state.rigLength||'40')+'"></div>'+
    '<div><label for="combined-length">Combined truck and trailer length (ft)</label><input id="combined-length" type="text" inputmode="decimal" value="'+esc(state.combinedLength||'')+'" placeholder="Leave blank if unknown"></div>'+
    '<div><label for="rig-height-plan">Rig height (ft)</label><input id="rig-height-plan" type="text" inputmode="decimal" value="'+esc(state.rigHeight||'')+'" placeholder="Enter measured height"></div>'+
    '<p class="mpg-note" style="grid-column:1/-1">Estimated fuel for this trip: <b style="color:var(--tx)">'+(gal==null?'enter an MPG assumption':gal.toFixed(1)+' gal')+'</b>'+(gal==null?'':' ('+Math.round(plan.miles)+' mi ÷ '+esc(selectedMpg())+' MPG)')+'. This is distance divided by the editable MPG assumption.</p>'+
    '<p class="mpg-note" style="grid-column:1/-1">Sierra: 13.9 MPG average from Fuelly, 40 owners and about 1.49 million miles. Heavy-duty pickups have no EPA rating. <a href="https://www.fuelly.com/car/gmc/sierra_3500_hd/2021" target="_blank" rel="noopener noreferrer">Fuelly 2021 Sierra 3500 HD</a>. The Sierra is a 6.6L Duramax diesel.</p>'+
    '<p class="mpg-note" style="grid-column:1/-1">Yukon: EPA 14 city / 19 highway / 16 combined MPG for the 2022 AT4 6.2L 4WD. Premium gas is recommended. The picker starts from the 16 combined figure. <a href="https://www.fueleconomy.gov/feg/noframes/44982.shtml" target="_blank" rel="noopener noreferrer">EPA fuel economy</a>.</p>'+
    '<p class="mpg-note" style="grid-column:1/-1"><label style="display:flex;gap:8px;align-items:center"><input id="boat-tow" type="checkbox"'+(state.boatTow?' checked':'')+'> Towing a boat instead of the Fuzion</label></p>'+
    '<p class="mpg-note" style="grid-column:1/-1">Pulling with RV: Keystone Fuzion 379, a 2021 fifth-wheel toy hauler about 14,000 lb empty and heavier loaded, towed by the 2021 Sierra 3500HD AT4 Duramax. The 40 ft trailer length is an editable planning default. Published listings put the 2021 Fuzion 379 at 39 ft 6 in. Combined truck-and-trailer length is longer than the trailer alone. Enter it for road and parking length checks, or leave it blank. If it is blank, those checks use the trailer length and say so. Rig height stays blank until you enter a measured height. Default towing MPG is 9, an editable owner-reported estimate for fifth-wheel towing. Duramax owners towing 15,000 to 16,800 lb campers report about 9 to 10 MPG at 65 mph and about 7.5 to 8 MPG at 70 mph. <a href="https://www.duramaxforum.com/threads/fuel-economy-gmc-sierra-denali-3500hd-towing.1010414/" target="_blank" rel="noopener noreferrer">Duramax Forum towing reports</a>. Boat towing MPG is unknown, so that field stays blank until you enter it. No Yukon towing MPG is assumed.</p>'+
    '<p class="small muted" style="grid-column:1/-1;margin:0">MPG, cruise speed, and the gust threshold are editable planning assumptions, not measured results for this trip. Sierra and Yukon share the normal cruise assumption. Pulling with RV uses the slower towing cruise assumption for drive time and ETAs.</p>';
  renderRvWarning();
}
function signWindHits(){
  var hits=[];
  if(!state.roads) return hits;
  var signs=(state.roads.ne.signs||[]).concat(state.roads.co.signs||[]);
  signs.forEach(function(s){
    var text=((s.lines||[]).join(' ') + ' ' + (s.name||'')).toLowerCase();
    if(/wind|gust|high.?profile|crosswind|blow/.test(text)) hits.push(s);
  });
  return hits;
}
function renderRvWarning(){
  var box=$('rv-warning');
  if(!box) return;
  if(state.vehicle!=='rv'){ box.hidden=true; box.innerHTML=''; return; }
  box.hidden=false;
  var items=[];
  var places=(state.weather&&state.weather.places)||[];
  if(!state.weather) items.push('Waiting for the live wind forecast along the route.');
  else{
    places.forEach(function(p){
      if(p.ok && p.gust!=null && p.gust>=state.windWarnMph) items.push(p.name+' gusts '+p.gust+' mph, at or above the '+state.windWarnMph+' mph crosswind assumption.');
    });
    if(!places.some(function(p){ return p.ok; })) items.push('The wind forecast did not load, so the crosswind check is incomplete.');
  }
  signWindHits().forEach(function(s){
    var msg=(s.lines&&s.lines.length)?s.lines.join(' '):(s.name||'Highway sign');
    items.push('Highway sign: '+msg);
  });
  var windy=items.some(function(t){ return /gusts/.test(t); });
  box.className='rv-warn'+(windy?' bad':'');
  box.innerHTML='<b>Keystone Fuzion 379 · high-profile and crosswind check</b>'+
    '<div class="small">This fifth-wheel toy hauler is tall and catches crosswind more than the truck alone. This check uses the live route gust forecast and current highway-sign messages. It is a planning warning, not a road closure.</div>'+
    (items.length?'<ul>'+items.map(function(t){ return '<li>'+esc(t)+'</li>'; }).join('')+'</ul>':'<div class="small" style="margin-top:6px">No route gust is at or above the '+esc(state.windWarnMph)+' mph assumption, and no current corridor sign message mentions wind or high-profile vehicles.</div>');
}
function renderChrome(){
  document.title='roadtrip';
  if($('trip-title')) $('trip-title').textContent=RV_PAGE?'RV planner':'roadtrip';
  if($('trip-tag')) $('trip-tag').textContent=plan.fromAddr+' → '+plan.toAddr+' · '+vehicleLabel(state.vehicle)+' · '+trip.tag;
  var driveH=plan.driveMinutes/60;
  var mains=activeStops().length;
  var door=driveH + totalDwell()/60;
  var mph=state.vehicle==='rv'?state.cruiseRv:state.cruiseNormal;
  $('metrics').innerHTML=
    '<div class="metric"><b>'+Math.round(plan.miles)+' mi</b><span>'+esc(plan.fromAddr)+' to '+esc(plan.toAddr)+'</span></div>'+
    '<div class="metric"><b>'+driveH.toFixed(1)+' hr</b><span>Driving</span><small>Assumption: '+mph+' mph, no stops</small></div>'+
    '<div class="metric"><b>'+door.toFixed(1)+' hr</b><span>Door to door</span><small>With '+mains+' stop'+(mains===1?'':'s')+'</small></div>';
  $('route-maps').innerHTML=
    '<a class="btn" id="apple-route" href="'+esc(plan.routeApple)+'" target="_blank" rel="noopener">Apple Maps route</a>'+
    '<a class="btn" id="google-route" href="'+esc(plan.routeGoogle)+'" target="_blank" rel="noopener">Google Maps route</a>';
  var fillStops=activeStops().filter(function(s){ return s.fuel; });
  var notes=['Leave with a full tank.'];
  fillStops.forEach(function(s){ notes.push((s.fuel||'Fuel')+' at '+s.name+', about '+Math.round(s.miles)+' miles in.'); });
  notes.push('Keep the gauge above a quarter tank, especially where services are farther apart.');
  var gal=tripGallons();
  $('fuel').innerHTML='<p>Estimated fuel for this trip is '+(gal==null?'unavailable':gal.toFixed(1)+' gallons')+', from '+Math.round(plan.miles)+' miles divided by the editable '+esc(selectedMpg())+' MPG assumption for '+esc(vehicleLabel(state.vehicle))+'. The diagram still uses the existing 24-gallon planning illustration.</p><ul class="fuel-list">'+
    notes.map(function(n){ return '<li>'+esc(n)+'</li>'; }).join('')+'</ul>';
  $('toll').innerHTML='<p>'+trip.tollHtml+'</p>';
  $('toll-sec').hidden=!plan.showCorridorFeeds;
  $('roads-sec').hidden=!plan.showCorridorFeeds;
  $('signs-sec').hidden=!plan.showCorridorFeeds;
  $('cams-sec').hidden=!plan.showCorridorFeeds;
  $('sources').innerHTML='Live data from the <a href="https://www.weather.gov/" target="_blank" rel="noopener">National Weather Service</a>, <a href="https://www.511.nebraska.gov/" target="_blank" rel="noopener">Nebraska 511</a>, and <a href="https://www.cotrip.org/" target="_blank" rel="noopener">COtrip</a>. Address lookup uses OpenStreetMap Nominatim, with Photon and Open-Meteo as fallbacks. Driving distance uses the public OSRM router. Camera stills are official NDOT and CDOT images. Highway signs come from the same 511 feeds. Sunset uses Open-Meteo. If a feed is unavailable, the page says so and keeps the official map links. Confirm conditions before you drive.';
  var chips=['6:00','7:00','8:00','9:00','10:00'].map(function(v){
    var lab=(+v.split(':')[0])+' AM';
    return '<button type="button" class="chip" data-dep="'+v+'" aria-pressed="'+(state.depChoice===v && !state.depCustom?'true':'false')+'">'+lab+'</button>';
  }).join('');
  $('dep-chips').innerHTML=chips;
  renderStopChips();
}

function stopCard(s, backup){
  var links;
  if(s.generated){
    links='<div class="links">'+
      '<a class="btn" href="'+esc(appleSearch('gas station', s.lat, s.lon))+'" target="_blank" rel="noopener">Apple gas</a>'+
      '<a class="btn" href="'+esc(googleSearch('gas station', s.lat, s.lon))+'" target="_blank" rel="noopener">Google gas</a>'+
      '<a class="btn" href="'+esc(appleSearch('dog park', s.lat, s.lon))+'" target="_blank" rel="noopener">Apple dog park</a>'+
      '<a class="btn" href="'+esc(googleSearch('dog park', s.lat, s.lon))+'" target="_blank" rel="noopener">Google dog park</a></div>';
  }else{
    links='<div class="links"><a class="btn" href="'+esc(appleStop(s))+'" target="_blank" rel="noopener">Apple Maps</a>'+
      '<a class="btn" href="'+esc(googleStop(s))+'" target="_blank" rel="noopener">Google Maps</a></div>';
  }
  if(s.special){
    links='<div class="links"><a class="btn" href="'+esc(appleStop(s))+'" target="_blank" rel="noopener">Apple Maps</a>'+
      '<a class="btn" href="'+esc(googleStop(s))+'" target="_blank" rel="noopener">Google Maps</a>'+
      '<button type="button" class="btn" data-remove-special="'+esc(s.id)+'">Remove</button></div>';
  }
  return '<article class="stop'+(backup?' backup':'')+(s.special?' special':'')+'">'+
    '<div class="nm">'+esc(s.name)+(s.special?'<span class="badge">Food Stop</span>':'')+(backup?' · Optional / backup':'')+(s.fuel?' · '+esc(s.fuel):'')+'</div>'+
    '<div class="meta">'+esc(s.exit)+' · '+Math.round(s.miles)+' mi</div>'+
    '<p>'+esc(s.note)+'</p>'+links+'</article>';
}
function renderStops(){
  var html=activeStops().map(function(s){ return stopCard(s, false); }).join('');
  html+=stopCard(destStop(), false);
  if(backupStops().length){
    html+='<p class="small muted" style="margin:8px 0 0">Optional and backup stops from the curated list</p>';
    html+=backupStops().map(function(s){ return stopCard(s, true); }).join('');
  }
  $('stops').innerHTML=html;
}

function renderTiming(){
  var dep=currentDep();
  var dest=destStop();
  var arrive=arrivalAt(dep, plan.miles);
  var destLocal=arrive;
  if(plan.startTag==='CT' && plan.destTag==='MT') destLocal -= 60;
  if(plan.startTag==='MT' && plan.destTag==='CT') destLocal += 60;
  var sun=sunsetMinutes();
  var before=destLocal<=sun.mins;
  $('arrive-note').textContent='Leaving '+plan.fromAddr+' at '+fmtClock(dep)+' '+plan.startTag+', arrival is about '+fmtClock(destLocal)+' '+plan.destTag+'. '+
    (before ? 'That is before sunset at the destination, '+sun.label+(sun.live?'':' (estimate)')+'.' : 'That is after sunset at the destination, '+sun.label+(sun.live?'':' (estimate)')+', so the last stretch is in the dark.');
  var rows='<table class="eta"><thead><tr><th>Stop</th><th>Miles</th><th>Arrive</th></tr></thead><tbody>';
  rows+='<tr><td>Leave '+esc(plan.fromAddr)+'</td><td>0</td><td>'+fmtClock(dep)+' '+plan.startTag+'</td></tr>';
  activeStops().forEach(function(s){
    rows+='<tr><td>'+esc(s.name)+'</td><td>'+Math.round(s.miles)+'</td><td>'+esc(localArrival(dep,s))+'</td></tr>';
  });
  rows+='<tr><td>'+esc(dest.name)+'</td><td>'+Math.round(plan.miles)+'</td><td>'+esc(localArrival(dep, dest))+'</td></tr>';
  rows+='</tbody></table>';
  $('eta').innerHTML=rows;
  Array.prototype.forEach.call($('dep-chips').querySelectorAll('[data-dep]'), function(b){
    var on=b.getAttribute('data-dep')===state.depChoice && !state.depCustom;
    b.setAttribute('aria-pressed', on?'true':'false');
  });
}

function wxBandColor(place){
  if(!place || !place.ok) return '#3a4a66';
  if(snowy(place.sky)) return '#7fb3e6';
  if((place.gust||0)>=35) return '#f5b73b';
  return '#3ecf8e';
}
function renderDiagram(){
  var W=680, L=44, R=20, TOTAL=Math.max(plan.miles, 1);
  function x(mi){ return L+(mi/TOTAL)*(W-L-R); }
  var places=(state.weather&&state.weather.places)||[];
  var band='';
  var wx=plan.weather;
  for(var i=0;i<wx.length;i++){
    var a=wx[i], b=wx[i+1]||{miles:TOTAL};
    band+='<rect x="'+x(a.miles)+'" y="58" width="'+Math.max(2,x(b.miles)-x(a.miles))+'" height="22" fill="'+wxBandColor(places[i])+'" opacity="0.8"></rect>';
  }
  var tank=trip.fuel.tank, fuelTop=168, fuelBot=254;
  function fy(gal){ return fuelBot-(gal/tank)*(fuelBot-fuelTop); }
  var pts=plan.fills.map(function(f){ return x(f.miles)+','+fy(f.gal); }).join(' ');
  var dots='', labels='';
  backupStops().forEach(function(s){
    dots+='<circle cx="'+x(s.miles)+'" cy="104" r="4" fill="#0b1220" stroke="#7fb3e6" stroke-width="2"></circle>';
  });
  activeStops().forEach(function(s, i){
    var fill=s.special?'#f2c14e':'#7fb3e6';
    dots+='<circle cx="'+x(s.miles)+'" cy="104" r="'+(s.special?7:6)+'" fill="'+fill+'" stroke="'+fill+'" stroke-width="2"></circle>';
    var short=s.name.replace("Love's ",'').replace(' Rest Area','').replace('Petro ','').replace('Runza · ','');
    labels+='<text x="'+x(s.miles)+'" y="'+(i%2===0?90:128)+'" font-size="10" fill="'+(s.special?'#f2c14e':'#eef2f8')+'" text-anchor="middle">'+esc(short)+(s.special?' · Food':'')+'</text>';
  });
  var tickVals=[0];
  for(var t=100; t<TOTAL-20; t+=100) tickVals.push(t);
  tickVals.push(Math.round(TOTAL));
  var ticks=tickVals.map(function(mi){
    return '<line x1="'+x(mi)+'" y1="'+fuelBot+'" x2="'+x(mi)+'" y2="'+(fuelBot+4)+'" stroke="#93a0b8"></line><text x="'+x(mi)+'" y="'+(fuelBot+16)+'" font-size="10" fill="#93a0b8" text-anchor="middle">'+mi+'</text>';
  }).join('');
  var routeBits = plan.corridor ? (
    '<text x="'+x(TOTAL*0.32)+'" y="98" font-size="11" fill="#93a0b8" text-anchor="middle">I-80</text>'+
    '<text x="'+x(TOTAL*0.78)+'" y="98" font-size="11" fill="#93a0b8" text-anchor="middle">I-76</text>'+
    '<text x="'+x(TOTAL*0.97)+'" y="98" font-size="11" fill="#93a0b8" text-anchor="middle">E-470</text>'
  ) : '<text x="'+x(TOTAL/2)+'" y="98" font-size="11" fill="#93a0b8" text-anchor="middle">Driving route</text>';
  var tzLine='';
  if(plan.corridor){
    var tzMile = plan.corridor==='east' ? (TOTAL-trip.tzMile*(TOTAL/trip.totalMiles)) : trip.tzMile*(TOTAL/trip.totalMiles);
    tzLine='<line x1="'+x(tzMile)+'" y1="50" x2="'+x(tzMile)+'" y2="'+(fuelBot+6)+'" stroke="#eef2f8" stroke-dasharray="4 3"></line>'+
      '<text x="'+(x(tzMile)+5)+'" y="146" font-size="10" fill="#93a0b8">CT → MT</text>';
  }
  $('diagram').innerHTML='<svg class="diagram" viewBox="0 0 '+W+' 348" role="img" aria-label="Route diagram with stops, live weather band, and illustrated fuel level">'+
    '<text x="'+L+'" y="18" font-size="13" fill="#eef2f8" font-weight="600">'+esc(plan.fromAddr)+'</text>'+
    '<text x="'+(W-R)+'" y="18" font-size="13" fill="#eef2f8" font-weight="600" text-anchor="end">'+esc(plan.toAddr)+'</text>'+
    '<text x="'+L+'" y="44" font-size="11" fill="#93a0b8">Live weather along the road</text>'+
    band+
    '<line x1="'+x(0)+'" y1="104" x2="'+x(TOTAL)+'" y2="104" stroke="#eef2f8" stroke-width="3" stroke-linecap="round"></line>'+
    routeBits+tzLine+dots+labels+
    '<text x="'+L+'" y="'+(fuelTop-6)+'" font-size="11" fill="#93a0b8">Illustrated fuel level, 24 gal tank at '+esc(selectedMpg())+' mpg assumption</text>'+
    '<line x1="'+L+'" y1="'+fy(tank/4)+'" x2="'+(W-R)+'" y2="'+fy(tank/4)+'" stroke="#93a0b8" stroke-dasharray="3 3"></line>'+
    '<text x="'+(W-R)+'" y="'+(fy(tank/4)-4)+'" font-size="10" fill="#93a0b8" text-anchor="end">Quarter tank</text>'+
    '<polyline points="'+pts+'" fill="none" stroke="#7fb3e6" stroke-width="2.5" stroke-linejoin="round"></polyline>'+
    '<line x1="'+L+'" y1="'+fuelBot+'" x2="'+(W-R)+'" y2="'+fuelBot+'" stroke="#24314d"></line>'+
    ticks+
    '<text x="'+((L+W-R)/2)+'" y="'+(fuelBot+32)+'" font-size="10" fill="#93a0b8" text-anchor="middle">Miles from start</text>'+
    '</svg>';
}

function renderAlerts(){
  var places=(state.weather&&state.weather.places)||[];
  if(!state.weather){ $('alerts').innerHTML='<div class="muted small">Loading NWS alerts&hellip;</div>'; return; }
  var seen={}, alerts=[];
  places.forEach(function(p){
    (p.alerts||[]).forEach(function(f){
      var pr=f.properties||{};
      var id=pr.id||pr.event+'|'+(pr.areaDesc||'');
      if(seen[id]) return;
      seen[id]=1;
      alerts.push(pr);
    });
  });
  if(!alerts.length){
    $('alerts').innerHTML='<div class="alert ok"><b>No active NWS alerts on the route points right now</b><div class="d">Check official road maps before you drive.</div></div>';
    return;
  }
  $('alerts').innerHTML=alerts.map(function(a){
    var sev=String(a.severity||'').toLowerCase();
    var cls=(sev==='extreme'||sev==='severe')?'bad':'warn';
    var ends=a.ends||a.expires;
    var when=ends?(' Until '+fmtWhen(new Date(ends), plan.startTz, plan.startTag)+'.'):'';
    return '<div class="alert '+cls+'"><b>'+esc(a.event||'Alert')+'</b><div class="d">'+esc(a.headline||a.areaDesc||'')+esc(when)+' '+esc(clipTxt(a.description||'', 280))+'</div></div>';
  }).join('');
}

function hourlyStrip(place){
  if(!place || !place.hourly || !place.hourly.length) return '';
  return '<div class="lbl">'+esc(place.name)+' hourly</div><div class="hourly">'+place.hourly.map(function(h){
    var hh=h.t?fmtClock((+h.t.slice(11,13))*60 + (+h.t.slice(14,16))):'';
    var gust=parseWindMph(h.wind);
    return '<div class="hr"><span>'+esc(hh)+'</span><b>'+dash(h.temp,'°')+'</b><span class="'+(gust!=null && gust>=25?'hot':'')+'">'+esc(h.wind||'')+'</span></div>';
  }).join('')+'</div>';
}
function renderWeather(){
  if(!state.weather){ $('weather').innerHTML='<div class="muted small">Loading National Weather Service forecasts&hellip;</div>'; return; }
  var places=state.weather.places||[];
  var gusty=places.filter(function(p){ return p.ok && p.gust!=null; }).sort(function(a,b){ return (b.gust||0)-(a.gust||0); })[0];
  var cold=places.filter(function(p){ return p.ok && p.chill!=null; }).sort(function(a,b){ return (a.chill||99)-(b.chill||99); })[0];
  var html='';
  if(places.some(function(p){ return p.ok; })){
    html+='<div class="wx-wind">'+
      '<div class="'+(gusty && gusty.gust>=35?'hot':'')+'"><span>Strongest gust</span><b>'+(gusty?gusty.gust+' mph':'—')+'</b><span>'+esc(gusty?gusty.name:'')+'</span></div>'+
      '<div><span>Coldest wind chill</span><b>'+(cold?cold.chill+'°F':'—')+'</b><span>'+esc(cold?cold.name:'')+'</span></div>'+
      '<div><span>Route points</span><b>'+places.filter(function(p){ return p.ok; }).length+'</b><span>NWS live</span></div>'+
    '</div>';
  }
  html+='<table class="wx"><thead><tr><th>Place</th><th>Now</th><th>Wind / gusts</th><th>Wind chill</th><th>Sky</th></tr></thead><tbody>';
  var any=false;
  places.forEach(function(p){
    if(p.ok) any=true;
    html+='<tr><td>'+esc(p.name)+'</td><td>'+dash(p.temp,'°F')+'</td><td>'+
      (p.wind!=null||p.gust!=null ? ((p.wind!=null?p.wind+' mph':'—')+(p.gust!=null?' · gusts '+p.gust:'')) : '—')+
      '</td><td>'+dash(p.chill,'°F')+'</td><td>'+esc(p.sky|| (p.err? 'Unavailable':'—'))+'</td></tr>';
  });
  html+='</tbody></table>';
  var sun=sunsetMinutes();
  html+='<p class="small muted" style="margin:10px 0 0">Destination sunset '+esc(sun.label)+(sun.live?' from the live forecast':' (estimate, live sunset unavailable)')+'.</p>';
  html+=hourlyStrip(places[0]);
  if(places.length>1) html+=hourlyStrip(places[places.length-1]);
  if(!any) html='<p class="err">NWS weather could not be loaded in this browser. Open <a href="https://www.weather.gov/" target="_blank" rel="noopener">weather.gov</a> for the official forecast.</p>'+html;
  $('weather').innerHTML=html;
}

function renderIncidents(){
  var box=$('incidents');
  if(!plan.showCorridorFeeds){ box.innerHTML='<p class="muted">Nebraska 511 and COtrip corridor reports stay on for Omaha ↔ Parker trips.</p>'; return; }
  if(!state.roads){ box.innerHTML='<div class="muted small">Loading Nebraska 511 and COtrip&hellip;</div>'; return; }
  var ne=state.roads.ne, co=state.roads.co;
  var list=[];
  if(state.roadFilter!=='co') list=list.concat(ne.events||[]);
  if(state.roadFilter!=='ne') list=list.concat(co.events||[]);
  var html='';
  if(!ne.ok) html+='<p class="err">Nebraska 511 could not be loaded'+(ne.err?' ('+esc(ne.err)+')':'')+'. Open the official map instead of assuming conditions.</p>';
  if(!co.ok) html+='<p class="err">COtrip could not be loaded'+(co.err?' ('+esc(co.err)+')':'')+'. Open the official map instead of assuming conditions.</p>';
  state.incidentView=list;
  if(!list.length && (ne.ok||co.ok)){
    html+='<p class="muted">No corridor incidents or road-surface reports in this filter right now.</p>';
  }else{
    list.forEach(function(e, i){
      var canJump=isFinite(e.lat)&&isFinite(e.lon);
      html+='<'+(canJump?'button type="button"':'div')+' class="ev '+esc(e.kind)+(canJump?' jumpable':'')+'"'+(canJump?' data-ev="'+i+'"':'')+'><div class="k">'+esc(kindLabel(e.kind))+' · '+esc(e.source)+'</div><div class="t">'+esc(e.title)+'</div>'+
        (e.detail && e.detail.toLowerCase()!==e.title.toLowerCase()?'<div class="d">'+esc(e.detail)+'</div>':'')+'</'+(canJump?'button':'div')+'>';
    });
  }
  html+='<p class="foot">Live maps: <a href="https://www.511.nebraska.gov/" target="_blank" rel="noopener">Nebraska 511</a> and <a href="https://www.cotrip.org/" target="_blank" rel="noopener">COtrip</a>.</p>';
  box.innerHTML=html;
}

function bust(url){
  if(!url) return url;
  return url+(url.indexOf('?')>=0?'&':'?')+'cb='+Date.now();
}
function signCard(s){
  var body='';
  if(s.img){
    body='<a href="'+esc(s.img)+'" target="_blank" rel="noopener"><img loading="lazy" referrerpolicy="no-referrer" src="'+esc(bust(s.img))+'" alt="'+esc(s.source+' sign: '+s.name)+'"></a>';
  }else if(s.lines && s.lines.length){
    body='<div class="led" role="img" aria-label="'+esc(s.name+': '+s.lines.join(' '))+'">'+s.lines.map(function(line){ return '<div>'+esc(line)+'</div>'; }).join('')+'</div>';
  }else{
    body='<div class="led" role="img" aria-label="'+esc(s.name+' is not displaying a message')+'"><div>No message posted</div></div>';
  }
  var updated='';
  if(s.updated){
    var when=new Date(s.updated);
    if(!isNaN(when.getTime())) updated=' · updated '+fmtWhen(when, plan.startTz, plan.startTag);
  }
  return '<figure class="sign" style="margin:0">'+body+'<figcaption>'+esc(s.name)+' · '+esc(s.source)+esc(updated)+'</figcaption></figure>';
}
function renderSigns(){
  var box=$('signs');
  if(!box) return;
  if(!plan.showCorridorFeeds){ box.innerHTML='<p class="muted">Live highway signs stay on for Omaha ↔ Parker trips.</p>'; return; }
  if(!state.roads){ box.innerHTML='<div class="muted small">Loading Nebraska 511 and COtrip highway signs&hellip;</div>'; return; }
  var ne=state.roads.ne, co=state.roads.co;
  var html='';
  if(state.signFilter!=='co'){
    html+='<div class="lbl">I-80 Nebraska</div>';
    if(!ne.signsOk) html+='<p class="err">Nebraska 511 highway signs could not be loaded'+(ne.signsErr?' ('+esc(ne.signsErr)+')':'')+'. Open the official map instead of assuming the boards are blank.</p>';
    else if(!(ne.signs||[]).length) html+='<p class="muted">No active I-80 message signs in the Nebraska 511 feed right now.</p>';
    else html+='<div class="signs">'+(ne.signs||[]).map(signCard).join('')+'</div>';
  }
  if(state.signFilter!=='ne'){
    html+='<div class="lbl">I-76 and E-470 Colorado</div>';
    if(!co.signsOk) html+='<p class="err">COtrip highway signs could not be loaded'+(co.signsErr?' ('+esc(co.signsErr)+')':'')+'. Open the official map instead of assuming the boards are blank.</p>';
    else if(!(co.signs||[]).length) html+='<p class="muted">No active I-76 or E-470 message signs in the COtrip feed right now.</p>';
    else html+='<div class="signs">'+(co.signs||[]).map(signCard).join('')+'</div>';
  }
  html+='<div class="lbl">Wyoming</div>';
  html+='<p class="muted">WYDOT highway sign messages are not available from a public keyless feed on this page. Check the official <a href="https://map.wyoroad.info/" target="_blank" rel="noopener">WYDOT 511 map</a> before driving in Wyoming. No Wyoming sign text was invented.</p>';
  html+='<p class="foot">Official maps: <a href="https://www.511.nebraska.gov/" target="_blank" rel="noopener">Nebraska 511</a>, <a href="https://www.cotrip.org/" target="_blank" rel="noopener">COtrip</a>, and <a href="https://map.wyoroad.info/" target="_blank" rel="noopener">WYDOT 511</a>.</p>';
  box.innerHTML=html;
}
function renderCameras(){
  if(!plan.showCorridorFeeds){ $('cameras').innerHTML=''; return; }
  $('cameras').innerHTML=state.cameras.map(function(c,i){
    var src=bust(c.url);
    return '<figure class="cam" data-cam="'+i+'" style="margin:0"><img decoding="async" referrerpolicy="no-referrer" src="'+esc(src)+'" alt="'+esc(c.label+' · '+c.detail)+'">'+
      '<figcaption>'+esc(c.label)+' · '+esc(c.detail)+'</figcaption></figure>';
  }).join('');
}
function renderRadar(){
  $('radar').innerHTML=trip.radar.map(function(r){
    var src='https://radar.weather.gov/ridge/standard/'+r.id+'_loop.gif?cb='+Date.now();
    return '<figure class="cam" style="margin:0"><a href="'+esc(r.href)+'" target="_blank" rel="noopener"><img referrerpolicy="no-referrer" src="'+esc(src)+'" alt="'+esc(r.name+' animated loop')+'"></a><figcaption>'+esc(r.name)+' · live NWS loop</figcaption></figure>';
  }).join('');
  $('radar-links').innerHTML=
    '<a class="btn" href="'+esc(trip.windy)+'" target="_blank" rel="noopener">Windy corridor gusts</a>'+
    '<a class="btn" href="../?loc=omaha">Parker Weather, Omaha</a>'+
    '<a class="btn" href="../">Parker Weather, Parker</a>'+
    trip.radar.map(function(r){ return '<a class="btn" href="'+esc(r.href)+'" target="_blank" rel="noopener">'+esc(r.name)+'</a>'; }).join('');
}

function checkKey(){ return 'roadtrip-checklist-'+trip.id; }
function loadChecks(){
  try{ return JSON.parse(localStorage.getItem(checkKey())||'{}')||{}; }catch(e){ return {}; }
}
function renderChecklist(){
  var saved=loadChecks();
  $('checklist').innerHTML=trip.checklist.map(function(item){
    var on=!!saved[item.id];
    return '<label class="'+(on?'done':'')+'"><input type="checkbox" data-check="'+esc(item.id)+'"'+(on?' checked':'')+'><span>'+esc(item.text)+'</span></label>';
  }).join('');
  var tow=$('tow-checklist');
  if(!tow) return;
  var show=state.vehicle==='rv';
  tow.hidden=!show;
  if(!show) return;
  var items=[
    {id:'kingpin', text:'Kingpin seated and jaws locked, with a pull test.'},
    {id:'hitch-pin', text:'Hitch handle and safety pin in place.'},
    {id:'breakaway', text:'Breakaway cable attached.'},
    {id:'seven-pin', text:'7-pin cord connected.'},
    {id:'tailgate', text:'Tailgate cleared.'},
    {id:'landing-gear', text:'Landing gear fully raised.'},
    {id:'lights', text:'Running lights, brake lights, and turn signals checked.'},
    {id:'brakes', text:'Trailer brakes and brake controller checked.'},
    {id:'tires', text:'Truck and trailer tire pressure checked, including the spare.'}
  ];
  tow.innerHTML='<p class="small muted" style="margin:8px 0">Fifth-wheel checks for the Keystone Fuzion 379. Saved on this device.</p>'+items.map(function(item){
    var on=!!saved[item.id];
    return '<label class="'+(on?'done':'')+'"><input type="checkbox" data-check="'+esc(item.id)+'"'+(on?' checked':'')+'><span>'+esc(item.text)+'</span></label>';
  }).join('');
}
function parseIncline(v){
  var m=String(v||'').match(/(-?\d+(?:\.\d+)?)\s*%/);
  return m?Math.abs(+m[1]):null;
}
function heightFeet(v){
  var s=String(v||'').trim().toLowerCase();
  var m=s.match(/(\d+(?:\.\d+)?)\s*(m|meter|meters|ft|feet|')?/);
  if(!m) return null;
  var n=+m[1];
  if(m[2]==='m' || m[2]==='meter' || m[2]==='meters') return n*3.28084;
  if(!m[2] && n<10) return n*3.28084;
  return n;
}
function renderRigHeight(){
  var box=$('rig-height-box');
  if(!box) return;
  box.innerHTML='<div><label for="rig-height">Rig height (feet)</label><input id="rig-height" type="text" inputmode="decimal" value="'+esc(state.rigHeight||'')+'" placeholder="Enter measured height"></div>'+
    '<p class="mpg-note">The Fuzion is a tall fifth wheel. Enter the measured rig height before using clearance warnings. No height is assumed. Third-party listings mention about 13 ft 4 in, but that is not a confirmed Keystone spec, so the field stays blank.</p>';
}
function lengthFitNote(maxlength){
  var combined=Number(state.combinedLength);
  var trailer=Number(state.rigLength||40);
  var need=isFinite(combined) && state.combinedLength!=='' ? combined : trailer;
  var basis=isFinite(combined) && state.combinedLength!=='' ? 'combined length' : 'trailer length, because combined length is blank';
  var have=Number(String(maxlength||'').replace(/[^\d.]/g,''));
  if(!maxlength || !isFinite(have)) return 'Length fit Unknown. Checked against '+need+' ft '+basis+'.';
  return (have>=need?'Fits':'Too short')+' a tagged '+have+' ft limit, checked against '+need+' ft '+basis+'.';
}
function placeName(tags, fallback){
  tags=tags||{};
  return tags.name||tags.brand||fallback;
}
function renderCorridorPlaces(){
  var places=state.places||[];
  var grade=$('grade-body'), wind=$('wind-restrict-body'), rv=$('rv-services-body'), clear=$('clearance-body');
  var tow=state.vehicle==='rv';
  ['grade-sec','wind-restrict-sec','clearance-sec'].forEach(function(id){
    var el=$(id); if(el) el.classList.toggle('tow-hot', tow);
  });
  if(grade){
    var chains=((state.roads&&state.roads.co&&state.roads.co.events)||[]).filter(function(e){ return e.kind==='chain'; });
    var grades=places.filter(function(p){ return p.kind==='grade'; });
    var ramps=places.filter(function(p){ return p.kind==='ramp'; });
    var html='';
    if(!state.roads) html+='<p class="muted small">Chain-law status is still loading.</p>';
    else if(!state.roads.co.ok) html+='<p class="err">COtrip chain-law status could not be loaded.</p>';
    else if(!chains.length) html+='<p class="muted small">COtrip has no active traction or chain law on the I-76 / E-470 corridor right now.</p>';
    else html+=chains.map(function(e){ return '<div class="ev chain"><div class="k">Chain / traction · COtrip</div><div class="t">'+esc(e.title)+'</div>'+(e.detail?'<div class="d">'+esc(e.detail)+'</div>':'')+'</div>'; }).join('');
    if(state.placesLoading) html+='<p class="muted small">Loading grades and runaway ramps from OpenStreetMap…</p>';
    else if(state.placesError) html+='<p class="err">'+esc(state.placesError)+'</p>';
    else if(!state.placesLoaded) html+='<p class="muted small">Grades and runaway ramps load from OpenStreetMap when this section opens.</p>';
    else{
      html+='<p class="small muted">'+(grades.length?grades.length+' mapped road grade'+(grades.length===1?'':'s')+' of 6% or more within about 1.2 miles of the route.':'No OpenStreetMap motorway, trunk, primary, or secondary incline of 6% or more was found within about 1.2 miles of the route.')+'</p>';
      html+=grades.slice(0,8).map(function(p){ return '<div class="ev'+(tow?' chain':'')+'"><div class="k">Grade · OpenStreetMap</div><div class="t">'+esc(p.name)+'</div><div class="d">'+esc(p.detail)+'</div></div>'; }).join('');
      html+='<p class="small muted">'+(ramps.length?ramps.length+' runaway truck ramp'+(ramps.length===1?'':'s')+' mapped near the route.':'No OpenStreetMap runaway truck ramp was found within 4 miles of the route.')+'</p>';
      html+=ramps.slice(0,6).map(function(p){ return '<div class="ev"><div class="k">Runaway ramp · OpenStreetMap</div><div class="t">'+esc(p.name)+'</div><div class="d">'+esc(p.detail)+'</div></div>'; }).join('');
    }
    html+='<p class="foot">Grades and ramps are only as complete as OpenStreetMap tags. A missing tag does not mean the road is flat or that no ramp exists.</p>';
    grade.innerHTML=html;
  }
  if(wind){
    var hits=[];
    corridorEvents().concat([]).forEach(function(e){
      var text=((e.title||'')+' '+(e.detail||'')).toLowerCase();
      if(/wind|high.?profile|blow|gust/.test(text)) hits.push(e.source+': '+e.title);
    });
    corridorSigns().forEach(function(s){
      var text=((s.lines||[]).join(' ')+' '+(s.name||'')).toLowerCase();
      if(/wind|high.?profile|blow|gust/.test(text)) hits.push('Sign: '+((s.lines||[]).join(' ')||s.name));
    });
    var gusts=((state.weather&&state.weather.places)||[]).filter(function(p){ return p.ok && p.gust!=null && p.gust>=state.windWarnMph; });
    var html='';
    if(!state.weather) html+='<p class="muted small">Wind forecast is still loading.</p>';
    else if(!gusts.length) html+='<p class="muted small">No route forecast gust is at or above the '+esc(state.windWarnMph)+' mph assumption.</p>';
    else html+=gusts.map(function(p){ return '<div class="ev chain"><div class="k">Wind forecast</div><div class="t">'+esc(p.name)+' gusts '+esc(p.gust)+' mph</div></div>'; }).join('');
    if(!hits.length) html+='<p class="muted small">No current Nebraska 511 or COtrip report or sign message on this corridor mentions a high-wind or high-profile restriction.</p>';
    else html+=hits.map(function(t){ return '<div class="ev"><div class="k">Restriction or sign</div><div class="t">'+esc(t)+'</div></div>'; }).join('');
    html+='<p class="foot">The default Omaha to Parker route stays in Nebraska and Colorado, so WYDOT is not used unless a custom route enters Wyoming. If it does, this page will say WYDOT was not loaded rather than invent a Wyoming restriction.</p>';
    if(routeEntersWyoming()) html+='<p class="err">This route enters Wyoming. WYDOT restrictions are not loaded on this page. Check WYDOT before driving.</p>';
    wind.innerHTML=html;
  }
  if(rv){
    if(state.vehicle!=='rv') rv.innerHTML='<p class="muted small">Overnight parking, dump stations, and propane are listed in Pulling with RV mode.</p>';
    else if(state.placesLoading) rv.innerHTML='<p class="muted small">Loading campgrounds, dump stations, and propane from OpenStreetMap…</p>';
    else if(state.placesError) rv.innerHTML='<p class="err">'+esc(state.placesError)+'</p>';
    else if(!state.placesLoaded) rv.innerHTML='<p class="muted small">OpenStreetMap places have not loaded yet.</p>';
    else{
      var groups=[['camp','Campground or RV parking'],['dump','Dump station'],['propane','Propane']];
      rv.innerHTML=groups.map(function(g){
        var rows=places.filter(function(p){ return p.kind===g[0]; }).slice(0,6);
        return '<div class="lbl">'+g[1]+'</div>'+(rows.length?rows.map(function(p){ return '<div class="ev"><div class="t">'+esc(p.name)+'</div><div class="d">'+esc(p.detail)+(g[0]==='camp'?' · '+esc(lengthFitNote(p.maxlength)):'')+'</div></div>'; }).join(''):'<p class="muted small">No '+g[1].toLowerCase()+' with the expected OpenStreetMap tags was found within 4 miles of the route.</p>');
      }).join('')+'<p class="foot">Missing OpenStreetMap tags are a data gap, not proof that a town has no dump station or propane.</p>';
    }
  }
  if(clear){
    if(state.placesLoading) clear.innerHTML='<p class="muted small">Loading clearance, weigh stations, and rest areas from OpenStreetMap…</p>';
    else if(state.placesError) clear.innerHTML='<p class="err">'+esc(state.placesError)+'</p>';
    else if(!state.placesLoaded) clear.innerHTML='<p class="muted small">OpenStreetMap clearance, weigh stations, and rest areas have not loaded yet.</p>';
    else{
      var lows=places.filter(function(p){ return p.kind==='clearance'; });
      var rig=Number(state.rigHeight);
      var html='';
      if(!lows.length) html+='<p class="muted small">No maxheight tag was found within 4 miles of the route. That is an OpenStreetMap gap, not a guarantee of clearance.</p>';
      else html+=lows.slice(0,8).map(function(p){
        var warn=isFinite(rig) && p.feet!=null && rig>=p.feet;
        return '<div class="ev'+(warn?' closure':'')+'"><div class="k">Clearance · OpenStreetMap</div><div class="t">'+esc(p.name)+'</div><div class="d">'+esc(p.detail)+(warn?' Your entered rig height is at or above this tagged clearance.':(state.rigHeight?'':' Enter the measured fifth-wheel height to compare.'))+'</div></div>';
      }).join('');
      var weigh=places.filter(function(p){ return p.kind==='weigh'; });
      html+='<div class="lbl">Weigh stations</div>'+(weigh.length?weigh.slice(0,6).map(function(p){ return '<div class="ev"><div class="t">'+esc(p.name)+'</div><div class="d">'+esc(p.detail)+'</div></div>'; }).join(''):'<p class="muted small">No weigh station was found within 4 miles of the route.</p>');
      html+='<p class="foot">Weigh-station rules for private RVs vary by state. This page does not claim that a private RV must or must not stop.</p>';
      var rests=places.filter(function(p){ return p.kind==='rest'; });
      html+='<div class="lbl">Rest areas</div>'+(rests.length?rests.slice(0,6).map(function(p){ return '<div class="ev"><div class="t">'+esc(p.name)+'</div><div class="d">'+esc(p.detail)+' · '+esc(lengthFitNote(p.maxlength))+'</div></div>'; }).join(''):'<p class="muted small">No rest area was found within 4 miles of the route.</p>');
      html+='<p class="foot">Pull-through access is shown only when OpenStreetMap has an hgv or similar tag. Missing tags are labeled as unknown.</p>';
      clear.innerHTML=html;
    }
  }
}
function routeEntersWyoming(){
  var line=routeLatLngs();
  return line.some(function(p){ return p[0]>=41.0 && p[0]<=45.1 && p[1]>=-111.1 && p[1]<=-104.05 && p[1] < -104.06; });
}
function loadCorridorPlaces(){
  if(state.placesLoading || state.placesLoaded) return Promise.resolve();
  state.placesLoading=true;
  state.placesError='';
  renderCorridorPlaces();
  return ensureRouteGeometry().catch(function(){}).then(function(){
  var bbox=routeBBox();
  var queries=[
    '[out:json][timeout:25];(way["highway"]["incline"~"([6-9]|[1-9][0-9])"]('+bbox+');node["highway"="escape"]('+bbox+');way["highway"="escape"]('+bbox+'););out center tags;',
    '[out:json][timeout:25];(node["tourism"="camp_site"]('+bbox+');node["tourism"="caravan_site"]('+bbox+');node["amenity"="sanitary_dump_station"]('+bbox+');node["fuel:lpg"="yes"]('+bbox+');node["amenity"="fuel"]["fuel:propane"="yes"]('+bbox+'););out center tags;',
    '[out:json][timeout:25];(way["maxheight"]('+bbox+');node["maxheight"]('+bbox+');node["amenity"="weighbridge"]('+bbox+');node["highway"="rest_area"]('+bbox+');way["highway"="rest_area"]('+bbox+'););out center tags;'
  ];
  var merged={elements:[]};
  var chain=Promise.resolve();
  queries.forEach(function(q){
    chain=chain.then(function(){ return overpassFuelQuery(q); }).then(function(j){
      merged.elements=merged.elements.concat(j.elements||[]);
    });
  });
  return chain.then(function(){ return merged; }).then(function(j){
    var out=[];
    (j.elements||[]).forEach(function(el){
      var pt=stationPoint(el); if(!pt) return;
      var near=nearRoute(pt.lat, pt.lon); if(!near) return;
      var t=el.tags||{};
      var detail='About mile '+Math.round(near.miles)+' · '+near.off.toFixed(1)+' mi off the route';
      if(t.incline){
        var pct=parseIncline(t.incline);
        var road=/^(motorway|trunk|primary|secondary|motorway_link|trunk_link)$/.test(t.highway||'');
        if(road && near.off<=1.2 && pct!=null && pct>=6) out.push({kind:'grade', name:placeName(t, t.ref||t.highway||'Mapped grade'), detail:pct+'% incline. '+detail});
      }else if(t.highway==='escape') out.push({kind:'ramp', name:placeName(t,'Runaway truck ramp'), detail:detail});
      else if(t.tourism==='camp_site'||t.tourism==='caravan_site') out.push({kind:'camp', name:placeName(t,'Campground'), detail:detail, maxlength:t.maxlength||t['maxlength:physical']||''});
      else if(t.amenity==='sanitary_dump_station') out.push({kind:'dump', name:placeName(t,'Dump station'), detail:detail});
      else if(t['fuel:lpg']==='yes'||t['fuel:propane']==='yes') out.push({kind:'propane', name:placeName(t,'Propane'), detail:detail});
      else if(t.maxheight){
        var ft=heightFeet(t.maxheight);
        out.push({kind:'clearance', name:placeName(t,'Clearance restriction'), feet:ft, detail:(ft?ft.toFixed(1)+' ft tagged. ':'Height tag '+t.maxheight+'. ')+detail});
      }else if(t.amenity==='weighbridge') out.push({kind:'weigh', name:placeName(t,'Weigh station'), detail:detail});
      else if(t.highway==='rest_area') out.push({kind:'rest', name:placeName(t,'Rest area'), detail:detail+(t.hgv==='yes'?'. HGV / pull-through tag present.':'. Pull-through access not tagged.'), maxlength:t.maxlength||''});
    });
    state.places=out;
    state.placesLoaded=true;
    renderCorridorPlaces();
  }).catch(function(e){
    state.placesLoaded=false;
    state.placesError='OpenStreetMap corridor places could not be loaded ('+String(e.message||e)+').';
  }).then(function(){ state.placesLoading=false; renderCorridorPlaces(); });
  });
}
function overpassFuelQuery(q){
  var cacheKey='roadtrip-places-'+q.length+'-'+q.slice(-40);
  try{
    var cached=JSON.parse(sessionStorage.getItem(cacheKey)||'null');
    if(cached && cached.elements) return Promise.resolve(cached);
  }catch(e){}
  var endpoints=[
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass-api.de/api/interpreter'
  ];
  var body='data='+encodeURIComponent(q);
  function tryOne(i, retried){
    if(i>=endpoints.length) return Promise.reject(new Error('all Overpass mirrors failed'));
    return fetch(endpoints[i],{method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:body})
      .then(function(r){
        if(r.status===429 || r.status===504) throw new Error('HTTP '+r.status);
        if(!r.ok) throw new Error('HTTP '+r.status);
        return r.json();
      })
      .then(function(j){
        try{ sessionStorage.setItem(cacheKey, JSON.stringify(j)); }catch(e){}
        return j;
      })
      .catch(function(){
        if(!retried) return wait(1200).then(function(){ return tryOne(i, true); });
        return tryOne(i+1, false);
      });
  }
  return tryOne(0, false);
}
function renderFuelCost(){
  var box=$('fuel-cost-body');
  if(!box) return;
  var gal=tripGallons();
  var price=Number(state.fuelPrice);
  var html='<div class="assume"><div><label for="fuel-price">Fuel price assumption ($/gal)</label><input id="fuel-price" type="text" inputmode="decimal" value="'+esc(state.fuelPrice||'')+'" placeholder="Enter price"></div></div>';
  if(state.eiaPrice && !state.fuelPrice) price=state.eiaPrice;
  if(gal!=null && isFinite(price) && price>0) html+='<p>Estimated trip fuel cost: <b>$'+(gal*price).toFixed(0)+'</b> ('+gal.toFixed(1)+' gal × $'+price.toFixed(3)+').</p>';
  else html+='<p class="muted small">Enter a fuel price to estimate trip cost.</p>';
  html+='<p class="foot">EIA weekly regional diesel and gasoline prices are the official source for this estimate, but this page cannot read them: the EIA API requires a key, and the public EIA pages block browser requests. Enter the price you want to use. No price was invented. <a href="https://www.eia.gov/petroleum/gasdiesel/" target="_blank" rel="noopener noreferrer">EIA weekly retail prices</a>.</p>';
  box.innerHTML=html;
}
function sunsetMinsFromIso(iso){
  var m=String(iso||'').match(/T(\d\d):(\d\d)/);
  return m ? (+m[1])*60+(+m[2]) : null;
}
function localArrivalMins(dep, stop){
  var t=arrivalAt(dep, stop.miles);
  var zone=tzForLon(stop.lon);
  if(zone.tag==='MT' && plan.startTag==='CT') t -= 60;
  if(zone.tag==='CT' && plan.startTag==='MT') t += 60;
  return t;
}
function calculatedSunsetMins(lat, lon, tz){
  var now=new Date();
  var start=Date.UTC(now.getUTCFullYear(), 0, 0);
  var day=Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())-start)/86400000);
  var rad=Math.PI/180;
  var gamma=2*Math.PI/365*(day-1);
  var eq=229.18*(0.000075+0.001868*Math.cos(gamma)-0.032077*Math.sin(gamma)-0.014615*Math.cos(2*gamma)-0.040849*Math.sin(2*gamma));
  var decl=0.006918-0.399912*Math.cos(gamma)+0.070257*Math.sin(gamma)-0.006758*Math.cos(2*gamma)+0.000907*Math.sin(2*gamma)-0.002697*Math.cos(3*gamma)+0.00148*Math.sin(3*gamma);
  var ha=Math.acos(Math.cos(90.833*rad)/(Math.cos(lat*rad)*Math.cos(decl))-Math.tan(lat*rad)*Math.tan(decl))/rad;
  var utcMin=720-4*(lon-ha)-eq;
  var local=new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, Math.round(utcMin)));
  var parts=new Intl.DateTimeFormat('en-US',{timeZone:tz, hour:'numeric', minute:'numeric', hour12:false}).formatToParts(local);
  var hour=+(parts.filter(function(p){ return p.type==='hour'; })[0]||{}).value;
  var minute=+(parts.filter(function(p){ return p.type==='minute'; })[0]||{}).value;
  if(hour===24) hour=0;
  return hour*60+minute;
}
function loadStopSunsets(){
  var rows=[];
  activeStops().concat([destStop()]).forEach(function(s){
    if(s.lat==null || s.lon==null){ rows.push({name:s.name, sunset:'', calculated:false}); return; }
    var zone=tzForLon(s.lon);
    var mins=calculatedSunsetMins(s.lat, s.lon, zone.tz);
    rows.push({name:s.name, mins:mins, calculated:true});
  });
  if(state.sunset && state.sunset.ok && state.sunset.sunsets && state.sunset.sunsets.length){
    var dest=destStop();
    var live=sunsetMinsFromIso(state.sunset.sunsets[0]);
    rows=rows.map(function(r){ return r.name===dest.name && live!=null ? {name:r.name, mins:live, calculated:false} : r; });
  }
  state.stopSunsets=rows;
  renderDaylight();
  return Promise.resolve();
}
function renderDaylight(){
  var box=$('daylight-body');
  if(!box || !plan) return;
  var dep=currentDep();
  var sun=sunsetMinutes();
  var dest=destStop();
  var destLocal=localArrivalMins(dep, dest);
  var destSun=(state.stopSunsets||[]).filter(function(r){ return r.name===dest.name; })[0];
  var destSunset=destSun && destSun.mins!=null ? destSun.mins : sunsetMinsFromIso(destSun && destSun.sunset);
  if(destSunset==null) destSunset=sun.mins;
  var late=destLocal>destSunset;
  var destLabel=sun.live ? sun.label+' from the live forecast' : (fmtClock(destSunset)+' '+plan.destTag+' calculated');
  var html='<p>'+(late?'Arrival is after destination sunset. ':'Arrival is before destination sunset. ')+'Destination sunset is '+esc(destLabel)+'.</p>';
  html+='<div class="day-rows">';
  activeStops().concat([dest]).forEach(function(s){
    var row=(state.stopSunsets||[]).filter(function(r){ return r.name===s.name; })[0];
    var mins=row && row.mins!=null ? row.mins : sunsetMinsFromIso(row && row.sunset);
    var eta=localArrivalMins(dep, s);
    var label=mins==null ? 'Sunset not loaded' : (fmtClock(mins)+(row && row.calculated?' calculated':''));
    var day=mins==null ? 'Unknown' : (eta>mins ? 'After dark' : 'Before dark');
    html+='<div class="ev'+(day==='After dark'?' closure':'')+'"><div class="t">'+esc(s.name)+'</div><div class="d">ETA '+esc(localArrival(dep, s))+' · sunset '+esc(label)+' · '+day+'</div></div>';
  });
  html+='</div>';
  html+='<p class="foot">Destination sunset uses the live Open-Meteo forecast when that feed loads. Stop sunsets are calculated for each stop location and labeled calculated. A calculated sunset is an astronomical estimate, not a weather-service observation.'+(RV_PAGE?' Drive times use the towing cruise assumption and the shorter RV driving-day limits.':'')+'</p>';
  box.innerHTML=html;
}

var tripMap={map:null, layers:null};
var KIND_COLOR={closure:'#ff4d5e', incident:'#ff8a3d', chain:'#f5b73b', work:'#c792ea', winter:'#7fb3e6'};
var KIND_LETTER={closure:'X', incident:'i', chain:'C', work:'W', winter:'*'};
function tripPin(color, letter){
  return L.divIcon({className:'', iconSize:[22,22], iconAnchor:[11,11], popupAnchor:[0,-12],
    html:'<div class="trip-pin" style="background:'+color+'">'+letter+'</div>'});
}
function ensureTripMap(){
  if(tripMap.map) return tripMap.map;
  if(typeof L==='undefined' || !$('trip-map')) return null;
  L.Icon.Default.imagePath='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/';
  tripMap.map=L.map('trip-map',{scrollWheelZoom:false, zoomControl:false, attributionControl:true}).setView([40.6,-100.2],6);
  L.control.zoom({position:'bottomright'}).addTo(tripMap.map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:18, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(tripMap.map);
  tripMap.layers=L.layerGroup().addTo(tripMap.map);
  tripMap.map.on('dragstart', function(){
    if(!drive.active || !drive.follow) return;
    drive.follow=false;
    $('drive-follow').setAttribute('aria-pressed','false');
  });
  setTimeout(function(){ if(tripMap.map){ tripMap.map.invalidateSize(); drawTripMap(); } }, 250);
  return tripMap.map;
}
function corridorRoutePoints(){
  var west=[
    [41.2565,-95.9345],[40.8136,-96.7026],[40.8681,-97.5920],[40.6995,-99.0817],
    [41.1403,-100.7601],[41.1283,-101.7196],[41.1186,-102.0830],[40.988,-102.264],
    [40.6255,-103.2077],[40.2503,-103.8000],[40.0777,-104.6482],[39.8191,-104.7411],[39.5186,-104.7614]
  ];
  return plan.corridor==='east' ? west.slice().reverse() : west;
}
function routeLatLngs(){
  if(plan.routeCoords && plan.routeCoords.length>1){
    return plan.routeCoords.map(function(c){ return [c[1], c[0]]; });
  }
  if(plan.corridor) return corridorRoutePoints();
  if(plan.fromGeo && plan.toGeo) return [[plan.fromGeo.lat, plan.fromGeo.lon],[plan.toGeo.lat, plan.toGeo.lon]];
  return [];
}
function ensureRouteGeometry(){
  if(plan.routeCoords && plan.routeCoords.length>1) return Promise.resolve();
  if(!plan.fromGeo || !plan.toGeo) return Promise.resolve();
  var pts=[plan.fromGeo];
  if(plan.corridor==='west') pts.push({lat:41.1186, lon:-102.0830},{lat:39.8191, lon:-104.7411});
  if(plan.corridor==='east') pts.push({lat:39.8191, lon:-104.7411},{lat:41.1186, lon:-102.0830});
  activeStops().filter(function(s){ return s.special; }).forEach(function(s){ pts.push(s); });
  pts.push(plan.toGeo);
  var path=pts.map(function(p){ return p.lon+','+p.lat; }).join(';');
  return getJSON('https://router.project-osrm.org/route/v1/driving/'+path+'?overview=simplified&geometries=geojson', 20000).then(function(j){
    if(j && j.routes && j.routes[0] && j.routes[0].geometry) plan.routeCoords=j.routes[0].geometry.coordinates||[];
  }).catch(function(){});
}
function corridorSigns(){
  var signs=[];
  if(!plan.showCorridorFeeds || !state.roads) return signs;
  if(state.signFilter!=='co') signs=signs.concat(state.roads.ne.signs||[]);
  if(state.signFilter!=='ne') signs=signs.concat(state.roads.co.signs||[]);
  return signs;
}
function corridorConditions(){
  var list=[];
  if(!plan.showCorridorFeeds || !state.roads) return list;
  list=list.concat(state.roads.ne.conditions||[]);
  list=list.concat(state.roads.co.conditions||[]);
  return list;
}
function corridorEvents(){
  var events=[];
  if(!plan.showCorridorFeeds || !state.roads) return events;
  events=events.concat(state.roads.ne.events||[]);
  events=events.concat(state.roads.co.events||[]);
  return events;
}
function layerOn(name){
  return state.mapLayer==='all' || state.mapLayer===name;
}
function drawTripMap(){
  var map=tripMap.map;
  if(!map || !tripMap.layers) return;
  tripMap.layers.clearLayers();
  tripMap.eventMarkers={};
  tripMap.condLines={};
  var bounds=[];
  var line=routeLatLngs();
  if(line.length>1){
    tripMap.layers.addLayer(L.polyline(line,{color:'#7fb3e6', weight:10, opacity:0.22, lineCap:'round', lineJoin:'round', interactive:false}));
    tripMap.layers.addLayer(L.polyline(line,{color:'#3d7eb8', weight:4, opacity:0.9, lineCap:'round', lineJoin:'round'}));
    line.forEach(function(pt){ bounds.push(pt); });
  }
  if(layerOn('conditions')){
    corridorConditions().forEach(function(seg){
      (seg.paths||[]).forEach(function(path){
        var pl=L.polyline(path,{color:seg.tone.color, weight:7, opacity:0.92, lineCap:'round', lineJoin:'round'});
        var when=seg.updated?fmtWhen(new Date(seg.updated), plan.startTz, plan.startTag):'';
        pl.bindPopup('<div class="k">Road condition · '+esc(seg.source)+'</div><div class="t">'+esc(seg.name)+'</div><div class="d">'+esc(seg.detail)+(when?' · updated '+esc(when):'')+'</div>', {maxWidth:280});
        tripMap.layers.addLayer(pl);
        if(!tripMap.condLines[seg.id]) tripMap.condLines[seg.id]=pl;
      });
    });
  }
  if(layerOn('stops')){
    activeStops().concat(plan.destStop?[plan.destStop]:[]).forEach(function(s){
      if(!isFinite(s.lat)||!isFinite(s.lon)) return;
      var food=!!s.special;
      var m=L.marker([s.lat,s.lon],{icon:tripPin(food?'#f2c14e':'#e8f1fc', food?'F':'S'), title:s.name, zIndexOffset:100});
      m.bindPopup('<div class="k">'+(food?'Food stop':'Planned stop')+'</div><div class="t">'+esc(s.name)+'</div><div class="d">About mile '+Math.round(s.miles||0)+'</div>', {maxWidth:260});
      tripMap.layers.addLayer(m);
      bounds.push([s.lat,s.lon]);
    });
  }
  if(layerOn('cameras') && plan.showCorridorFeeds){
    state.cameras.forEach(function(c, i){
      if(!isFinite(c.lat)||!isFinite(c.lon)) return;
      var m=L.marker([c.lat,c.lon],{icon:tripPin('#93a0b8','C'), title:c.label+' camera', zIndexOffset:200});
      m.bindPopup('<div class="k">Road camera</div><div class="t">'+esc(c.label)+'</div><div class="d">'+esc(c.detail)+'</div><img alt="'+esc(c.label)+' camera" src="'+esc(bust(c.url))+'">', {maxWidth:280});
      m.on('click', function(){ openCam(i); });
      tripMap.layers.addLayer(m);
    });
  }
  if(layerOn('signs') && plan.showCorridorFeeds){
    corridorSigns().forEach(function(s){
      if(!isFinite(s.lat)||!isFinite(s.lon)) return;
      var m=L.marker([s.lat,s.lon],{icon:tripPin('#f2c14e','H'), title:s.name, zIndexOffset:250});
      var msg=(s.lines&&s.lines.length)?s.lines.join(' · '):(s.img?'Live sign image':'No message posted');
      m.bindPopup('<div class="k">Highway sign · '+esc(s.source)+'</div><div class="t">'+esc(s.name)+'</div><div class="d">'+esc(msg)+'</div>'+(s.img?'<img alt="'+esc(s.name)+'" src="'+esc(bust(s.img))+'">':''), {maxWidth:280});
      tripMap.layers.addLayer(m);
    });
  }
  if(layerOn('incidents') || layerOn('conditions')){
    corridorEvents().forEach(function(e){
      var isCond=e.kind==='winter';
      if(isCond && !layerOn('conditions')) return;
      if(!isCond && !layerOn('incidents')) return;
      if(isCond && e.paths && e.paths.length && layerOn('conditions')) return;
      if(!isFinite(e.lat)||!isFinite(e.lon)) return;
      var m=L.marker([e.lat,e.lon],{icon:tripPin(KIND_COLOR[e.kind]||'#ff8a3d', KIND_LETTER[e.kind]||'i'), title:e.title, zIndexOffset:e.kind==='closure'?900:700});
      m.bindPopup('<div class="k">'+esc(kindLabel(e.kind))+' · '+esc(e.source||'')+'</div><div class="t">'+esc(e.title)+'</div>'+(e.detail?'<div class="d">'+esc(e.detail)+'</div>':''), {maxWidth:280, maxHeight:200});
      tripMap.layers.addLayer(m);
      tripMap.eventMarkers[e.id]=m;
    });
  }
  if(drive.active && drive.marker && drive.lat!=null){
    tripMap.layers.addLayer(drive.circle);
    tripMap.layers.addLayer(drive.marker);
  }
  map.invalidateSize();
  if(bounds.length && !tripMap.holdView){
    try{ map.fitBounds(bounds, {padding:[24,24], maxZoom:10}); }catch(err){}
  }
  restoreMapFocus();
}
function restoreMapFocus(){
  if(tripMap.focusEvent && tripMap.eventMarkers && tripMap.eventMarkers[tripMap.focusEvent]){
    tripMap.eventMarkers[tripMap.focusEvent].openPopup();
  }else if(tripMap.focusCond && tripMap.condLines && tripMap.condLines[tripMap.focusCond]){
    tripMap.condLines[tripMap.focusCond].openPopup();
  }
}
function renderMapLayers(){
  var box=$('map-layers');
  if(!box) return;
  var events=corridorEvents();
  var incidents=events.filter(function(e){ return e.kind!=='winter'; }).length;
  var conditions=corridorConditions().length;
  var items=[
    ['all','All', incidents+conditions+(state.cameras||[]).length+corridorSigns().length+activeStops().length],
    ['incidents','Incidents & Closures', incidents],
    ['conditions','Road Conditions', conditions],
    ['cameras','Cameras', plan.showCorridorFeeds?(state.cameras||[]).length:0],
    ['signs','Signs', plan.showCorridorFeeds?corridorSigns().length:0],
    ['stops','Stops', activeStops().length]
  ];
  box.innerHTML=items.map(function(it){
    return '<button type="button" class="chip" data-map-layer="'+it[0]+'" aria-pressed="'+(state.mapLayer===it[0]?'true':'false')+'">'+esc(it[1])+' · '+it[2]+'</button>';
  }).join('');
}
function renderMapIncidents(){
  var box=$('map-incidents');
  if(!box) return;
  if(!plan.showCorridorFeeds){ box.innerHTML='<p class="muted small">Corridor incidents stay on for Omaha ↔ Parker trips.</p>'; return; }
  if(!state.roads){ box.innerHTML='<div class="muted small">Loading corridor incidents&hellip;</div>'; return; }
  var list=corridorEvents().filter(function(e){ return e.kind!=='winter'; });
  state.mapIncidentView=list;
  if(!list.length){
    box.innerHTML='<p class="muted small">No active corridor incidents or closures in the Nebraska 511 and COtrip feeds right now.</p>';
    return;
  }
  box.innerHTML=list.map(function(e,i){
    return '<button type="button" class="ev '+esc(e.kind)+' jumpable" data-map-ev="'+i+'"><div class="k">'+esc(kindLabel(e.kind))+' · '+esc(e.source)+'</div><div class="t">'+esc(e.title)+'</div>'+(e.detail && e.detail.toLowerCase()!==e.title.toLowerCase()?'<div class="d">'+esc(e.detail)+'</div>':'')+'</button>';
  }).join('');
}
function conditionForPlace(name){
  var conds=corridorConditions();
  var ne=conds.filter(function(c){ return c.area==='ne' && /^I-?80/i.test(c.name); })[0];
  var co=conds.filter(function(c){ return c.area==='co'; });
  if(/parker/i.test(name)) return co.filter(function(c){ return /E-?470/i.test(c.route||c.name); })[0]||null;
  if(/brush/i.test(name)) return co.filter(function(c){ return /Ft\. Morgan-Sterling|Fort Morgan/i.test(c.segment||c.name); })[0]||null;
  if(/sterling/i.test(name)) return co.filter(function(c){ return /Ft\. Morgan-Sterling|Sterling/i.test(c.segment||c.name); })[0]||null;
  return ne||null;
}
function renderConditions(){
  var strip=$('cond-strip'), legend=$('cond-legend'), note=$('cond-note');
  if(!strip) return;
  legend.innerHTML=[
    ['#3ecf8e','Clear or dry'],['#7fb3e6','Wet or slush'],['#f5b73b','Partly snowpacked or icy'],['#ff4d5e','Snowpacked, icy, or closed']
  ].map(function(x){ return '<span><i style="background:'+x[0]+'"></i>'+x[1]+'</span>'; }).join('');
  if(!plan.showCorridorFeeds){
    strip.innerHTML='';
    note.textContent='Road-condition segments stay on for Omaha ↔ Parker trips.';
    return;
  }
  if(!state.roads){
    strip.innerHTML='';
    note.textContent='Loading Nebraska 511 and COtrip road-surface reports…';
    return;
  }
  var places=['Omaha','Lincoln','York','Kearney','North Platte','Ogallala','Sterling','Brush','Parker'];
  if(plan.corridor==='east') places=places.slice().reverse();
  strip.innerHTML=places.map(function(name){
    var seg=conditionForPlace(name);
    var tone=seg?seg.tone:{color:'#93a0b8', label:'No segment'};
    var text=seg?seg.detail:'No active winter condition segment reported for this stretch.';
    return '<button type="button" class="cond" data-cond-place="'+esc(name)+'"><i style="background:'+tone.color+'"></i><b>'+esc(name)+'</b><span>'+esc(text)+'</span></button>';
  }).join('');
  var ne=state.roads.ne, co=state.roads.co;
  var bits=[];
  if(!ne.condOk) bits.push('Nebraska 511 road conditions could not be loaded.');
  else if(!(ne.conditions||[]).length) bits.push('Nebraska 511 has no active I-80 winter condition segments right now.');
  else bits.push('Nebraska 511: '+(ne.conditions||[]).map(function(c){ return c.name+' — '+c.detail; }).join(' · '));
  if(!co.condOk) bits.push('COtrip road conditions could not be loaded.');
  else if(!(co.conditions||[]).length) bits.push('COtrip has no active I-76 or E-470 winter condition segments right now.');
  else bits.push('COtrip reports '+(co.conditions||[]).length+' I-76 / E-470 segment'+((co.conditions||[]).length===1?'':'s')+'.');
  note.textContent=bits.join(' ');
}
function renderOfficialMaps(){
  var box=$('map-official'), corridor=$('map-corridor');
  if(!box || !corridor) return;
  var tab=state.mapTab||'corridor';
  Array.prototype.forEach.call($('map-tabs').querySelectorAll('[data-map-tab]'), function(b){
    b.setAttribute('aria-pressed', b.getAttribute('data-map-tab')===tab?'true':'false');
  });
  corridor.hidden=tab!=='corridor';
  box.hidden=tab==='corridor';
  if(tab==='ne'){
    box.innerHTML='<div class="map-card"><b>Nebraska 511 · I-80</b><p>Nebraska 511 does not allow this page to embed its map. Open the official map zoomed toward the I-80 corridor.</p><a class="btn primary" href="https://new.511.nebraska.gov/@-100.2,40.9,7" target="_blank" rel="noopener noreferrer">Open full screen ↗</a></div>';
  }else if(tab==='co'){
    box.innerHTML='<div class="map-card"><b>COtrip · I-76 and E-470</b><p>maps.cotrip.org redirects to COtrip, and the embedded page shows the travel alert instead of a usable corridor map. Open the official COtrip map for I-76 and E-470.</p><a class="btn primary" href="https://www.cotrip.org/map" target="_blank" rel="noopener noreferrer">Open full screen ↗</a></div>';
  }else{
    box.innerHTML='';
  }
}
function renderTripMap(){
  renderMapLayers();
  renderMapIncidents();
  renderConditions();
  renderOfficialMaps();
  var legend=$('trip-legend');
  if(legend){
    legend.innerHTML=[
      ['#3d7eb8','Route'],['#e8f1fc','Fuel / potty stop'],['#f2c14e','Food stop or sign'],
      ['#ff4d5e','Closure'],['#ff8a3d','Incident'],['#c792ea','Roadwork'],['#93a0b8','Camera']
    ].map(function(x){ return '<span><i style="background:'+x[0]+'"></i>'+x[1]+'</span>'; }).join('');
  }
  var map=ensureTripMap();
  if(!map){
    if($('trip-map')) $('trip-map').innerHTML='<div class="small muted" style="padding:16px">Map library failed to load. The stop list is still shown.</div>';
    return;
  }
  drawTripMap();
  ensureRouteGeometry().then(function(){
    if(tripMap.map && plan.routeCoords && plan.routeCoords.length>1) drawTripMap();
  });
}
function focusMapPoint(lat, lon){
  if(!tripMap.map || !isFinite(lat) || !isFinite(lon)) return;
  tripMap.holdView=true;
  tripMap.map.setView([lat, lon], Math.max(tripMap.map.getZoom(), 10));
  var sec=$('map-sec');
  if(sec && sec.scrollIntoView) sec.scrollIntoView({behavior:'smooth', block:'start'});
}
function focusMapIncident(i){
  var ev=(state.mapIncidentView||[])[i];
  if(!ev) return;
  state.mapTab='corridor';
  if(state.mapLayer!=='all' && state.mapLayer!=='incidents') state.mapLayer='incidents';
  tripMap.holdView=true;
  renderTripMap();
  var marker=tripMap.eventMarkers && tripMap.eventMarkers[ev.id];
  tripMap.focusEvent=ev.id;
  tripMap.focusCond=null;
  if(marker && tripMap.map){
    tripMap.holdView=true;
    tripMap.map.setView(marker.getLatLng(), 11);
    marker.openPopup();
  }else if(isFinite(ev.lat) && isFinite(ev.lon)){
    focusMapPoint(ev.lat, ev.lon);
  }
  var btn=document.querySelector('#map-incidents [data-map-ev="'+i+'"]');
  if(btn){
    Array.prototype.forEach.call(document.querySelectorAll('#map-incidents .ev.on'), function(x){ x.classList.remove('on'); });
    btn.classList.add('on');
  }
  var sec=$('map-sec');
  if(sec && sec.scrollIntoView) sec.scrollIntoView({behavior:'smooth', block:'start'});
}
function defaultFuelForVehicle(){
  return state.vehicle==='yukon' ? 'gas' : 'diesel';
}
function fuelTags(tags){
  tags=tags||{};
  var keys=Object.keys(tags).filter(function(k){ return k.indexOf('fuel:')===0; });
  var diesel=tags['fuel:diesel']==='yes';
  var gas=tags['fuel:gasoline']==='yes' || tags['fuel:octane_87']==='yes' || tags['fuel:octane_91']==='yes' || tags['fuel:HGV_diesel']==='yes';
  return {known:keys.length>0, diesel:diesel, gas:gas};
}
function stationPoint(el){
  if(isFinite(el.lat) && isFinite(el.lon)) return {lat:el.lat, lon:el.lon};
  if(el.center && isFinite(el.center.lat) && isFinite(el.center.lon)) return {lat:el.center.lat, lon:el.center.lon};
  return null;
}
function nearRoute(lat, lon){
  var line=routeLatLngs();
  if(!line.length) return null;
  var best=null;
  for(var i=0;i<line.length;i++){
    var d=milesBetween(lat, lon, line[i][0], line[i][1]);
    if(!best || d<best.off) best={off:d, idx:i};
  }
  if(!best || best.off>4) return null;
  var miles=0;
  if(plan.routeCoords && plan.routeCoords.length>1) miles=progressOnRoute(lat, lon, plan.routeCoords);
  else miles=plan.miles * (best.idx/Math.max(line.length-1,1));
  return {off:best.off, miles:miles};
}
function truckFriendly(tags){
  tags=tags||{};
  var name=((tags.name||'')+' '+(tags.brand||'')+' '+(tags.operator||'')).toLowerCase();
  return tags.hgv==='yes' || tags['hgv:diesel']==='yes' || /love'?s|pilot|flying j|travel.?center|\bta\b|petro|sapp bros|bosselman/.test(name);
}
function fifthWheelFuelOk(tags){
  tags=tags||{};
  if(tags.hgv==='no' || tags.access==='no') return false;
  return truckFriendly(tags);
}
function renderFuelControls(){
  var chips=$('fuel-chips');
  if(!chips) return;
  chips.innerHTML=[
    ['diesel','Diesel'],
    ['gas','Gasoline']
  ].map(function(v){
    return '<button type="button" class="chip" data-fuel="'+v[0]+'" aria-pressed="'+(state.fuelType===v[0]?'true':'false')+'">'+v[1]+'</button>';
  }).join('');
  var mpg=selectedMpg();
  var tank=Number(state.tankGal);
  var range=(isFinite(tank) && tank>0 && mpg) ? tank*mpg : null;
  $('fuel-assumptions').innerHTML=
    '<div><label for="tank-gal">Tank-size assumption (gallons)</label><input id="tank-gal" type="text" inputmode="decimal" value="'+esc(state.tankGal)+'" placeholder="Enter gallons"></div>'+
    '<p class="mpg-note" style="grid-column:1/-1">Range assumption: '+(range?Math.round(range)+' mi':'enter tank gallons and MPG')+'. This is tank gallons times the editable MPG assumption, not a published tank size. Fuel-stop spacing uses about 80% of that range so the plan does not assume an empty tank.</p>';
  renderFuelStops();
}
function renderFuelStops(){
  var box=$('fuel-stops');
  if(!box) return;
  if(!state.fuelStops.length){ box.innerHTML=''; return; }
  box.innerHTML=state.fuelStops.map(function(s){
    return '<article class="stop"><div class="nm">'+esc(s.name)+'<span class="badge">Fuel Stop</span></div>'+
      '<div class="meta">About mile '+Math.round(s.miles)+' · '+esc(s.fuelNote)+'</div>'+
      '<p>'+esc(s.note)+'</p>'+
      '<div class="links"><a class="btn" href="'+esc(appleStop(s))+'" target="_blank" rel="noopener">Apple Maps</a>'+
      '<a class="btn" href="'+esc(googleStop(s))+'" target="_blank" rel="noopener">Google Maps</a></div></article>';
  }).join('');
}
function overpassFuel(bbox){
  var q='[out:json][timeout:25];(node["amenity"="fuel"]('+bbox+');way["amenity"="fuel"]('+bbox+'););out center tags;';
  var cacheKey='roadtrip-fuel-'+bbox;
  try{
    var cached=JSON.parse(sessionStorage.getItem(cacheKey)||'null');
    if(cached && cached.elements) return Promise.resolve(cached);
  }catch(e){}
  var endpoints=[
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass-api.de/api/interpreter'
  ];
  var body='data='+encodeURIComponent(q);
  function tryOne(i, retried){
    if(i>=endpoints.length) return Promise.reject(new Error('OpenStreetMap fuel stations could not be loaded'));
    return fetch(endpoints[i],{method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:body})
      .then(function(r){
        if(r.status===429 || r.status===504) throw new Error('HTTP '+r.status);
        if(!r.ok) throw new Error('HTTP '+r.status);
        return r.json();
      })
      .then(function(j){
        try{ sessionStorage.setItem(cacheKey, JSON.stringify(j)); }catch(e){}
        return j;
      })
      .catch(function(){
        if(!retried) return wait(1200).then(function(){ return tryOne(i, true); });
        return tryOne(i+1, false);
      });
  }
  return tryOne(0, false);
}
function routeBBox(){
  var line=routeLatLngs();
  if(!line.length && plan.fromGeo && plan.toGeo) line=[[plan.fromGeo.lat, plan.fromGeo.lon],[plan.toGeo.lat, plan.toGeo.lon]];
  var s=90,n=-90,w=180,e=-180;
  line.forEach(function(p){ s=Math.min(s,p[0]); n=Math.max(n,p[0]); w=Math.min(w,p[1]); e=Math.max(e,p[1]); });
  return (s-0.15)+','+(w-0.15)+','+(n+0.15)+','+(e+0.15);
}
function findFuelStops(){
  var tank=Number($('tank-gal') ? $('tank-gal').value : state.tankGal);
  var mpg=selectedMpg();
  state.tankGal=$('tank-gal') ? $('tank-gal').value : state.tankGal;
  if(!isFinite(tank) || tank<=0 || !mpg){
    $('fuel-status').textContent='Enter a tank-size assumption and an MPG assumption before spacing fuel stops.';
    return Promise.resolve();
  }
  $('find-fuel').disabled=true;
  $('fuel-status').textContent='Looking up OpenStreetMap fuel stations along the route…';
  var range=tank*mpg*0.8;
  return ensureRouteGeometry().then(function(){ return overpassFuel(routeBBox()); }).then(function(j){
    var wantDiesel=state.fuelType==='diesel';
    var preferTruck=wantDiesel || state.vehicle==='rv' || RV_PAGE;
    var candidates=[];
    (j.elements||[]).forEach(function(el){
      var pt=stationPoint(el);
      if(!pt) return;
      var near=nearRoute(pt.lat, pt.lon);
      if(!near) return;
      var tags=el.tags||{};
      var fuel=fuelTags(tags);
      var sells=wantDiesel ? fuel.diesel : fuel.gas;
      if(fuel.known && !sells) return;
      if(RV_PAGE && !fifthWheelFuelOk(tags) && tags.hgv==='no') return;
      var name=tags.name || tags.brand || 'Fuel station';
      var truck=truckFriendly(tags);
      candidates.push({
        id:'fuel-'+el.type+'-'+el.id,
        name:name,
        lat:pt.lat, lon:pt.lon,
        miles:near.miles,
        off:near.off,
        truck:truck,
        confirmed:fuel.known && sells,
        fuelNote: fuel.known ? (wantDiesel?'Diesel tagged yes':'Gasoline tagged yes') : 'Fuel tags missing, '+ (wantDiesel?'diesel':'gasoline') +' not confirmed',
        note:(truck?'Truck stop or big-rig access is tagged. ':'Big-rig access Unknown. ')+(near.off.toFixed(1)+' mi off the route line.')
      });
    });
    if(RV_PAGE){
      var rigs=candidates.filter(function(s){ return s.truck; });
      if(rigs.length) candidates=rigs;
    }
    candidates.sort(function(a,b){ return a.miles-b.miles; });
    var picks=[];
    var nextAt=range;
    while(nextAt < plan.miles-20){
      var window=candidates.filter(function(s){ return s.miles>=nextAt-40 && s.miles<=nextAt+40; });
      window.sort(function(a,b){
        var as=(a.confirmed?4:0)+(preferTruck&&a.truck?3:0)-a.off;
        var bs=(b.confirmed?4:0)+(preferTruck&&b.truck?3:0)-b.off;
        return bs-as;
      });
      if(window.length) picks.push(window[0]);
      nextAt += range;
    }
    state.fuelStops=picks;
    var missing=picks.filter(function(s){ return !s.confirmed; }).length;
    $('fuel-status').textContent=picks.length
      ? ('Suggested '+picks.length+' fuel stop'+(picks.length===1?'':'s')+' using a '+Math.round(range)+' mi spacing assumption.'+(missing?' '+missing+' of those stations have missing fuel tags, so '+state.fuelType+' is not confirmed there.':''))
      : 'No matching OpenStreetMap fuel stations were found close enough to this route.';
    persistPlan();
    renderFuelStops();
    renderTripMap();
  }).catch(function(e){
    $('fuel-status').textContent=String(e.message||e)+'. Try again in a moment.';
  }).then(function(){ $('find-fuel').disabled=false; });
}
function renderPlannerViews(){
  renderChrome();
  renderVehicleControls();
  renderFuelControls();
  renderSpecialControls();
  renderStops();
  renderTiming();
  renderDiagram();
  renderIncidents();
  renderSigns();
  renderCameras();
  renderTripMap();
}
function renderAll(){
  renderPlannerViews();
  renderAlerts();
  renderWeather();
  renderRadar();
  renderChecklist();
  renderRigHeight();
  renderFuelCost();
  renderDaylight();
  renderCorridorPlaces();
}

function setStamp(ok){
  if(ok){
    state.lastUpdated=Date.now();
    $('updated').textContent='Last updated '+fmtWhen(new Date(state.lastUpdated), plan.startTz, plan.startTag);
  }else{
    $('updated').textContent='Some live feeds did not load'+(state.lastUpdated?' · last good '+fmtWhen(new Date(state.lastUpdated), plan.startTz, plan.startTag):'');
  }
}

function refreshAll(forceWeather){
  if(state.loading) return Promise.resolve();
  state.loading=true;
  $('refresh').disabled=true;
  $('updated').textContent='Refreshing live feeds…';
  renderRadar();
  tripMap.holdView=false;
  if(forceWeather) state.weather=null;
  return Promise.all([
    loadWeather().catch(function(e){ state.weather={places:plan.weather.map(function(p){ return {name:p.name, ok:false, err:String(e.message||e), alerts:[], hourly:[]}; })}; }),
    loadRoads().catch(function(e){ state.roads={ne:{ok:false, err:String(e.message||e), events:[], signsOk:false, signs:[]}, co:{ok:false, err:String(e.message||e), events:[], signsOk:false, signs:[]}}; })
  ]).then(function(){
    renderDiagram(); renderAlerts(); renderWeather(); renderIncidents(); renderSigns(); renderCameras(); renderTiming(); renderTripMap(); renderRvWarning(); renderCorridorPlaces(); renderDaylight(); renderFuelCost();
    loadStopSunsets();
    var wxOk=state.weather && (state.weather.places||[]).some(function(p){ return p.ok; });
    var rdOk=!plan.showCorridorFeeds || (state.roads && (state.roads.ne.ok || state.roads.co.ok || state.roads.ne.signsOk || state.roads.co.signsOk));
    setStamp(wxOk||rdOk);
  }).catch(function(){
    setStamp(false);
  }).then(function(){
    state.loading=false;
    $('refresh').disabled=false;
  });
}

function openCam(i){
  var c=state.cameras[i];
  if(!c) return;
  var src=bust(c.live||c.url);
  $('lb-img').src=src;
  $('lb-img').alt=c.label+' camera';
  $('lb-cap').textContent=c.label+' · '+c.detail;
  $('lb-open').href=c.live||c.url;
  $('lightbox').hidden=false;
}
function closeCam(){ $('lightbox').hidden=true; $('lb-img').removeAttribute('src'); }

function applyStopCount(n){
  state.stopCount=clampStops(n);
  persistPlan();
  if(plan.corridor){
    applyCorridorPlan(plan.corridor, plan.fromGeo, plan.toGeo, plan.miles, plan.baseDriveMinutes||plan.driveMinutes);
  }else if(plan.fromGeo && plan.toGeo){
    plan.activeStops = generatedStopsFromExisting();
    plan.fills = fuelFills(plan.activeStops, plan.miles);
  }
  renderPlannerViews();
  if(state.specialStops.length) syncSpecialStops();
}
function generatedStopsFromExisting(){
  var coords=plan.routeCoords;
  if(coords && coords.length) return generatedStops(coords, plan.miles, state.stopCount);
  return plan.activeStops;
}

$('refresh').addEventListener('click', function(){ refreshAll(true); });
$('drive-toggle').addEventListener('click', function(){
  if(drive.active) stopDriveMode();
  else startDriveMode();
});
$('drive-follow').addEventListener('click', function(){
  drive.follow=this.getAttribute('aria-pressed')!=='true';
  this.setAttribute('aria-pressed', drive.follow?'true':'false');
  if(drive.follow && drive.lat!=null && tripMap.map){
    tripMap.holdView=true;
    tripMap.map.setView([drive.lat, drive.lon], Math.max(tripMap.map.getZoom(), 11));
  }
});
$('update-route').addEventListener('click', function(){ updateRoute({reloadLive:true}); });
$('swap-route').addEventListener('click', function(){
  var a=$('from-addr').value;
  $('from-addr').value=$('to-addr').value;
  $('to-addr').value=a;
  updateRoute({reloadLive:true});
});
$('stop-chips').addEventListener('click', function(e){
  var b=e.target.closest('[data-stops]'); if(!b) return;
  applyStopCount(b.getAttribute('data-stops'));
});
$('vehicle-chips').addEventListener('click', function(e){
  if(RV_PAGE){ state.vehicle='rv'; state.fuelType='diesel'; return; }
  var b=e.target.closest('[data-vehicle]'); if(!b) return;
  state.vehicle=b.getAttribute('data-vehicle');
  if(!state.fuelTouched) state.fuelType=defaultFuelForVehicle();
  applyVehicleDriveTime();
  persistPlan();
  renderPlannerViews();
  renderRvWarning();
});
$('fuel-chips').addEventListener('click', function(e){
  var b=e.target.closest('[data-fuel]'); if(!b) return;
  state.fuelType=b.getAttribute('data-fuel');
  state.fuelTouched=true;
  state.fuelStops=[];
  persistPlan();
  renderFuelControls();
});
$('find-fuel').addEventListener('click', function(){ findFuelStops(); });
$('fuel-assumptions').addEventListener('change', function(e){
  if(e.target && e.target.id==='tank-gal'){ state.tankGal=e.target.value; persistPlan(); renderFuelControls(); }
});
$('clearance-sec').addEventListener('change', function(e){
  if(e.target && e.target.id==='rig-height'){ state.rigHeight=e.target.value; persistPlan(); renderVehicleControls(); renderCorridorPlaces(); }
});
$('fuel-cost-sec').addEventListener('change', function(e){
  if(e.target && e.target.id==='fuel-price'){ state.fuelPrice=e.target.value; persistPlan(); renderFuelCost(); }
});
$('tow-checklist').addEventListener('change', function(e){
  var inp=e.target; if(!inp || !inp.getAttribute('data-check')) return;
  var saved=loadChecks();
  saved[inp.getAttribute('data-check')]=!!inp.checked;
  try{ localStorage.setItem(checkKey(), JSON.stringify(saved)); }catch(err){}
  renderChecklist();
});
['grade-sec','rv-services-sec','clearance-sec'].forEach(function(id){
  $(id).addEventListener('toggle', function(){ if(this.open && !state.placesLoaded) loadCorridorPlaces(); });
});
$('vehicle-assumptions').addEventListener('change', function(e){
  if(e.target && e.target.id==='boat-tow'){
    state.boatTow=!!e.target.checked;
    persistPlan();
    renderPlannerViews();
  }
});
function readVehicleAssumptions(){
  state.cruiseNormal=clampAssumption($('cruise-normal').value, state.cruiseNormal, 35, 85);
  state.cruiseRv=clampAssumption($('cruise-rv').value, state.cruiseRv, 30, 70);
  state.windWarnMph=clampAssumption($('wind-warn').value, state.windWarnMph, 15, 70);
  state.mpgSierra=clampMpg($('mpg-sierra').value, state.mpgSierra);
  state.mpgYukon=clampMpg($('mpg-yukon').value, state.mpgYukon);
  state.mpgRv=clampMpg($('mpg-rv').value, state.mpgRv);
  state.mpgBoat=$('mpg-boat').value.trim()===''?'':clampMpg($('mpg-boat').value, state.mpgBoat||9);
  if($('rig-length')) state.rigLength=$('rig-length').value.trim()||'40';
  if($('combined-length')) state.combinedLength=$('combined-length').value.trim();
  if($('rig-height-plan')) state.rigHeight=$('rig-height-plan').value.trim();
  applyVehicleDriveTime();
  if(plan) plan.fills=fuelFills(plan.activeStops, plan.miles);
  persistPlan();
  renderPlannerViews();
  renderRvWarning();
  renderCorridorPlaces();
}
$('vehicle-assumptions').addEventListener('change', function(e){
  if(!e.target || !e.target.id) return;
  if(/^(cruise-normal|cruise-rv|wind-warn|mpg-sierra|mpg-yukon|mpg-rv|mpg-boat|rig-length|combined-length|rig-height-plan)$/.test(e.target.id)) readVehicleAssumptions();
});
$('dep-chips').addEventListener('click', function(e){
  var b=e.target.closest('[data-dep]'); if(!b) return;
  state.depChoice=b.getAttribute('data-dep');
  state.depCustom='';
  $('dep-custom').value='';
  try{ localStorage.setItem('roadtrip-dep-'+trip.id, state.depChoice); }catch(err){}
  renderTiming();
});
$('dep-custom').addEventListener('input', function(){
  state.depCustom=this.value;
  renderTiming();
  renderDaylight();
});
$('road-filters').addEventListener('click', function(e){
  var b=e.target.closest('[data-road]'); if(!b) return;
  state.roadFilter=b.getAttribute('data-road');
  Array.prototype.forEach.call($('road-filters').querySelectorAll('[data-road]'), function(x){
    x.setAttribute('aria-pressed', x===b?'true':'false');
  });
  renderIncidents();
  renderTripMap();
});
$('sign-filters').addEventListener('click', function(e){
  var b=e.target.closest('[data-sign]'); if(!b) return;
  state.signFilter=b.getAttribute('data-sign');
  Array.prototype.forEach.call($('sign-filters').querySelectorAll('[data-sign]'), function(x){
    x.setAttribute('aria-pressed', x===b?'true':'false');
  });
  renderSigns();
  renderTripMap();
});
$('incidents').addEventListener('click', function(e){
  var b=e.target.closest('[data-ev]'); if(!b) return;
  var ev=(state.incidentView||[])[+b.getAttribute('data-ev')];
  if(!ev) return;
  var idx=(state.mapIncidentView||[]).findIndex(function(x){ return x.id===ev.id; });
  if(idx>=0) focusMapIncident(idx);
  else focusMapPoint(ev.lat, ev.lon);
});
$('map-tabs').addEventListener('click', function(e){
  var b=e.target.closest('[data-map-tab]'); if(!b) return;
  state.mapTab=b.getAttribute('data-map-tab');
  renderOfficialMaps();
  if(state.mapTab==='corridor' && tripMap.map) tripMap.map.invalidateSize();
});
$('map-layers').addEventListener('click', function(e){
  var b=e.target.closest('[data-map-layer]'); if(!b) return;
  state.mapLayer=b.getAttribute('data-map-layer');
  tripMap.holdView=true;
  renderTripMap();
});
$('map-incidents').addEventListener('click', function(e){
  var b=e.target.closest('[data-map-ev]'); if(!b) return;
  focusMapIncident(+b.getAttribute('data-map-ev'));
});
$('cond-strip').addEventListener('click', function(e){
  var b=e.target.closest('[data-cond-place]'); if(!b) return;
  var seg=conditionForPlace(b.getAttribute('data-cond-place'));
  if(!seg) return;
  state.mapTab='corridor';
  state.mapLayer='conditions';
  renderTripMap();
  var line=tripMap.condLines && tripMap.condLines[seg.id];
  if(line && tripMap.map){
    tripMap.holdView=true;
    tripMap.focusCond=seg.id;
    tripMap.focusEvent=null;
    try{ tripMap.map.fitBounds(line.getBounds(), {padding:[28,28], maxZoom:9}); }catch(err){}
    line.openPopup();
  }
});

var drive={active:false, follow:true, watchId:null, timer:null, marker:null, circle:null, lat:null, lon:null};
function setDriveNote(msg, isErr){
  var note=$('drive-note');
  if(!note) return;
  note.textContent=msg;
  note.className=isErr?'small err':'small muted';
}
function nextDriveStop(lat, lon){
  var dest=plan.toGeo||plan.destStop;
  if(!dest) return null;
  var remain=milesBetween(lat, lon, dest.lat, dest.lon);
  var best=null;
  var pool=activeStops().concat(plan.destStop?[plan.destStop]:[]);
  if(RV_PAGE){
    pool=pool.concat(state.fuelStops||[]);
    pool=pool.concat((window.RV_FRIENDLY_STOPS||[]));
  }
  pool.forEach(function(s){
    if(!isFinite(s.lat)||!isFinite(s.lon)) return;
    var toDest=milesBetween(s.lat, s.lon, dest.lat, dest.lon);
    if(toDest>remain-1) return;
    var ahead=milesBetween(lat, lon, s.lat, s.lon);
    if(!best || ahead<best.ahead) best={name:s.name, ahead:ahead};
  });
  if(!best) best={name:(plan.destStop&&plan.destStop.name)||plan.toAddr||'Destination', ahead:remain};
  return {next:best, remain:remain};
}
function renderDriveStatus(pos){
  var box=$('drive-status');
  if(!box) return;
  box.hidden=!drive.active;
  if(!drive.active) return;
  if(!pos){
    $('drive-next').textContent='Waiting for GPS…';
    $('drive-left').textContent='—';
    $('drive-speed').textContent='—';
    return;
  }
  var prog=nextDriveStop(pos.lat, pos.lon);
  $('drive-next').textContent=prog? (prog.next.name+' · '+Math.round(prog.next.ahead)+' mi') : '—';
  $('drive-left').textContent=prog? (Math.round(prog.remain)+' mi') : '—';
  var mph=(pos.speed!=null && isFinite(pos.speed) && pos.speed>=0) ? Math.round(pos.speed*2.23694) : null;
  $('drive-speed').textContent=mph==null?'Unavailable':(mph+' mph');
}
function ensureDriveLayers(){
  if(!tripMap.map || typeof L==='undefined') return;
  if(!drive.marker){
    drive.marker=L.marker([0,0],{icon:L.divIcon({className:'', iconSize:[18,18], iconAnchor:[9,9], html:'<div class="gps-pulse"></div>'}), zIndexOffset:1200, title:'Your location'});
    drive.circle=L.circle([0,0],{radius:30, color:'#3b82f6', weight:1, fillColor:'#3b82f6', fillOpacity:0.12, interactive:false});
  }
}
function onDrivePosition(pos){
  if(!drive.active || !pos || !pos.coords) return;
  drive.lat=pos.coords.latitude;
  drive.lon=pos.coords.longitude;
  ensureDriveLayers();
  if(drive.marker){
    drive.marker.setLatLng([drive.lat, drive.lon]);
    drive.circle.setLatLng([drive.lat, drive.lon]);
    drive.circle.setRadius(Math.max(12, pos.coords.accuracy||30));
    if(tripMap.layers){
      if(!tripMap.layers.hasLayer(drive.marker)) tripMap.layers.addLayer(drive.marker);
      if(!tripMap.layers.hasLayer(drive.circle)) tripMap.layers.addLayer(drive.circle);
    }
  }
  renderDriveStatus({lat:drive.lat, lon:drive.lon, speed:pos.coords.speed});
  setDriveNote('Location stays on this device. Auto-refresh: every 5m while Live Drive Mode is on.', false);
  if(drive.follow && tripMap.map){
    tripMap.holdView=true;
    tripMap.map.setView([drive.lat, drive.lon], Math.max(tripMap.map.getZoom(), 11), {animate:true});
  }
}
function onDriveError(err){
  var msg='GPS is unavailable right now.';
  if(err && err.code===1) msg='Location permission was denied. Live Drive Mode needs GPS to follow the trip.';
  else if(err && err.code===2) msg='GPS position is unavailable. Try again where the phone can see the sky.';
  else if(err && err.code===3) msg='GPS timed out. Live Drive Mode is still on and will keep trying.';
  setDriveNote(msg, true);
  if(err && err.code===1) stopDriveMode(msg);
}
function stopDriveMode(msg){
  drive.active=false;
  if(drive.watchId!=null && navigator.geolocation) navigator.geolocation.clearWatch(drive.watchId);
  drive.watchId=null;
  if(drive.timer){ clearInterval(drive.timer); drive.timer=null; }
  if(tripMap.layers){
    if(drive.marker) tripMap.layers.removeLayer(drive.marker);
    if(drive.circle) tripMap.layers.removeLayer(drive.circle);
  }
  $('drive-toggle').textContent='Start Live Drive Mode';
  $('drive-toggle').classList.add('primary');
  tripMap.holdView=false;
  tripMap.focusEvent=null;
  tripMap.focusCond=null;
  if(tripMap.map) drawTripMap();
  if(msg){
    $('drive-status').hidden=false;
    setDriveNote(msg, true);
  }else{
    $('drive-status').hidden=true;
  }
}
function startDriveMode(){
  if(!navigator.geolocation){
    $('drive-status').hidden=false;
    setDriveNote('This browser does not provide GPS. Live Drive Mode needs location access.', true);
    return;
  }
  drive.active=true;
  drive.follow=$('drive-follow').getAttribute('aria-pressed')!=='false';
  $('drive-toggle').textContent='Stop Live Drive Mode';
  $('drive-status').hidden=false;
  renderDriveStatus(null);
  setDriveNote('Location stays on this device. Auto-refresh: every 5m while Live Drive Mode is on.', false);
  drive.watchId=navigator.geolocation.watchPosition(onDrivePosition, onDriveError, {enableHighAccuracy:true, maximumAge:10000, timeout:15000});
  if(drive.timer) clearInterval(drive.timer);
  drive.timer=setInterval(function(){ refreshAll(true); }, 5*60*1000);
}
$('signs').addEventListener('error', function(e){
  if(e.target && e.target.tagName==='IMG'){
    var fig=e.target.closest('.sign');
    if(fig) fig.classList.add('failed');
  }
}, true);
$('cameras').addEventListener('click', function(e){
  var fig=e.target.closest('[data-cam]'); if(!fig) return;
  openCam(+fig.getAttribute('data-cam'));
});
$('cameras').addEventListener('error', function(e){
  if(e.target && e.target.tagName==='IMG'){
    var fig=e.target.closest('.cam');
    if(fig) fig.classList.add('failed');
  }
}, true);
$('radar').addEventListener('error', function(e){
  if(e.target && e.target.tagName==='IMG'){
    var cap=e.target.parentNode && e.target.parentNode.parentNode && e.target.parentNode.parentNode.querySelector('figcaption');
    if(cap) cap.textContent=cap.textContent.replace(/live NWS loop/,'loop unavailable — open the NWS radar link');
  }
}, true);
$('lb-close').addEventListener('click', closeCam);
$('lightbox').addEventListener('click', function(e){ if(e.target===$('lightbox')) closeCam(); });
$('checklist').addEventListener('change', function(e){
  var inp=e.target; if(!inp || !inp.getAttribute('data-check')) return;
  var saved=loadChecks();
  saved[inp.getAttribute('data-check')]=!!inp.checked;
  try{ localStorage.setItem(checkKey(), JSON.stringify(saved)); }catch(err){}
  renderChecklist();
});
$('from-addr').addEventListener('keydown', function(e){ if(e.key==='Enter') updateRoute({reloadLive:true}); });
$('to-addr').addEventListener('keydown', function(e){ if(e.key==='Enter') updateRoute({reloadLive:true}); });
$('home-from').addEventListener('click', function(){ useHome('from'); });
$('home-to').addEventListener('click', function(){ useHome('to'); });
$('home-base').addEventListener('change', function(){ saveHome(this.value); });
$('home-base').addEventListener('keydown', function(e){ if(e.key==='Enter'){ saveHome(this.value); this.blur(); } });
$('add-special').addEventListener('click', addTypedSpecial);
$('special-input').addEventListener('keydown', function(e){ if(e.key==='Enter') addTypedSpecial(); });
$('copy-trip').addEventListener('click', copyTripLink);
$('runza-chips').addEventListener('click', function(e){
  var b=e.target.closest('[data-runza]'); if(!b) return;
  var preset=RUNZA_PRESETS.filter(function(p){ return p.id===b.getAttribute('data-runza'); })[0];
  if(!preset) return;
  if(state.specialStops.some(function(s){ return s.id===preset.id; })) removeSpecial(preset.id);
  else addSpecialStop({id:preset.id, name:preset.name, query:preset.query, lat:preset.lat, lon:preset.lon, note:preset.note});
});
$('special-chips').addEventListener('click', function(e){
  var b=e.target.closest('[data-remove-special]'); if(!b) return;
  removeSpecial(b.getAttribute('data-remove-special'));
});
$('stops').addEventListener('click', function(e){
  var b=e.target.closest('[data-remove-special]'); if(!b) return;
  removeSpecial(b.getAttribute('data-remove-special'));
});

(function boot(){
  var stored={};
  try{ stored=JSON.parse(localStorage.getItem('roadtrip-plan-'+trip.id)||'{}')||{}; }catch(e){ stored={}; }
  var urlFrom=params.get('from');
  var urlTo=params.get('to');
  var urlStops=params.get('stops');
  var home=applyHomeParam();
  var setupHome=!!normHome(params.get('home')) && !urlFrom && !urlTo;
  var noTrip=!urlFrom && !urlTo && !stored.from && !stored.to;
  state.fromAddr=normAddr(urlFrom || ((setupHome || noTrip) && home) || stored.from || DEFAULT_FROM);
  state.toAddr=normAddr(urlTo || stored.to || DEFAULT_TO);
  state.stopCount=clampStops(urlStops || stored.stops || 2);
  if(!urlStops && !stored.stops) state.stopCount=2;
  var urlVehicle=params.get('vehicle');
  var vehicle=(urlVehicle || stored.vehicle || 'sierra').toLowerCase();
  state.vehicle=(vehicle==='yukon'||vehicle==='rv'||vehicle==='sierra')?vehicle:'sierra';
  if(RV_PAGE){ state.vehicle='rv'; state.fuelType='diesel'; state.fuelTouched=true; }
  state.cruiseNormal=clampAssumption(stored.cruiseNormal, 70, 35, 85);
  state.cruiseRv=clampAssumption(stored.cruiseRv, 65, 30, 70);
  state.windWarnMph=clampAssumption(stored.windWarnMph, 35, 15, 70);
  state.mpgSierra=clampMpg(stored.mpgSierra, 13.9);
  state.mpgYukon=clampMpg(stored.mpgYukon, 16);
  state.mpgRv=clampMpg(stored.mpgRv, 9);
  state.mpgBoat=stored.mpgBoat===''||stored.mpgBoat==null?'':clampMpg(stored.mpgBoat, '');
  state.boatTow=!!stored.boatTow;
  state.tankGal=stored.tankGal||'';
  state.rigHeight=stored.rigHeight||'';
  state.rigLength=stored.rigLength||'40';
  state.combinedLength=stored.combinedLength||'';
  state.fuelPrice=stored.fuelPrice||'';
  applySharedSettings();
  if(urlVehicle){
    var forced=urlVehicle.toLowerCase();
    if(forced==='yukon'||forced==='rv'||forced==='sierra') state.vehicle=forced;
  }
  if(RV_PAGE){ state.vehicle='rv'; state.fuelType='diesel'; state.fuelTouched=true; state.boatTow=false; }
  var urlFuel=(params.get('fuel')||'').toLowerCase();
  if(urlFuel==='gas' || urlFuel==='gasoline'){ state.fuelType='gas'; state.fuelTouched=true; }
  else if(urlFuel==='diesel'){ state.fuelType='diesel'; state.fuelTouched=true; }
  else if(stored.fuelTouched){ state.fuelType=stored.fuelType==='gas'?'gas':'diesel'; state.fuelTouched=true; }
  else state.fuelType=state.vehicle==='yukon'?'gas':'diesel';
  var urlVia=params.getAll('via').concat(params.getAll('special'));
  var rawSpecials=urlVia.length ? urlVia : (stored.special || []);
  state.specialStops=[];
  rawSpecials.forEach(function(item){
    var parsed=typeof item==='string' ? parseVia(item) : item;
    if(parsed && parsed.lat && parsed.lon) state.specialStops.push(parsed);
    else if(parsed && parsed.pending) state.specialStops.push(parsed);
  });
  try{
    var savedDep=localStorage.getItem('roadtrip-dep-'+trip.id);
    if(savedDep) state.depChoice=savedDep;
  }catch(e){}
  fillPlannerInputs();
  if(isReverseDefault(state.fromAddr, state.toAddr)) applyCorridorPlan('east');
  else applyCorridorPlan('west');
  renderAll();
  var needsLookup = !(isDefaultPair(state.fromAddr, state.toAddr) || isReverseDefault(state.fromAddr, state.toAddr));
  var pending=state.specialStops.filter(function(s){ return s.pending; });
  function afterRoute(){
    if(!pending.length) return state.specialStops.length ? syncSpecialStops({reloadLive:true}) : null;
    var chain=Promise.resolve();
    pending.forEach(function(p){
      chain=chain.then(function(){ return wait(1100).then(function(){ return geocode(p.query); }); }).then(function(geo){
        p.lat=geo.lat; p.lon=geo.lon; p.pending=false; p.note=geo.label||p.note;
      }).catch(function(){
        state.specialStops=state.specialStops.filter(function(s){ return s.id!==p.id; });
        setSpecialStatus('Could not find "'+p.query+'".');
      });
    });
    return chain.then(function(){ return syncSpecialStops({reloadLive:true}); });
  }
  if(needsLookup){
    updateRoute({reloadLive:true}).then(afterRoute);
  }else{
    persistPlan();
    var next=afterRoute();
    if(next) next.then(function(){ if(!state.specialStops.length) refreshAll(); });
    else refreshAll();
  }
  window.addEventListener('resize', function(){ if(tripMap.map) tripMap.map.invalidateSize(); });
  setInterval(function(){ refreshAll(true); }, 10*60*1000);
  window.RoadtripApp={
    syncFromInputs:function(){
      if($('from-addr')) state.fromAddr=normAddr($('from-addr').value)||state.fromAddr;
      if($('to-addr')) state.toAddr=normAddr($('to-addr').value)||state.toAddr;
      if(RV_PAGE){ state.vehicle='rv'; state.fuelType='diesel'; }
      return updateRoute({reloadLive:true});
    }
  };
})();
})();
