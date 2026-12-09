import { link } from './paths';
import areasJson from '../data/areas.json';
import storesJson from '../data/stores.json';

export type Range = [number, number];
export interface Price { unitMinutes: number; weekday: Range; weekend: Range }
export interface Store {
  slug: string; area: string; name: string; short: string; dong: string; address: string;
  lat: number | null; lng: number | null; price: Price | null;
  hours: string; open24: boolean; booking: string; partyOk: boolean;
  parkingFree: boolean; water: boolean; features: string[]; phone?: string;
  sources: { label: string; url: string }[]; checkedAt: string;
}
export interface Area { slug: string; name: string; region: string; center: [number, number]; zoom: number; aliases: string[] }

export const areas = areasJson as Area[];
export const stores = storesJson as Store[];

export const getArea = (slug: string) => areas.find((a) => a.slug === slug)!;
export const storesIn = (area: string) => stores.filter((s) => s.area === area);

/** 30분 기준으로 환산한 가격 범위 (1시간 단위 매장은 반으로 나눔) */
export function per30(s: Store, day: 'weekday' | 'weekend'): Range | null {
  if (!s.price) return null;
  const f = 30 / s.price.unitMinutes;
  const [a, b] = s.price[day];
  return [Math.round(a * f), Math.round(b * f)];
}

export const won = (n: number) => n.toLocaleString('ko-KR') + '원';
export const fmtRange = (r: Range | null) =>
  !r ? '요금 확인 필요' : r[0] === r[1] ? won(r[0]) : `${r[0].toLocaleString('ko-KR')}~${won(r[1])}`;
/** 지도 핀용 짧은 표기: 17000 → 1.7만 */
export const short = (n: number) => (n / 10000).toFixed(n % 10000 === 0 ? 0 : 1).replace(/\.0$/, '') + '만';

export function areaStats(list: Store[]) {
  const priced = list.filter((s) => s.price);
  const wd = priced.map((s) => ({ s, v: per30(s, 'weekday')![0] }));
  const we = priced.map((s) => ({ s, v: per30(s, 'weekend')![1] }));
  const cheapest = wd.sort((a, b) => a.v - b.v)[0];
  const priciest = we.sort((a, b) => b.v - a.v)[0];
  const avg = (k: 'weekday' | 'weekend') =>
    priced.length ? Math.round(priced.reduce((t, s) => t + per30(s, k)![0], 0) / priced.length / 100) * 100 : 0;
  return {
    count: list.length,
    pricedCount: priced.length,
    cheapest,
    priciest,
    avgWeekday: avg('weekday'),
    avgWeekend: avg('weekend'),
    open24: list.filter((s) => s.open24),
    party: list.filter((s) => s.partyOk),
    water: list.filter((s) => s.water),
    lastChecked: list.map((s) => s.checkedAt).sort().at(-1) ?? '',
  };
}

/** '2026-12-09' → '2026년 12월' */
export const ym = (d: string) => (d ? `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월` : '');

/** 지도·목록 스크립트로 넘길 가벼운 데이터 */
export const toClient = (list: Store[]) =>
  list.map((s) => ({
    id: s.slug,
    name: s.name,
    short: s.short,
    dong: s.dong,
    hours: s.hours,
    lat: s.lat,
    lng: s.lng,
    wd: per30(s, 'weekday'),
    we: per30(s, 'weekend'),
    url: link(`/${s.area}/${s.slug}/`),
  }));

/** 받침에 따라 조사 고르기: josa('꾸러기점','이','가') → '꾸러기점이' */
export function josa(word: string, withBatchim: string, without: string) {
  const ch = word.trim().slice(-1);
  const digitBatchim: Record<string, boolean> = { '0': true, '1': true, '2': false, '3': true, '4': false, '5': false, '6': true, '7': true, '8': true, '9': false };
  let has: boolean;
  if (ch in digitBatchim) has = digitBatchim[ch];
  else {
    const c = ch.charCodeAt(0);
    has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : false;
  }
  return word + (has ? withBatchim : without);
}
