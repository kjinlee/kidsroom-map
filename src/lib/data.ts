import { link } from './paths';
import areasJson from '../data/areas.json';
import storesJson from '../data/stores.json';

export type Range = [number, number];
export type Day = 'weekday' | 'weekend';
export interface Price { unitMinutes: number; weekday: Range; weekend: Range }
export interface Store {
  slug: string; area: string; name: string; short: string; brand: string; branch: string;
  dong: string; address: string;
  lat: number | null; lng: number | null; price: Price | null;
  hours: string; hoursShort: string; open24: boolean; booking: string; partyOk: boolean;
  parkingFree: boolean; water: boolean; features: string[]; phone?: string;
  /** 검증된 예약 링크가 있을 때만 값을 넣으세요. 없으면 null */
  bookingUrl: string | null;
  /** 최소 이용시간·예약 단위 (확인된 경우만). 예: "1시간부터 30분 단위" */
  minUse: string | null;
  sources: { label: string; url: string }[]; checkedAt: string;
  /** 매장이 보내 준(사용 허락을 받은) 사진만. 없으면 비워 두면 썸네일 자리가 생기지 않아요. */
  photos?: Photo[];
}
export interface Photo { src: string; alt: string; credit?: string }
export interface Area { slug: string; name: string; region: string; center: [number, number]; zoom: number; aliases: string[] }

export const areas = areasJson as Area[];
export const stores = storesJson as Store[];

export const getArea = (slug: string) => areas.find((a) => a.slug === slug)!;
export const storesIn = (area: string) => stores.filter((s) => s.area === area);

/** 30분 기준으로 환산한 가격 범위 (1시간 단위 매장은 반으로 나눔) */
export function per30(s: Store, day: Day): Range | null {
  if (!s.price) return null;
  const f = 30 / s.price.unitMinutes;
  const [a, b] = s.price[day];
  return [Math.round(a * f), Math.round(b * f)];
}

export const num = (n: number) => n.toLocaleString('ko-KR');
export const won = (n: number) => num(n) + '원';
/** 시작가 표기: 범위면 "14,000원~", 하나면 "20,000원" */
export const fromPrice = (r: Range | null) => (!r ? '미확인' : won(r[0]) + (r[0] !== r[1] ? '~' : ''));
export const fmtRange = (r: Range | null) =>
  !r ? '요금 확인 필요' : r[0] === r[1] ? won(r[0]) : `${num(r[0])}~${won(r[1])}`;
/** 지도 핀용 짧은 표기: 14000 → 1.4만, 12500 → 1.25만 */
export const short = (n: number) => (n / 10000).toFixed(n % 1000 === 0 ? 1 : 2) + '만';

/** 지도·목록에서 쓰는 짧은 위치 이름 */
export const place = (s: Store) => (s.lat == null ? '위치 미확인' : s.dong.split(' · ')[0]);
/** 시설 칩 */
export function chipsOf(s: Store) {
  return [s.open24 && '24시간', s.partyOk && '단독 대관', s.parkingFree && '무료 주차', s.water && '워터룸'].filter(Boolean) as string[];
}
/** 목록 한 줄 정보: 위치 | 영업 | 시설(최대 2개) */
export function metaOf(s: Store) {
  const hours = s.open24 ? '24시간 영업' : s.hoursShort;
  const fac = [s.partyOk && '단독 대관', s.parkingFree && '무료 주차', s.water && '워터룸'].filter(Boolean) as string[];
  return [place(s), hours, ...fac.slice(0, 2)].filter(Boolean) as string[];
}

export function areaStats(list: Store[]) {
  const priced = list.filter((s) => s.price);
  const wd = priced.map((s) => ({ s, v: per30(s, 'weekday')![0] }));
  const we = priced.map((s) => ({ s, v: per30(s, 'weekend')![1] }));
  const cheapest = [...wd].sort((a, b) => a.v - b.v)[0];
  const priciest = [...we].sort((a, b) => b.v - a.v)[0];
  const avg = (k: Day) =>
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

/** 평일 가격 순위 (1부터). 요금이 없으면 null */
export function weekdayRank(s: Store, list: Store[]) {
  const v = per30(s, 'weekday')?.[0];
  if (v == null) return null;
  const prices = list.map((o) => per30(o, 'weekday')?.[0]).filter((x): x is number => x != null);
  return { rank: prices.filter((p) => p < v).length + 1, of: prices.length };
}

/** '2026-12-09' → '2026년 12월' */
export const ym = (d: string) => (d ? `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월` : '');

/** 지도·목록 스크립트로 넘길 가벼운 데이터 */
export const toClient = (list: Store[]) =>
  list.map((s) => ({
    id: s.slug,
    area: s.area,
    name: s.name,
    brand: s.brand,
    branch: s.branch,
    short: s.short,
    place: place(s),
    hours: s.hoursShort,
    lat: s.lat,
    lng: s.lng,
    wd: per30(s, 'weekday'),
    we: per30(s, 'weekend'),
    f: { open24: s.open24, party: s.partyOk, park: s.parkingFree, water: s.water },
    booking: s.bookingUrl,
    phone: s.phone ?? null,
    address: s.address || '',
    open24: s.open24,
    url: link(`/${s.area}/${s.slug}/`),
    meta: metaOf(s),
    photo: s.photos?.[0]?.src ?? null,
  }));
export type ClientStore = ReturnType<typeof toClient>[number];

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
