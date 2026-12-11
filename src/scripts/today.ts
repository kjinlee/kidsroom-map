// 오늘 추천: Open-Meteo(키 없음) 예보·대기질 → 실내/야외 판단 → 장소 고르기 (브라우저 전용)
export interface Place { slug: string; name: string; kind: string; indoor: boolean; free: boolean; info: string; water?: string; waterMonths?: number[]; onlyMonths?: number[]; closed?: number[] }
export interface Cafe { name: string; kind: string; url: string; wd: number | null; we: number | null; hi: boolean }
export interface Day { date: Date; code: number; tmax: number; tmin: number; pop: number; pm10: number | null; pm25: number | null }
export interface Verdict { indoor: boolean; title: string; reason: string; icon: 'rain' | 'snow' | 'sun' | 'cloud' | 'dust' | 'hot' | 'cold'; tone: string }

const CACHE = 'krm-wx-v1';

export async function forecast(lat: number, lng: number): Promise<Day[]> {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE) || 'null');
    if (c && Date.now() - c.t < 30 * 60 * 1000) return c.d.map((d: any) => ({ ...d, date: new Date(d.date) }));
  } catch {}
  const q = `latitude=${lat}&longitude=${lng}&timezone=Asia%2FSeoul`;
  const [wx, aq] = await Promise.all([
    fetch(`https://api.open-meteo.com/v1/forecast?${q}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7`).then((r) => r.json()),
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&hourly=pm10,pm2_5&forecast_days=5`).then((r) => r.json()).catch(() => null),
  ]);
  // 대기질: 낮(9–18시) 최고값
  const pmDay = (key: 'pm10' | 'pm2_5', date: string) => {
    if (!aq?.hourly) return null;
    const v = (aq.hourly.time as string[]).map((t, i) => [t, aq.hourly[key][i]] as [string, number]).filter(([t, x]) => t.startsWith(date) && +t.slice(11, 13) >= 9 && +t.slice(11, 13) <= 18 && x != null).map(([, x]) => x);
    return v.length ? Math.max(...v) : null;
  };
  const d: Day[] = (wx.daily.time as string[]).map((t, i) => ({
    date: new Date(t + 'T12:00:00+09:00'),
    code: wx.daily.weather_code[i], tmax: wx.daily.temperature_2m_max[i], tmin: wx.daily.temperature_2m_min[i],
    pop: wx.daily.precipitation_probability_max[i] ?? 0,
    pm10: pmDay('pm10', t), pm25: pmDay('pm2_5', t),
  }));
  try { sessionStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), d })); } catch {}
  return d;
}

/** 우리나라 기준(환경부) 미세먼지 등급: 0 좋음 1 보통 2 나쁨 3 매우나쁨 */
export function dustGrade(pm10: number | null, pm25: number | null) {
  const g10 = pm10 == null ? -1 : pm10 <= 30 ? 0 : pm10 <= 80 ? 1 : pm10 <= 150 ? 2 : 3;
  const g25 = pm25 == null ? -1 : pm25 <= 15 ? 0 : pm25 <= 35 ? 1 : pm25 <= 75 ? 2 : 3;
  return Math.max(g10, g25);
}
export const DUST = ['좋음', '보통', '나쁨', '매우 나쁨'];

const sky = (code: number) => (code >= 95 ? '뇌우' : code >= 71 && code <= 86 && code !== 80 && code !== 81 && code !== 82 ? '눈' : code >= 51 ? '비' : code >= 45 ? '안개' : code >= 3 ? '흐림' : code >= 1 ? '구름 조금' : '맑음');

export function verdict(d: Day): Verdict & { sky: string; dust: number } {
  const s = sky(d.code), dust = dustGrade(d.pm10, d.pm25);
  const wet = d.code >= 51 || d.pop >= 60;
  if (wet) return { indoor: true, title: '실내', reason: `${s === '흐림' || s === '구름 조금' || s === '맑음' ? '비' : s} 가능성 ${d.pop}%`, icon: s === '눈' ? 'snow' : 'rain', tone: 'rain', sky: s, dust };
  if (dust >= 2) return { indoor: true, title: '실내', reason: `미세먼지 ${DUST[dust]}`, icon: 'dust', tone: 'dust', sky: s, dust };
  if (d.tmax >= 33) return { indoor: true, title: '실내', reason: `낮 최고 ${Math.round(d.tmax)}°`, icon: 'hot', tone: 'hot', sky: s, dust };
  if (d.tmax <= 2) return { indoor: true, title: '실내', reason: `낮 최고 ${Math.round(d.tmax)}°`, icon: 'cold', tone: 'cold', sky: s, dust };
  return { indoor: false, title: '야외', reason: s, icon: s === '맑음' || s === '구름 조금' ? 'sun' : 'cloud', tone: 'sun', sky: s, dust };
}

/** 그날 갈 수 있는 곳만 (계절 · 휴무) */
export function openOn(p: Place, date: Date) {
  const m = date.getMonth() + 1, wd = date.getDay();
  if (p.onlyMonths && !p.onlyMonths.includes(m)) return false;
  if (p.closed?.includes(wd)) return false;
  return true;
}

export interface Pick { name: string; kind: string; sub: string; price: string; free: boolean; href: string }
const naver = (name: string) => `https://map.naver.com/p/search/${encodeURIComponent('동탄 ' + name)}`;

export function pick(v: ReturnType<typeof verdict>, date: Date, places: Place[], cafes: Cafe[], n = 3): Pick[] {
  const m = date.getMonth() + 1;
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  const open = places.filter((p) => openOn(p, date));
  const out: Pick[] = [];
  const pl = (p: Place): Pick => {
    const water = p.water && p.waterMonths?.includes(m);
    return { name: p.name, kind: p.kind, sub: water ? `${p.water} · ${p.info.split(' · ')[0]}` : p.info, price: '무료', free: true, href: naver(p.name) };
  };
  const cafe = (c: Cafe): Pick => {
    const v2 = weekend ? c.we : c.wd;
    return { name: c.name, kind: c.kind, sub: `${weekend ? '주말' : '평일'} 2시간 · 아이 1 · 보호자 1`, price: v2 == null ? '요금 미확인' : v2.toLocaleString('ko-KR') + '원' + (c.hi ? '~' : ''), free: false, href: c.url };
  };
  if (v.indoor) {
    open.filter((p) => p.indoor).slice(0, 1).forEach((p) => out.push(pl(p)));
    const cs = cafes.filter((c) => (weekend ? c.we : c.wd) != null).sort((a, b) => (weekend ? a.we! - b.we! : a.wd! - b.wd!));
    cs.slice(0, n - out.length).forEach((c) => out.push(cafe(c)));
  } else {
    const outs = open.filter((p) => !p.indoor).sort((a, b) => Number(!!b.waterMonths?.includes(m) || !!b.onlyMonths) - Number(!!a.waterMonths?.includes(m) || !!a.onlyMonths));
    outs.slice(0, n).forEach((p) => out.push(pl(p)));
  }
  return out;
}

export function more(v: ReturnType<typeof verdict>, date: Date, places: Place[], cafes: Cafe[]) {
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  const open = places.filter((p) => openOn(p, date));
  const all = pick({ ...v, indoor: false }, date, places, cafes, 99);
  const freeIn = open.filter((p) => p.indoor).map((p) => pick({ ...v, indoor: true }, date, [p], [], 1)[0]);
  const cs = pick({ ...v, indoor: true }, date, [], cafes, 99);
  return { outdoor: all, freeIndoor: freeIn, cafes: cs, weekend };
}

export const ICONS: Record<string, string> = {
  rain: '<path d="M7 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15M9 18l-1 2M13 18l-1 2M17 18l-1 2" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  snow: '<path d="M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 14M9 18h.01M13 19h.01M17 18h.01" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  sun: '<circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  cloud: '<path d="M7 17a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 17z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
  dust: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  hot: '<path d="M12 4v10.5a3 3 0 1 1-2 0V4a1 1 0 0 1 2 0z" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M15 6h3M15 9h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  cold: '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
};
export const TONE: Record<string, [string, string]> = {
  rain: ['#EEF3FA', '#3D6FB6'], dust: ['#F3F1EE', '#8A6D5A'], hot: ['#FBF0EA', '#C4572B'], cold: ['#EEF2F6', '#5B7083'], sun: ['#FBF6E6', '#C98F00'],
};
export const dayName = (d: Date, i: number) => (i === 0 ? '오늘' : i === 1 ? '내일' : ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] + '요일');
