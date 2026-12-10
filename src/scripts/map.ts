// 지도 어댑터
//  - PUBLIC_NAVER_MAP_KEY_ID 가 있으면 네이버 지도 (PUBLIC_NAVER_MAP_STYLE_ID 가 있으면 스타일 에디터 회색 스타일)
//  - 없고 PUBLIC_KAKAO_MAP_KEY 가 있으면 카카오맵
//  - 둘 다 없으면 Leaflet + 오픈스트리트맵 (회색조 필터)
// 세 지도 모두 같은 메서드를 제공합니다.

export type Mode = 'wd' | 'we';
export type Pad = [number, number, number, number]; // 위, 오른쪽, 아래, 왼쪽
export interface Pin {
  id: string; name: string; short: string; lat: number; lng: number;
  /** 말풍선 글자 (예: "16,000", "56,000~"). null 이면 요금 미확인 */
  text: string | null;
  /** 화면읽기용 설명 */
  aria?: string;
}
export interface View { lat: number; lng: number; zoom: number }
export interface MapApi {
  kind: 'naver' | 'kakao' | 'leaflet';
  setPins(pins: Pin[], lowIds: Set<string>, onClick: (id: string) => void): void;
  /** 주소 → 좌표 (네이버 지도 + Geocoding 사용 설정일 때만) */
  geocode?(address: string): Promise<{ lat: number; lng: number } | null>;
  highlight(id: string | null): void;
  hover(id: string | null): void;
  fit(pins: Pin[], pad: Pad): void;
  panTo(lat: number, lng: number, pad: Pad): void;
  inView(lat: number, lng: number): boolean;
  onMove(cb: () => void): void;
  resize(): void;
  getView(): View;
  setView(v: View): void;
}

/** 가격 마커 버튼: 말풍선(금액) + 매장명 */
export function pinEl(p: Pin, low: boolean): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'ppin' + (p.text ? '' : ' unk') + (low ? ' low' : '');
  el.dataset.id = p.id;
  el.setAttribute('aria-label', `${p.name}, ${p.aria ?? p.text ?? '요금 미확인'}${low ? ', 최저' : ''}`);
  const pb = document.createElement('span');
  pb.className = 'pb';
  if (low) { const l = document.createElement('span'); l.className = 'pl'; l.textContent = '최저'; pb.append(l); }
  const b = document.createElement('b');
  b.textContent = p.text ?? '요금 미확인';
  pb.append(b);
  const n = document.createElement('span');
  n.className = 'pn';
  n.textContent = p.short;
  el.append(pb, n);
  return el;
}

function wrap(node: HTMLElement) {
  const w = document.createElement('div');
  w.className = 'ppin-wrap';
  w.style.position = 'relative';
  w.style.width = '0';
  w.style.height = '0';
  w.append(node);
  return w;
}

const env = import.meta.env as Record<string, string | undefined>;

// 진단 모드: 주소 뒤에 ?debug=1 → 지도 불러오는 과정을 화면에 표시 (휴대폰에서 원인 확인용)
const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
let dbgBox: HTMLElement | null = null;
export function dbg(msg: string) {
  if (!DEBUG) return;
  if (!dbgBox) {
    dbgBox = document.createElement('pre');
    dbgBox.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99999;margin:0;padding:10px;max-height:45vh;overflow:auto;background:rgba(0,0,0,.85);color:#7CFC9A;font:12px/1.5 ui-monospace,monospace;border-radius:8px;white-space:pre-wrap;word-break:break-all';
    document.body.append(dbgBox);
  }
  dbgBox.textContent += `${new Date().toLocaleTimeString('ko-KR')} ${msg}\n`;
}
if (DEBUG) {
  try { sessionStorage.removeItem('krm-naver-fail'); } catch {}
  window.addEventListener('error', (e) => {
    const t = e.target as HTMLElement | null;
    if (t && t.tagName === 'SCRIPT') dbg('스크립트 못 받음: ' + ((t as HTMLScriptElement).src || '').split('?')[0]);
    else if (e.message) dbg('오류: ' + e.message + (e.filename ? ` (${e.filename.split('/').pop()}:${e.lineno})` : ''));
  }, true);
  window.addEventListener('unhandledrejection', (e) => dbg('오류(promise): ' + String((e as PromiseRejectionEvent).reason)));
}

export async function createMap(el: HTMLElement, center: [number, number], zoom: number): Promise<MapApi> {
  const naverKey = env.PUBLIC_NAVER_MAP_KEY_ID;
  const kakaoKey = env.PUBLIC_KAKAO_MAP_KEY;
  let naverFailed = false;
  try { naverFailed = sessionStorage.getItem('krm-naver-fail') === '1'; } catch {}
  dbg(`주소 ${location.host}${location.pathname}`);
  dbg(`네이버 키 ${naverKey ? `있음 (${naverKey.length}자, ${naverKey.slice(0, 3)}…)` : '없음'} · 지오코더 ${env.PUBLIC_NAVER_GEOCODER === '1' ? '켬' : '끔'} · 스타일 ${env.PUBLIC_NAVER_MAP_STYLE_ID ? '있음' : '없음'}`);
  if (naverFailed) dbg('이번 방문에서 네이버 인증 실패 기록 있음 → 기본 지도');
  if (naverKey && !naverFailed) {
    try { return await naverMap(el, center, zoom, naverKey, env.PUBLIC_NAVER_MAP_STYLE_ID, env.PUBLIC_NAVER_GEOCODER === '1'); }
    catch (e) { console.warn('네이버 지도를 불러오지 못해 기본 지도로 바꿉니다.', e); dbg('네이버 지도 실패: ' + String((e as Error)?.message || e)); }
  }
  if (kakaoKey) {
    try { return await kakaoMap(el, center, zoom, kakaoKey); }
    catch (e) { console.warn('카카오맵을 불러오지 못해 기본 지도로 바꿉니다.', e); }
  }
  dbg('기본 지도(오픈스트리트맵) 사용');
  return leafletMap(el, center, zoom);
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('script load failed: ' + src));
    document.head.append(s);
  });
}

/** 공통: 마커 엘리먼트 관리 */
function pinStore() {
  const els = new Map<string, HTMLButtonElement>();
  let sel: string | null = null;
  let hov: string | null = null;
  const paint = () => { for (const [k, n] of els) { n.classList.toggle('on', k === sel); n.classList.toggle('hover', k === hov); } };
  return {
    set(id: string, n: HTMLButtonElement) { els.set(id, n); },
    clear() { els.clear(); },
    highlight(id: string | null) { sel = id; paint(); },
    hover(id: string | null) { hov = id; paint(); },
    repaint: paint,
  };
}

// ---------------- Leaflet + OSM (회색조) ----------------
async function leafletMap(el: HTMLElement, center: [number, number], zoom: number): Promise<MapApi> {
  const L = (await import('leaflet')).default;
  await import('leaflet/dist/leaflet.css');
  el.classList.add('map-gray');
  const map = L.map(el, { zoomControl: false, attributionControl: true }).setView(center, zoom);
  if (window.matchMedia('(min-width: 900px)').matches) L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const layer = L.layerGroup().addTo(map);
  const ps = pinStore();
  return {
    kind: 'leaflet',
    setPins(pins, lowIds, onClick) {
      layer.clearLayers(); ps.clear();
      for (const p of pins) {
        const node = pinEl(p, lowIds.has(p.id));
        node.addEventListener('click', (e) => { e.stopPropagation(); onClick(p.id); });
        ps.set(p.id, node);
        L.marker([p.lat, p.lng], {
          icon: L.divIcon({ className: 'ppin-wrap', html: node, iconSize: [0, 0], iconAnchor: [0, 0] }),
          keyboard: false,
        }).addTo(layer);
      }
      ps.repaint();
    },
    highlight: ps.highlight,
    hover: ps.hover,
    fit(pins, pad) {
      if (!pins.length) return;
      const b = L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number]));
      map.fitBounds(b, { paddingTopLeft: [pad[3], pad[0]], paddingBottomRight: [pad[1], pad[2]], maxZoom: 15 });
    },
    panTo(lat, lng, pad) {
      const size = map.getSize();
      const target = L.point((pad[3] + size.x - pad[1]) / 2, (pad[0] + size.y - pad[2]) / 2);
      const cur = map.latLngToContainerPoint([lat, lng]);
      map.panBy(cur.subtract(target), { animate: true });
    },
    inView: (lat, lng) => map.getBounds().contains([lat, lng]),
    onMove: (cb) => map.on('moveend', cb),
    resize: () => map.invalidateSize(),
    getView: () => { const c = map.getCenter(); return { lat: c.lat, lng: c.lng, zoom: map.getZoom() }; },
    setView: (v) => map.setView([v.lat, v.lng], v.zoom, { animate: false }),
  };
}

// ---------------- 네이버 지도 ----------------
declare global { interface Window { naver: any; kakao: any } }

async function naverMap(el: HTMLElement, center: [number, number], zoom: number, key: string, styleId?: string, geocoder = false): Promise<MapApi> {
  // 인증 실패(키·서비스 URL·API 선택 문제) 시: 이번 방문 동안은 기본 지도로 다시 열기
  (window as any).navermap_authFailure = () => {
    console.warn('네이버 지도 인증 실패: Client ID, Web 서비스 URL, Dynamic Map 선택을 확인하세요.');
    dbg('네이버 인증 실패 (navermap_authFailure). Client ID · Web 서비스 URL · Dynamic Map 선택 확인');
    if (DEBUG) return;
    try { sessionStorage.setItem('krm-naver-fail', '1'); } catch {}
    location.reload();
  };
  if (!window.naver?.maps) {
    const sub = [styleId && 'gl', geocoder && 'geocoder'].filter(Boolean).join(',');
    const url = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(key)}${sub ? `&submodules=${sub}` : ''}`;
    dbg('네이버 스크립트 요청: ' + url.replace(key, key.slice(0, 3) + '…'));
    await loadScript(url);
    dbg('네이버 스크립트 받음 · naver.maps ' + (window.naver?.maps ? '있음' : '없음'));
  }
  const N = window.naver.maps;
  const desk = window.matchMedia('(min-width: 900px)').matches;
  const opts: any = {
    center: new N.LatLng(center[0], center[1]),
    zoom,
    zoomControl: desk,
    zoomControlOptions: { position: N.Position.RIGHT_BOTTOM },
    mapDataControl: false,
    scaleControl: false,
  };
  if (styleId) { opts.gl = true; opts.customStyleId = styleId; }
  const map = new N.Map(el, opts);
  dbg('네이버 지도 생성 완료');
  N.Event.once?.(map, 'init', () => dbg('네이버 지도 init 이벤트'));
  N.Event.once?.(map, 'tilesloaded', () => dbg('네이버 지도 타일 표시됨 ✓'));
  if (DEBUG) {
    const r = el.getBoundingClientRect();
    dbg(`지도 영역 ${Math.round(r.width)}×${Math.round(r.height)}`);
    N.Event.addListener(map, 'idle', () => { const c = map.getCenter(); dbg(`보기 중심 ${c.lat().toFixed(4)}, ${c.lng().toFixed(4)} · 줌 ${map.getZoom()}`); });
  }
  let markers: any[] = [];
  const ps = pinStore();
  return {
    kind: 'naver',
    setPins(pins, lowIds, onClick) {
      dbg(`핀 ${pins.length}개`);
      markers.forEach((m) => m.setMap(null)); markers = []; ps.clear();
      for (const p of pins) {
        const node = pinEl(p, lowIds.has(p.id));
        ps.set(p.id, node);
        const m = new N.Marker({ position: new N.LatLng(p.lat, p.lng), map, icon: { content: wrap(node), anchor: new N.Point(0, 0) } });
        N.Event.addListener(m, 'click', () => onClick(p.id));
        markers.push(m);
      }
      ps.repaint();
    },
    highlight: ps.highlight,
    hover: ps.hover,
    fit(pins, pad) {
      if (!pins.length) return;
      if (pins.length === 1) { map.setCenter(new N.LatLng(pins[0].lat, pins[0].lng)); map.setZoom(15); return; }
      const first = new N.LatLng(pins[0].lat, pins[0].lng);
      const b = new N.LatLngBounds(first, first);
      pins.forEach((p) => b.extend(new N.LatLng(p.lat, p.lng)));
      map.fitBounds(b, { top: pad[0], right: pad[1], bottom: pad[2], left: pad[3] });
    },
    panTo(lat, lng, pad) {
      // 점을 지도 가운데에 둔 뒤, 패널에 가리지 않는 영역의 가운데로 옮김
      map.setCenter(new N.LatLng(lat, lng));
      map.panBy(new N.Point(-(pad[3] - pad[1]) / 2, -(pad[0] - pad[2]) / 2));
    },
    inView: (lat, lng) => map.getBounds().hasLatLng(new N.LatLng(lat, lng)),
    onMove: (cb) => N.Event.addListener(map, 'idle', cb),
    resize: () => N.Event.trigger(map, 'resize'),
    getView: () => { const c = map.getCenter(); return { lat: c.lat(), lng: c.lng(), zoom: map.getZoom() }; },
    setView: (v) => { map.setCenter(new N.LatLng(v.lat, v.lng)); map.setZoom(v.zoom, false); },
    geocode: (address) => new Promise((res) => {
      if (!N.Service?.geocode) { res(null); return; }
      N.Service.geocode({ query: address }, (status: any, r: any) => {
        const a = status === N.Service.Status.OK ? r?.v2?.addresses?.[0] : null;
        res(a ? { lat: Number(a.y), lng: Number(a.x) } : null);
      });
    }),
  };
}

// ---------------- 카카오맵 ----------------
async function kakaoMap(el: HTMLElement, center: [number, number], zoom: number, key: string): Promise<MapApi> {
  if (!window.kakao?.maps) await loadScript(`https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`);
  const kakao = await new Promise<any>((res) => window.kakao.maps.load(() => res(window.kakao)));
  const toLevel = (z: number) => Math.max(1, Math.min(14, 19 - z));
  const map = new kakao.maps.Map(el, { center: new kakao.maps.LatLng(center[0], center[1]), level: toLevel(zoom) });
  if (window.matchMedia('(min-width: 900px)').matches) map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.BOTTOMRIGHT);
  let overlays: any[] = [];
  const ps = pinStore();
  return {
    kind: 'kakao',
    setPins(pins, lowIds, onClick) {
      overlays.forEach((o) => o.setMap(null)); overlays = []; ps.clear();
      for (const p of pins) {
        const node = pinEl(p, lowIds.has(p.id));
        node.addEventListener('click', () => onClick(p.id));
        ps.set(p.id, node);
        overlays.push(new kakao.maps.CustomOverlay({ position: new kakao.maps.LatLng(p.lat, p.lng), content: wrap(node), xAnchor: 0, yAnchor: 0, clickable: true, map }));
      }
      ps.repaint();
    },
    highlight: ps.highlight,
    hover: ps.hover,
    fit(pins, pad) {
      if (!pins.length) return;
      const b = new kakao.maps.LatLngBounds();
      pins.forEach((p) => b.extend(new kakao.maps.LatLng(p.lat, p.lng)));
      map.setBounds(b, pad[0], pad[1], pad[2], pad[3]);
    },
    panTo(lat, lng, pad) {
      map.setCenter(new kakao.maps.LatLng(lat, lng));
      map.panBy(-(pad[3] - pad[1]) / 2, -(pad[0] - pad[2]) / 2);
    },
    inView: (lat, lng) => map.getBounds().contain(new kakao.maps.LatLng(lat, lng)),
    onMove: (cb) => kakao.maps.event.addListener(map, 'idle', cb),
    resize: () => map.relayout(),
    getView: () => { const c = map.getCenter(); return { lat: c.getLat(), lng: c.getLng(), zoom: 19 - map.getLevel() }; },
    setView: (v) => { map.setLevel(toLevel(v.zoom)); map.setCenter(new kakao.maps.LatLng(v.lat, v.lng)); },
  };
}
