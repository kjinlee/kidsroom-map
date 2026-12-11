// 오늘 추천에 넘길 데이터 (서버에서 만들어 페이지에 JSON 으로 넣음)
import placesJson from '../data/places.json';
import { link } from './paths';
import { storesIn, est, isComparable, areas, type Store } from './data';
import { DEFAULT_COND } from './fee';

export function todayData(areaSlug = areas[0].slug) {
  const area = areas.find((a) => a.slug === areaSlug)!;
  const cafes = storesIn(areaSlug)
    .filter((s: Store) => isComparable(s))
    .map((s: Store) => {
      const wd = est(s, { ...DEFAULT_COND, day: 'wd' }), we = est(s, { ...DEFAULT_COND, day: 'we' });
      return { name: s.brand, kind: s.kind, url: link(`/${s.area}/${s.slug}/`), wd: wd.t, we: we.t, hi: !!wd.hi };
    });
  const places = (placesJson as any[]).filter((p) => p.area === areaSlug);
  return { lat: area.center[0], lng: area.center[1], area: area.name, places, cafes };
}
