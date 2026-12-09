// 사이트가 하위 경로(예: GitHub Pages 의 /kidsroom-map/)에 올라가도 링크가 깨지지 않게
// 모든 내부 링크는 link('/dongtan/') 처럼 이 함수를 거칩니다.
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
export const link = (p: string) => BASE + p.replace(/^\//, '');
