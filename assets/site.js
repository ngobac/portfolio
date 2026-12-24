// Page behaviour. The 3D scene lives in scene.js and is loaded after first paint.
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
$('.inmsg').append($('#msg').cloneNode(true));$('.inmsg .msg').removeAttribute('id');

(function () {
  'use strict';
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Language: English is in the HTML, Vietnamese in data-vi ─────────── */
  var vi = document.querySelectorAll('[data-vi]');
  vi.forEach(function (el) { el.dataset.en = el.innerHTML; });
  function setLang(lang) {
    vi.forEach(function (el) { el.innerHTML = lang === 'vi' ? el.dataset.vi : el.dataset.en; });
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-vi-ph]').forEach(function (el) { if (!el.dataset.enPh) el.dataset.enPh = el.placeholder; el.placeholder = lang === 'vi' ? el.dataset.viPh : el.dataset.enPh; });
    document.querySelectorAll('.pinm').forEach(function (m) { m.textContent = lang === 'vi' ? m.dataset.viT : m.dataset.enT; });
    document.querySelectorAll('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)); });
    dispatchEvent(new Event('langchange'));
    try { localStorage.setItem('bn-lang', lang); } catch (e) {}
  }
  document.querySelectorAll('[data-set-lang]').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.setLang); }); });
  var saved = null; try { saved = localStorage.getItem('bn-lang'); } catch (e) {}
  if (saved === 'vi' || (!saved && /^vi\b/i.test(navigator.language || ''))) setLang('vi');

  /* ── Reveal on scroll ───────────────────────────────────────────────── */
  var rv = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }); }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { if (reduced) el.classList.add('in'); else rv.observe(el); });

  /* ── 3D explorer iframe: only loaded where it is shown (tablet and up) ── */
  var xpFrame = document.querySelector('.xp-frame iframe');
  if (xpFrame && matchMedia('(min-width: 768px)').matches) xpFrame.src = xpFrame.dataset.src;

  /* ── Lead form: posts to a Google Apps Script web app that logs the lead
        and emails the owner. With no endpoint set, or when sending fails, it
        falls back to email and keeps what the visitor typed. */
  var LEAD_ENDPOINT = '';   // paste the Apps Script web app URL (…/exec) here
  var form = document.getElementById('lead-form'), fmsg = document.getElementById('form-msg');
  var t0 = Date.now();
  function isVi() { return document.documentElement.lang === 'vi'; }
  function say(en, v, err) { fmsg.textContent = isVi() ? v : en; fmsg.classList.toggle('err', !!err); }
  // the mail app may not open (webmail users), so always leave a way to copy the request
  function viaMail(body, failed) {
    if (failed) say('Could not send right now. Copy your request and email bacngo7877@gmail.com, or message me on Zalo. ', 'Chưa gửi được. Bạn chép nội dung rồi gửi tới bacngo7877@gmail.com, hoặc nhắn Zalo cho tôi. ', true);
    else say('Your email app should open with the request filled in; press Send there. If nothing opened, copy it and email bacngo7877@gmail.com. ', 'Ứng dụng email sẽ mở sẵn nội dung, bạn bấm Gửi ở đó. Nếu không thấy mở, hãy chép nội dung và gửi tới bacngo7877@gmail.com. ');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'copyreq'; b.textContent = isVi() ? 'Chép nội dung' : 'Copy request';
    b.onclick = function () { navigator.clipboard.writeText(body).then(function () { b.textContent = isVi() ? 'Đã chép' : 'Copied'; }, function () { b.textContent = 'bacngo7877@gmail.com'; }); };
    fmsg.appendChild(b);
  }
  document.querySelectorAll('[data-svc]').forEach(function (a) { a.addEventListener('click', function () { form.elements.service.value = a.dataset.svc; }); });
  form.addEventListener('input', function (e) { if (e.target.value.trim()) e.target.removeAttribute('aria-invalid'); });
  addEventListener('langchange', function () { if (fmsg.classList.contains('err')) say('', ''); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = Object.fromEntries(new FormData(form).entries()), bad = null;
    ['name', 'contact', 'message'].forEach(function (k) { var empty = !d[k].trim(), el = form.elements[k]; el.setAttribute('aria-invalid', String(empty)); if (empty && !bad) bad = el; });
    if (bad) { say('Please fill in your name, a contact and a short note.', 'Vui lòng nhập tên, cách liên hệ và mô tả ngắn.', true); bad.focus(); return; }
    if (d.website || Date.now() - t0 < 3000) { say('Thanks!', 'Cảm ơn bạn!'); return; }   // bot trap
    d.lang = document.documentElement.lang; d.page = location.href;
    var body = 'Name: ' + d.name + '\nContact: ' + d.contact + '\nService: ' + d.service + '\n\n' + d.message;
    var mail = 'mailto:bacngo7877@gmail.com?subject=' + encodeURIComponent('Project inquiry: ' + d.service) + '&body=' + encodeURIComponent(body);
    if (!LEAD_ENDPOINT) { viaMail(body); location.href = mail; return; }
    var btn = form.querySelector('[type=submit]'); btn.disabled = true;
    say('Sending…', 'Đang gửi…');
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
    fetch(LEAD_ENDPOINT, { method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r.ok) throw new Error(r.error || 'failed');
        form.reset(); say('Thanks! Your request has reached me. I will reply soon.', 'Cảm ơn bạn! Yêu cầu đã tới tôi, tôi sẽ phản hồi sớm.');
      })
      .catch(function () { viaMail(body, true); })
      .finally(function () { clearTimeout(timer); btn.disabled = false; });
  });

  /* ── Footprint map: MapLibre globe, loaded only when the section approaches ── */
  var geoBox = document.getElementById('geo-map'), geoMsg = document.getElementById('geo-msg'), geoTip = document.getElementById('geo-tip');
  var VIEWS = {
    world:      { center: [62, 30], zoom: 1.35, pitch: 0, bearing: 0 },
    vietnam:    { center: [109.2, 14.8], zoom: innerWidth < 640 ? 4.0 : 4.65, pitch: 35, bearing: -6 },
    dongnai:    { center: [107.18, 11.12], zoom: innerWidth < 640 ? 7.6 : 8.25, pitch: 52, bearing: -14 },
    kratie:     { center: [106.02, 12.49], zoom: 7.2, pitch: 30, bearing: 0 },
    khammouane: { center: [104.95, 17.45], zoom: 7.0, pitch: 30, bearing: 0 }
  };
  var HOME = [107.24, 10.93], EU = [4.48, 51.92];
  function greatCircle(a, b, n) {
    var r = Math.PI / 180, out = [];
    var p1 = [a[0] * r, a[1] * r], p2 = [b[0] * r, b[1] * r];
    var v1 = [Math.cos(p1[1]) * Math.cos(p1[0]), Math.cos(p1[1]) * Math.sin(p1[0]), Math.sin(p1[1])];
    var v2 = [Math.cos(p2[1]) * Math.cos(p2[0]), Math.cos(p2[1]) * Math.sin(p2[0]), Math.sin(p2[1])];
    var w = Math.acos(v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]);
    for (var i = 0; i <= n; i++) {
      var t = i / n, k1 = Math.sin((1 - t) * w) / Math.sin(w), k2 = Math.sin(t * w) / Math.sin(w);
      var x = k1 * v1[0] + k2 * v2[0], y = k1 * v1[1] + k2 * v2[1], z = k1 * v1[2] + k2 * v2[2];
      out.push([Math.atan2(y, x) / r, Math.atan2(z, Math.sqrt(x * x + y * y)) / r]);
    }
    return out;
  }
  function loadAsset(tag, attrs) { return new Promise(function (ok, no) { var el = document.createElement(tag); Object.assign(el, attrs); el.onload = ok; el.onerror = no; document.head.appendChild(el); }); }
  var mapStarted = false;
  function startMap() {
    if (mapStarted) return; mapStarted = true;
    Promise.all([
      loadAsset('link', { rel: 'stylesheet', href: 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css' }),
      loadAsset('script', { src: 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js' }),
      fetch('data/visited-provinces.json').then(function (r) { return r.ok ? r.json() : { provinces: [] }; }).catch(function () { return { provinces: [] }; })
    ]).then(function (res) { buildMap(res[2].provinces || [], res[2].places || []); })
      .catch(function () { geoMsg.innerHTML = '<span>Map could not load on this network.</span>'; });
  }
  function buildMap(visited, places) {
    if (!window.maplibregl || !maplibregl.supported || (maplibregl.supported && !maplibregl.supported())) { /* v5 has no supported(); fall through */ }
    var map;
    try {
      map = new maplibregl.Map({
        container: geoBox,
        style: {
          version: 8,
          projection: { type: 'globe' },
          sky: { 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] },
          sources: {},
          layers: [{ id: 'ocean', type: 'background', paint: { 'background-color': '#cfe2e4' } }]
        },
        center: VIEWS.world.center, zoom: VIEWS.world.zoom,
        cooperativeGestures: true, maxPitch: 70,
        attributionControl: { compact: true, customAttribution: 'Vietnam 2025 administrative boundaries · Natural Earth · GeoNames' }
      });
    } catch (e) { geoMsg.innerHTML = '<span>Your browser cannot display WebGL maps.</span>'; return; }
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.on('load', function () {
      geoMsg.hidden = true;
      map.addSource('world', { type: 'geojson', data: 'data/world-110m.geojson' });
      map.addSource('vn', { type: 'geojson', data: 'data/vn-provinces-2025.geojson', promoteId: 'ma_tinh' });
      map.addSource('dn', { type: 'geojson', data: 'data/dongnai-communes-2025.geojson', promoteId: 'ma_xa' });
      map.addSource('arc', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: greatCircle(HOME, EU, 96) } } });
      map.addLayer({ id: 'world-fill', type: 'fill', source: 'world', paint: { 'fill-color': '#f6f3e7' } });
      map.addLayer({ id: 'world-line', type: 'line', source: 'world', paint: { 'line-color': '#cbc3b1', 'line-width': 0.6 } });
      // the world outline is coarser than the province data: cover the gaps along Vietnam's land border
      map.addSource('seam', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: {"type":"MultiLineString","coordinates":[[[104.33,10.49],[105.2,10.89],[106.25,10.96],[105.81,11.57],[107.49,12.34],[107.61,13.54],[107.38,14.2]],[[107.38,14.2],[107.56,15.2],[107.31,15.91],[106.56,16.6],[105.93,17.49],[105.09,18.67],[103.9,19.27],[104.18,19.62],[104.82,19.89],[104.44,20.76],[103.2,20.77],[102.75,21.68],[102.17,22.46]],[[102.17,22.46],[102.71,22.71],[103.5,22.7],[104.48,22.82],[105.33,23.35],[105.81,22.98],[106.73,22.79],[106.57,22.22],[107.04,21.81],[108.05,21.55]]]} } });
      map.addLayer({ id: 'seam', type: 'line', source: 'seam', layout: { 'line-join': 'round' }, paint: { 'line-color': '#f6f3e7', 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 3, 6, 8, 192] } });
      var isVisited = ['in', ['get', 'ma_tinh'], ['literal', visited]];
      map.addLayer({ id: 'vn-fill', type: 'fill', source: 'vn', paint: {
        'fill-color': ['case', ['boolean', ['feature-state', 'hover'], false], '#86d9b0', ['==', ['get', 'ma_tinh'], '75'], '#0b7a50', isVisited, '#6ccf9e', '#bfe6cf'],
        'fill-opacity': 0.95 } });
      map.addLayer({ id: 'vn-line', type: 'line', source: 'vn', paint: { 'line-color': '#0b5a3e', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.4, 7, 1.2] } });
      map.addLayer({ id: 'dn-3d', type: 'fill-extrusion', source: 'vn', filter: ['==', ['get', 'ma_tinh'], '75'], minzoom: 4, maxzoom: 7.4,
        paint: { 'fill-extrusion-color': '#0b7a50', 'fill-extrusion-height': 22000, 'fill-extrusion-opacity': 0.9 } });
      map.addLayer({ id: 'dn-fill', type: 'fill', source: 'dn', minzoom: 7, paint: {
        'fill-color': ['case', ['boolean', ['feature-state', 'hover'], false], '#34d399', '#a7e3c5'], 'fill-opacity': 0.75 } });
      map.addLayer({ id: 'dn-line', type: 'line', source: 'dn', minzoom: 7, paint: { 'line-color': '#065f46', 'line-width': 0.7 } });
      map.addLayer({ id: 'arc', type: 'line', source: 'arc', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#e8920c', 'line-width': 2.5, 'line-dasharray': [0, 4, 3] } });
      map.addSource('places', { type: 'geojson', data: { type: 'FeatureCollection', features: places.map(function (q) { return { type: 'Feature', properties: { name: q[2] }, geometry: { type: 'Point', coordinates: [q[0], q[1]] } }; }) } });
      map.addLayer({ id: 'places', type: 'circle', source: 'places', minzoom: 3.2, paint: { 'circle-color': '#ffd166', 'circle-stroke-color': '#0b2a1d', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3.5, 2.4, 5, 4, 8, 7], 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 3.5, 0.8, 6, 1.5], 'circle-pitch-alignment': 'viewport' } });
      if (visited.length > 1) document.getElementById('lg-visited').hidden = false;
      if (places.length) document.getElementById('lg-places').hidden = false;

      // animated dashes along the supply-chain arc
      if (!reduced) {
        var seq = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
        var step = 0; setInterval(function () { if (!document.hidden && map.getLayer('arc')) { map.setPaintProperty('arc', 'line-dasharray', seq[step]); step = (step + 1) % seq.length; } }, 80);
      }

      // markers (HTML, so no glyph server is needed)
      var euEl = null, projEls = [];
      [[HOME, 'Dong Nai · home base', '', 'dongnai', 'Đồng Nai · nơi làm việc'], [[106.02, 12.49], 'Kratie · EUDR', '', 'kratie', 'Kratie · EUDR'], [[104.95, 17.45], 'Khammouane · land suitability', '', 'khammouane', 'Khammouane · thích nghi đất'], [EU, 'EU buyers', 'eu', 'world', 'Bên mua EU']].forEach(function (m) {
        var el = document.createElement('button'); el.type = 'button'; el.setAttribute('aria-label', m[1]); el.title = m[1]; el.className = 'pinm ' + m[2]; el.dataset.enT = m[1]; el.dataset.viT = m[4]; el.textContent = document.documentElement.lang === 'vi' ? m[4] : m[1];
        el.addEventListener('click', function () { go(m[3]); });
        new maplibregl.Marker({ element: el, anchor: 'left', offset: [-6, 0] }).setLngLat(m[0]).addTo(map);
        if (m[2] === 'eu') euEl = el; else if (m[3] !== 'dongnai') projEls.push(el);
      });
      // the EU marker sits on the far side of the globe in regional views: hide it there
      function euVis() { var z = map.getZoom(); if (euEl) euEl.style.display = z > 2.6 ? 'none' : ''; projEls.forEach(function (e) { e.style.display = z < 3.2 ? 'none' : ''; }); }
      map.on('zoom', euVis); euVis();

      // hover: province, then commune when zoomed into Dong Nai
      var hov = { vn: null, dn: null };
      function setHover(src, id) { if (hov[src] !== null) map.setFeatureState({ source: src, id: hov[src] }, { hover: false }); hov[src] = id; if (id !== null) map.setFeatureState({ source: src, id: id }, { hover: true }); }
      map.on('mousemove', function (e) {
        var near = [[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], town = map.queryRenderedFeatures(near, { layers: ['places'] })[0];
        var f = town || map.queryRenderedFeatures(e.point, { layers: ['dn-fill', 'vn-fill'] })[0];
        if (!f) { setHover('vn', null); setHover('dn', null); geoTip.style.opacity = 0; map.getCanvas().style.cursor = ''; return; }
        var p = f.properties;
        if (town) { setHover('vn', null); setHover('dn', null); geoTip.innerHTML = p.name + '<small>' + (document.documentElement.lang === 'vi' ? 'đã đi' : 'travelled') + '</small>'; }
        else if (f.layer.id === 'dn-fill') { setHover('vn', null); setHover('dn', f.id); geoTip.innerHTML = p.ten_xa + '<small>' + p.loai + ' · Đồng Nai</small>'; }
        else { setHover('dn', null); setHover('vn', f.id); geoTip.innerHTML = p.ten_tinh + '<small>' + p.loai + (visited.indexOf(p.ma_tinh) >= 0 ? (document.documentElement.lang === 'vi' ? ' · đã đi' : ' · travelled') : '') + '</small>'; }
        geoTip.style.transform = 'translate(' + (e.point.x + 14) + 'px,' + (e.point.y + 12) + 'px)'; geoTip.style.opacity = 1;
      });
      map.on('mouseout', function () { setHover('vn', null); setHover('dn', null); geoTip.style.opacity = 0; });

      // first time the map is seen: fly from the world to Vietnam
      if (!reduced) setTimeout(function () { if (!userMoved) go('vietnam', 5200); }, 1600);
    });
    var userMoved = false;
    map.on('dragstart', function () { userMoved = true; });
    var btns = document.querySelectorAll('.geo-side [data-view]');
    function go(key, ms) {
      var v = VIEWS[key]; userMoved = true;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === key)); });
      if (reduced) map.jumpTo(v); else map.flyTo(Object.assign({ duration: ms || 2600, essential: true }, v));
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.view); }); });
  }
  new IntersectionObserver(function (es) { if (es[0].isIntersecting) startMap(); }, { rootMargin: '400px 0px' }).observe(geoBox);

})();

/* header, menu, mobile bar */
{const burger=$('#burger'),drawer=$('#drawer'),set=o=>{drawer.hidden=!o;burger.setAttribute('aria-expanded',o)};
burger.onclick=()=>set(drawer.hidden);drawer.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>set(false)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden){set(false);burger.focus()}});
const contact=$('#contact');let inBody=false,inContact=false;const bar=()=>$('#mbar').classList.toggle('show',inBody&&!inContact);
new IntersectionObserver(e=>{inBody=e[0].isIntersecting;bar()},{rootMargin:'0px 0px -50% 0px'}).observe($('#body'));new IntersectionObserver(e=>{inContact=e[0].isIntersecting;bar()}).observe(contact);
const map={};$$('.menu a').forEach(a=>map[a.hash.slice(1)]=a);const spy=new IntersectionObserver(es=>es.forEach(e=>map[e.target.id]?.classList.toggle('here',e.isIntersecting)),{rootMargin:'-45% 0px -50% 0px'});
Object.keys(map).forEach(i=>{const s=document.getElementById(i);if(s)spy.observe(s)})}

/* the descent: scroll position drives the camera */
const S=$$('.stage'),links=$$('.rail a'),rail=$('#rail'),end=$('#body'),tag=$('#tag'),mk=$$('.mk:not(.mud)'),mud=$$('.mud'),veil=$('#veil'),head=$('#hdr');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,mobile=innerWidth<761;
let tops=[],vh=1;const measure=()=>{vh=innerHeight;tops=S.map(s=>s.offsetTop);tops.push(end.offsetTop)};
const ss=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
function where(){const y=scrollY;let i=0;while(i<S.length-1&&y>=tops[i+1])i++;const len=tops[i+1]-tops[i],hold=i?Math.max(0,len-vh*1.05):0;return i===S.length-1?i:i+ss((y-tops[i]-hold)/(len-hold))}
let endTop=1e6,target=0,seen=true,kick=()=>{};
function onScroll(){target=where();const n=Math.round(target);document.body.dataset.stage=n;S.forEach((s,i)=>{const r=s.getBoundingClientRect();s.classList.toggle('on',r.top<vh*.38&&r.bottom>vh*.62)});
  links.forEach((a,i)=>i+1===n?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));const e=endTop=end.getBoundingClientRect().top;rail.classList.toggle('show',target>.5&&e>vh*.75);S[0].style.setProperty('--o',Math.max(0,1-Math.max(0,scrollY-tops[0]-vh*.06)/(vh*.42)).toFixed(3));head.classList.toggle('solid',target>.3);seen=e>0;document.body.classList.toggle('past',!seen);if(calm)kick()}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{measure();onScroll()});addEventListener('load',()=>{measure();onScroll()});document.fonts?.ready.then(()=>{measure();onScroll()});measure();onScroll();
const put=(e,x,y,o)=>{e.style.opacity=o;if(o>.01)e.style.transform=`translate(${x}px,${y}px)`};
const mudPanel=$('#ground .panel'),clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
function onFrame(f){const fade=clampN((endTop/vh-.8)/.2,0,1),P=f.mud&&mudPanel.getBoundingClientRect();mud.forEach(e=>{const m=f.mud?.[e.dataset.k];if(!m){e.style.opacity=0;return}const w=e.offsetWidth,k=e.dataset.k,h=e.offsetHeight,x=k==='wall'||k[0]==='s'?m.x-w/2:m.x+7,y=k==='wall'?m.y-h-4:k[0]==='s'?m.y+4:m.y-h/2,lim=mobile?P.top-6:innerHeight,X=clampN(x,4,innerWidth-w-(mobile&&k[0]==='s'?26:3)),hit=y+h>lim||X<P.right+4&&X+w>P.left&&y<P.bottom&&y+h>P.top;put(e,X,y,hit?0:f.mud.a*fade)});
  veil.style.opacity=f.veil;put(tag,f.lossAt?.x||0,f.lossAt?.y||0,f.lossAt?f.loss:0);
  mk.forEach((e,i)=>{const m=f.marks[i];if(!m){e.style.opacity=0;return}const t=m.h.toFixed(1);e.textContent=(document.documentElement.lang==='vi'?t.replace('.',','):t)+' m';put(e,m.x-e.offsetWidth/2,m.y-42,m.x>(mobile?40:540)&&m.y>70?f.markA:0)})}
const canGL=(()=>{try{return!!document.createElement('canvas').getContext('webgl2')}catch{return false}})();
const fallback=()=>{document.body.classList.add('nogl');$('#gl').classList.remove('on')};
$('#gl').addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
if(!canGL)fallback();else import('./scene.js').then(m=>m.start($('#gl'),{mobile,onFrame})).then(sc=>{
  $('#gl').classList.add('on');const mouse={x:0,y:0};if(!mobile&&!calm)addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=e.clientY/innerHeight*2-1},{passive:true});
  if(calm){kick=()=>{const p=Math.round(target);sc.state.scan=p>=1?1.15:-.1;sc.state.loss=p>=2?1:0;sc.state.sweep=p===3?9:-122;sc.draw(p,10,8,mouse,true)};kick();addEventListener('resize',kick);addEventListener('langchange',kick);return}
  let last=performance.now(),t=0,slow=0,cnt=0;window.__sc=sc;
  requestAnimationFrame(function loop(now){requestAnimationFrame(loop);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;if(document.hidden||!seen)return;t+=dt;sc.draw(target,dt,t,mouse);
    if(raw<1.5){slow+=raw;if(++cnt===40){const avg=slow/40;if(avg>.036){if(sc.setDpr(.8)<1)sc.lighter()}slow=cnt=0}}});
}).catch(e=>{console.error('3D scene unavailable:',e);fallback()});

$('#copy').onclick=async e=>{const b=e.currentTarget,o=b.textContent;try{await navigator.clipboard.writeText('bacngo7877@gmail.com');b.textContent=document.documentElement.lang==='vi'?'Đã chép':'Copied'}catch{b.textContent='bacngo7877@gmail.com'}setTimeout(()=>b.textContent=o,1800)};
