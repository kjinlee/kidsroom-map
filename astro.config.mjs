import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 배포할 도메인을 .env 의 SITE_URL 에 넣으세요 (예: https://kidsroommap.kr)
// 사이트맵·캐노니컬 주소가 모두 이 값으로 만들어집니다.
const SITE_URL = process.env.SITE_URL || 'https://example.com';
// 하위 경로에 배포할 때만 설정 (GitHub Pages 프로젝트 사이트: /kidsroom-map). 자체 도메인이면 비워 두세요.
const BASE_PATH = process.env.BASE_PATH || '/';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap()],
});
