// 요금 모델과 "우리 가족 예상 총액" 계산 (서버·브라우저 공용)
// 일반 키즈카페(아이 시간 요금 + 보호자)와 무인 대관(방 하나 시간 요금)을 같은 기준으로 비교하려고 만든 모듈.

export type DayKey = 'wd' | 'we';
export interface Cond { k: number; g: number; h: number; day: DayKey }
export const DEFAULT_COND: Cond = { k: 1, g: 1, h: 2, day: 'wd' };

export type Fee =
  /** 아이 시간권(시간별 표) + 보호자 */
  | { model: 'hourly'; kid: Record<DayKey, Record<string, number>>; guardian: number; guardianWe?: number; extra10?: number; guardianFreeWithDrink?: boolean; guardianDrink?: boolean }
  /** 아이 이용권(평일 3시간권·종일권 등) + 보호자 */
  | { model: 'pass'; kid: Record<DayKey, number>; hours: Record<DayKey, number | null>; guardian: number; guardianWe?: number; extra10?: number; adultLabel?: string }
  /** 체험 프로그램 1회 + 보호자 */
  | { model: 'program'; kid: Record<DayKey, number>; guardian: number; guardianDrink?: boolean }
  /** 방 하나 대관 (인원 무관). unit 분 단위 요금 */
  | { model: 'room'; unit: number; price: Record<DayKey, [number, number]> }
  /** 시간 묶음 대관 (예: 4시간 단위) */
  | { model: 'block'; hours: number; price: Record<DayKey, number> }
  | { model: 'free'; note: string };

export interface Estimate {
  /** 예상 총액 (비교 불가면 null) */
  t: number | null;
  /** 범위일 때 최대값 */
  hi: number | null;
  /** 금액 내역 한 줄 */
  br: string;
  /** 조건 칩 */
  flags: string[];
}

const n = (v: number) => v.toLocaleString('ko-KR');

export function estimate(fee: Fee | null | undefined, c: Cond): Estimate {
  if (!fee) return { t: null, hi: null, br: '요금 미확인', flags: [] };
  const kidPart = (p: number) => (c.k > 1 ? `아이 ${n(p)}×${c.k}` : `아이 ${n(p)}`);
  switch (fee.model) {
    case 'hourly': {
      const table = fee.kid[c.day];
      const hrs = Object.keys(table).map(Number).sort((a, b) => a - b);
      const flags: string[] = [];
      let kid: number;
      const fit = hrs.find((h) => h >= c.h);
      if (fit != null) {
        kid = table[String(fit)];
        if (fit !== c.h) flags.push(`${fit}시간권`);
      } else {
        const max = hrs[hrs.length - 1];
        kid = table[String(max)];
        if (fee.extra10) { kid += fee.extra10 * 6 * (c.h - max); flags.push(`${max}시간 + 초과 요금`); }
        else flags.push(`최대 ${max}시간`);
      }
      const g = c.day === 'we' && fee.guardianWe != null ? fee.guardianWe : fee.guardian;
      if (fee.guardianDrink) flags.push('보호자 음료 포함');
      if (fee.guardianFreeWithDrink) flags.push('음료 주문 시 보호자 무료');
      return { t: kid * c.k + g * c.g, hi: null, br: `${kidPart(kid)} + 보호자 ${n(g)}${c.g > 1 ? `×${c.g}` : ''}`, flags };
    }
    case 'pass': {
      const ph = fee.hours[c.day];
      let kid = fee.kid[c.day];
      const flags = [ph == null ? '종일권' : `${ph}시간권`];
      if (ph != null && c.h > ph) {
        if (fee.extra10) { kid += fee.extra10 * 6 * (c.h - ph); flags[0] = `${ph}시간 + 초과 요금`; }
        else flags[0] = `최대 ${ph}시간`;
      }
      const g = c.day === 'we' && fee.guardianWe != null ? fee.guardianWe : fee.guardian;
      const gl = fee.adultLabel ?? '보호자';
      return { t: kid * c.k + g * c.g, hi: null, br: `${kidPart(kid)} + ${gl} ${n(g)}${c.g > 1 ? `×${c.g}` : ''}`, flags };
    }
    case 'program': {
      const kid = fee.kid[c.day];
      const flags = ['체험 프로그램'];
      if (fee.guardianDrink) flags.push('보호자 음료 포함');
      return { t: kid * c.k + fee.guardian * c.g, hi: null, br: `${kidPart(kid)} + 보호자 ${n(fee.guardian)}${c.g > 1 ? `×${c.g}` : ''}`, flags };
    }
    case 'room': {
      const [lo, hi] = fee.price[c.day];
      const units = Math.max(1, Math.ceil((c.h * 60) / fee.unit));
      const unitLabel = fee.unit === 60 ? '1시간' : `${fee.unit}분`;
      return {
        t: lo * units,
        hi: hi !== lo ? hi * units : null,
        br: `${unitLabel} ${n(lo)}${hi !== lo ? `~${n(hi)}` : ''} × ${units}`,
        flags: ['인원 무관'],
      };
    }
    case 'block': {
      const p = fee.price[c.day];
      return { t: c.h <= fee.hours ? p : null, hi: null, br: `${fee.hours}시간 ${n(p)}`, flags: [`${fee.hours}시간 단위`] };
    }
    case 'free':
      return { t: 0, hi: null, br: '무료', flags: [fee.note] };
  }
}

/** 비교 순위에 넣을 수 있는지 (무료 공공시설·시간 묶음 초과 등은 제외) */
export const comparable = (fee: Fee | null | undefined, e: Estimate) => !!fee && fee.model !== 'free' && e.t != null;

/** 지도 핀·목록용 금액 표기 */
export const fmtTotal = (e: Estimate) => (e.t == null ? '요금 미확인' : n(e.t) + (e.hi ? '~' : ''));

export const condLabel = (c: Cond) => `아이 ${c.k} · 보호자 ${c.g} · ${c.h}시간`;
export const dayLabel = (d: DayKey) => (d === 'wd' ? '평일' : '주말');
