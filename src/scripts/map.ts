// 지도 어댑터: 카카오맵 키가 있으면 카카오맵, 없으면 Leaflet + 오픈스트리트맵.
// 두 지도 모두 같은 메서드(setPins, fit, inView, onMove, highlight)를 제공합니다.

export type Mode = 'wd' | 'we';
export interface Pin { id: string; name: string; lat: number; lng: number; wd: [number, number] | null; we: [number, number] | null; url: string }
export interface MapApi {
  setPins(pins: Pin[], mode: Mode, onClick: (id: string) => void): void;
  fit(pins: Pin[]): void;
  inView(lat: number, lng: number): boolean;
  onMove(cb: () => void): void;
  highlight(id: string | null): void;
}

const short = (n: number) => (n / 10000).toFixed(1).replace(/\.0$/, '') + '만';

/** 가격 말풍선 핀 요소 */
export function pinEl(p: Pin, mode: Mode): HTMLElement {
  const r = p[mode];
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `ppin ${mode}` + (r ? '' : ' unk');
  el.dataset.id = p.id;
  el.setAttribute('aria-label', `${p.name} ${r ? (mode === 'wd' ? '평일' : '주말') + ' 30분 ' + r[0].toLocaleString('ko-KR') + '원부터' : '요금 확인 필요'}`);
  el.textContent = r ? short(r[0]) : '?';
  return el;
}

export async function createMap(el: HTMLElement, center: [number, number], zoom: number): Promise<MapApi> {
  const key = import.meta.env.PUBLIC_KAKAO_MAP_KEY as string | undefined;
  if (key) {
    try { return await kakaoMap(el, center, zoom, key); } catch (e) { console.warn('카카오맵을 불러오지 못해 기본 지도로 바꿉니다.', e); }
  }
  return leafletMap(el, center, zoom);
}

async function leafletMap(el: HTMLElement, center: [number, number], zoom: number): Promise<MapApi> {
  const L = (await import('leaflet')).default;
  await import('leaflet/dist/leaflet.css');
  const map = L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView(center, zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  let layer = L.layerGroup().addTo(map);
  const els = new Map<string, HTMLElement>();
  return {
    setPins(pins, mode, onClick) {
      layer.clearLayers(); els.clear();
      for (const p of pins) {
        const node = pinEl(p, mode);
        node.addEventListener('click', (e) => { e.stopPropagation(); onClick(p.id); });
        els.set(p.id, node);
        L.marker([p.lat, p.lng], {
          icon: L.divIcon({ className: 'ppin-wrap', html: node, iconSize: [0, 0], iconAnchor: [0, 0] }),
          keyboard: false,
        }).addTo(layer);
      }
    },
    fit(pins) {
      if (pins.length === 1) map.setView([pins[0].lat, pins[0].lng], 15);
      else if (pins.length > 1) map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])), { padding: [48, 48], maxZoom: 15 });
    },
    inView: (lat, lng) => map.getBounds().contains([lat, lng]),
    onMove: (cb) => map.on('moveend', cb),
    highlight(id) { for (const [k, n] of els) n.classList.toggle('on', k === id); },
  };
}

declare global { interface Window { kakao: any } }

function loadKakao(key: string): Promise<any> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.maps) return window.kakao.maps.load(() => resolve(window.kakao));
    const s = document.createElement('script');
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
    s.onload = () => window.kakao.maps.load(() => resolve(window.kakao));
    s.onerror = reject;
    document.head.append(s);
  });
}

async function kakaoMap(el: HTMLElement, center: [number, number], zoom: number, key: string): Promise<MapApi> {
  const kakao = await loadKakao(key);
  const level = Math.max(1, Math.min(14, 19 - zoom)); // Leaflet 줌 → 카카오 레벨 대략 변환
  const map = new kakao.maps.Map(el, { center: new kakao.maps.LatLng(center[0], center[1]), level });
  map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);
  let overlays: any[] = [];
  const els = new Map<string, HTMLElement>();
  return {
    setPins(pins, mode, onClick) {
      overlays.forEach((o) => o.setMap(null)); overlays = []; els.clear();
      for (const p of pins) {
        const node = pinEl(p, mode);
        node.addEventListener('click', () => onClick(p.id));
        els.set(p.id, node);
        overlays.push(new kakao.maps.CustomOverlay({ position: new kakao.maps.LatLng(p.lat, p.lng), content: node, yAnchor: 1.3, clickable: true, map }));
      }
    },
    fit(pins) {
      if (!pins.length) return;
      const b = new kakao.maps.LatLngBounds();
      pins.forEach((p) => b.extend(new kakao.maps.LatLng(p.lat, p.lng)));
      map.setBounds(b, 48, 48, 48, 48);
    },
    inView: (lat, lng) => map.getBounds().contain(new kakao.maps.LatLng(lat, lng)),
    onMove: (cb) => kakao.maps.event.addListener(map, 'idle', cb),
    highlight(id) { for (const [k, n] of els) n.classList.toggle('on', k === id); },
  };
}
