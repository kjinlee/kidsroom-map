import { link } from './paths';
import areasJson from '../data/areas.json';
import storesJson from '../data/stores.json';

import { estimate, comparable, DEFAULT_COND, type Fee, type Cond, type Estimate } from './fee';

export type Kind = '일반' | '대형' | '체험형' | '무인 대관' | '공공';
export const KINDS: Kind[] = ['일반', '대형', '체험형', '무인 대관'];
export interface Store {
  slug: string; area: string; name: string; short: string; brand: string; branch: string;
  dong: string; address: string; kind: Kind;
  lat: number | null; lng: number | null;
  /** 요금 모델. 공개 요금이 없으면 null */
  fee: Fee | null;
  /** 요금표 아래 메모 (짧은 명사형) */
  notes: string[];
  hours: string; hoursShort: string; open24: boolean; booking: string; partyOk: boolean;
  parkingFree: boolean; water: boolean; features: string[]; phone?: string;
  /** 검증된 예약 링크가 있을 때만 값을 넣으세요. 없으면 null */
  bookingUrl: string | null;
  minUse: string | null;
  sources: { label: string; url: string }[]; checkedAt: string;
  /** 매장이 보내 준(사용 허락을 받은) 사진만 */
  photos?: Photo[];
}
export interface Photo { src: string; alt: string; credit?: string }
export interface Area { slug: string; name: string; region: string; center: [number, number]; zoom: number; aliases: string[] }

export const areas = areasJson as Area[];
export const stores = storesJson as Store[];

export const getArea = (slug: string) => areas.find((a) => a.slug === slug)!;
export const storesIn = (area: string) => stores.filter((s) => s.area === area);

/** 기본 조건(아이 1 · 보호자 1 · 2시간 · 평일 등) 예상 총액 */
export const est = (s: Store, c: Cond = DEFAULT_COND): Estimate => estimate(s.fee, c);
export const isComparable = (s: Store, c: Cond = DEFAULT_COND) => comparable(s.fee, est(s, c));
/** 비교 가능한 매장을 총액 낮은 순으로 (비교 불가는 뒤로) */
export function byTotal(list: Store[], c: Cond = DEFAULT_COND) {
  const v = (s: Store) => (isComparable(s, c) ? est(s, c).t! : Infinity);
  return [...list].sort((x, y) => v(x) - v(y) || (x.kind === '공공' ? 1 : 0) - (y.kind === '공공' ? 1 : 0));
}
export const num = (n: number) => n.toLocaleString('ko-KR');
export const won = (n: number) => num(n) + '원';
/** 지도·목록에서 쓰는 짧은 위치 이름 */
export const place = (s: Store) => s.dong.split(' · ')[0] || '위치 미확인';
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

export function areaStats(list: Store[], c: Cond = DEFAULT_COND) {
  const cmp = byTotal(list, c).filter((s) => isComparable(s, c));
  const vals = cmp.map((s) => est(s, c).t!);
  return {
    count: list.length,
    comparableCount: cmp.length,
    cheapest: cmp[0] ? { s: cmp[0], v: vals[0] } : null,
    priciest: cmp.length ? { s: cmp[cmp.length - 1], v: vals[vals.length - 1] } : null,
    avg: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length / 100) * 100 : 0,
    ranked: cmp,
    byKind: (k: Kind) => list.filter((s) => s.kind === k),
    free: list.filter((s) => s.fee?.model === 'free'),
    open24: list.filter((s) => s.open24),
    party: list.filter((s) => s.partyOk),
    water: list.filter((s) => s.water),
    lastChecked: list.map((s) => s.checkedAt).sort().at(-1) ?? '',
  };
}

/** 기본 조건 총액 순위 (1부터). 비교 불가면 null */
export function totalRank(s: Store, list: Store[], c: Cond = DEFAULT_COND) {
  if (!isComparable(s, c)) return null;
  const v = est(s, c).t!;
  const vals = list.filter((o) => isComparable(o, c)).map((o) => est(o, c).t!);
  return { rank: vals.filter((x) => x < v).length + 1, of: vals.length };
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
    kind: s.kind,
    fee: s.fee,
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
