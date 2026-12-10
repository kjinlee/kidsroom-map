// 목록·카드·상세가 함께 쓰는 작은 기능: 저장(하트), 영업 상태, 거리 표시

// ---------- 저장 (로그인 없이 이 기기에만) ----------
const SAVE_KEY = 'krm-saved';
export function savedIds(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(SAVE_KEY) || '[]')); } catch { return new Set(); }
}
function setSaved(ids: Set<string>) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify([...ids])); } catch {}
}
export function paintSaves(root: ParentNode = document) {
  const ids = savedIds();
  root.querySelectorAll<HTMLButtonElement>('[data-save]').forEach((b) => {
    const on = ids.has(b.dataset.save!);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? '저장 취소' : '저장');
  });
}
let bound = false;
export function bindSaves() {
  if (bound) return;
  bound = true;
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-save]');
    if (!b) return;
    e.preventDefault();
    const ids = savedIds();
    const id = b.dataset.save!;
    ids.has(id) ? ids.delete(id) : ids.add(id);
    setSaved(ids);
    paintSaves();
    document.dispatchEvent(new CustomEvent('krm:saved', { detail: { id, on: ids.has(id) } }));
  });
  paintSaves();
}

// ---------- 영업 상태 (운영시간 문자열 기준, 보는 사람 기기 시각) ----------
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function hoursStatus(hours: string, open24: boolean, now = new Date()): string {
  if (open24) return '24시간 영업';
  const r = /(\d{1,2})(?::(\d{2}))?\s*[–~-]\s*(\d{1,2})(?::(\d{2}))?/.exec(hours || '');
  if (!r) return hours || '';
  const open = Number(r[1]) * 60 + Number(r[2] || 0);
  let close = Number(r[3]) * 60 + Number(r[4] || 0);
  if (close <= open) close += 1440;
  let t = now.getHours() * 60 + now.getMinutes();
  if (t < open && close > 1440 && t + 1440 < close) t += 1440;
  if (t >= open && t < close) return `영업 중 · ${fmt(close % 1440 === 0 && close > 0 ? 1440 : close % 1440)} 종료`;
  if (t < open) return `영업 전 · ${fmt(open)} 시작`;
  return '영업 종료';
}
export function paintHours(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-hours]').forEach((el) => {
    const t = hoursStatus(el.dataset.hours || '', el.dataset.open24 === '1');
    if (t) el.textContent = t;
  });
}

// ---------- 거리 ----------
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export const fmtDist = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)}km`);
export function paintDistances(pos: { lat: number; lng: number } | null, root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-lat]').forEach((el) => {
    const d = el.querySelector<HTMLElement>('[data-dist]');
    if (!d) return;
    const lat = Number(el.dataset.lat), lng = Number(el.dataset.lng);
    if (!pos || !el.dataset.lat) { d.hidden = true; return; }
    d.textContent = fmtDist(distanceM(pos, { lat, lng }));
    d.hidden = false;
  });
}
