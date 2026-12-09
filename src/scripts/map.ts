// 지도 어댑터: 카카오맵 키가 있으면 카카오맵, 없으면 Leaflet + 오픈스트리트맵.
// 두 지도 모두 같은 메서드(setPins, fit, inView, onMove, highlight)를 제공합니다.

export type Mode = 'wd' | 'we';
export interface Pin { id: string; name: string; short?: string; lat: number; lng: number; wd: [number, number] | null; we: [number, number] | null; url: string }
export interface MapApi {
  setPins(pins: Pin[], mode: Mode, onClick: (id: string) => void): void;
  /** pad: 지도 위를 덮는 패널만큼 여백 [위, 오른쪽, 아래, 왼쪽] px */
  fit(pins: Pin[], pad?: [number, number, number, number]): void;
  panTo(lat: number, lng: number, pad?: [number, number, number, number]): void;
  resize(): void;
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
  const price = document.createElement('b');
  price.textContent = r ? short(r[0]) : '요금?';
  el.append(price);
  if (p.short) {
    const nm = document.createElement('span');
    nm.textContent = p.short;
    el.append(nm);
  }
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
  const map = L.map(el, { scrollWheelZoom: true, zoomControl: false }).setView(center, zoom);
  if (window.matchMedia('(min-width: 900px)').matches) L.control.zoom({ position: 'bottomright' }).addTo(map);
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
    fit(pins, pad = [60, 40, 60, 40]) {
      if (!pins.length) return;
      const b = L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number]));
      map.fitBounds(b, { paddingTopLeft: [pad[3], pad[0]], paddingBottomRight: [pad[1], pad[2]], maxZoom: 15 });
    },
    panTo(lat, lng, pad = [0, 0, 0, 0]) {
      // 패널에 가리지 않는 영역의 가운데로 이동
      const size = map.getSize();
      const target = L.point((pad[3] + size.x - pad[1]) / 2, (pad[0] + size.y - pad[2]) / 2);
      const cur = map.latLngToContainerPoint([lat, lng]);
      map.panBy(cur.subtract(target), { animate: true });
    },
    resize: () => map.invalidateSize(),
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
  if (window.matchMedia('(min-width: 900px)').matches) map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.BOTTOMRIGHT);
  let overlays: any[] = [];
  const els = new Map<string, HTMLElement>();
  return {
    setPins(pins, mode, onClick) {
      overlays.forEach((o) => o.setMap(null)); overlays = []; els.clear();
      for (const p of pins) {
        const node = pinEl(p, mode);
        node.addEventListener('click', () => onClick(p.id));
        els.set(p.id, node);
        overlays.push(new kakao.maps.CustomOverlay({ position: new kakao.maps.LatLng(p.lat, p.lng), content: node, yAnchor: 1.15, clickable: true, map }));
      }
    },
    fit(pins, pad = [60, 40, 60, 40]) {
      if (!pins.length) return;
      const b = new kakao.maps.LatLngBounds();
      pins.forEach((p) => b.extend(new kakao.maps.LatLng(p.lat, p.lng)));
      map.setBounds(b, pad[0], pad[1], pad[2], pad[3]);
    },
    panTo(lat, lng, pad = [0, 0, 0, 0]) {
      const proj = map.getProjection();
      const el2 = map.getNode() as HTMLElement;
      const cur = proj.containerPointFromCoords(new kakao.maps.LatLng(lat, lng));
      const tx = (pad[3] + el2.clientWidth - pad[1]) / 2, ty = (pad[0] + el2.clientHeight - pad[2]) / 2;
      map.panBy(cur.x - tx, cur.y - ty);
    },
    resize: () => map.relayout(),
    inView: (lat, lng) => map.getBounds().contain(new kakao.maps.LatLng(lat, lng)),
    onMove: (cb) => kakao.maps.event.addListener(map, 'idle', cb),
    highlight(id) { for (const [k, n] of els) n.classList.toggle('on', k === id); },
  };
}
