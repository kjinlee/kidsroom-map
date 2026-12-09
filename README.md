# 키즈룸 요금지도

동네별 무인 키즈카페·키즈파티룸의 30분 대관 요금을 **지도 위 가격 핀 + 목록**으로 비교하는 사이트입니다.
Astro로 모든 페이지를 정적 HTML로 미리 만들어서, 구글·네이버가 동네 페이지와 매장 페이지를 그대로 수집할 수 있습니다.

## 바로 실행하기

```bash
npm install
npm run dev        # http://localhost:4321
```

Node.js 18.20 이상이 필요합니다. 키 없이도 오픈스트리트맵 지도로 바로 뜹니다.

## 페이지 구조 (SEO 핵심)

| 주소 | 내용 | 노리는 검색어 |
|---|---|---|
| `/` | 검색창 + 동네 바로가기 | 사이트 이름 |
| `/dongtan/` | 지도(가격 핀) + 목록 + 필터 + 요약 + FAQ | "동탄 무인키즈카페", "동탄 키즈파티룸" |
| `/dongtan/honey-mountain/` | 매장 요금표, 정보, 동네 평균 비교, 다른 매장 | "허니마운틴 동탄점 요금" |
| `/about/` `/privacy/` `/contact/` | 소개, 개인정보처리방침, 문의 | 애드센스 심사용 |

검색창은 사용자 편의용이고, 검색 결과는 항상 위의 고정 주소로 이동합니다. 그래서 검색엔진에는 동네·매장 페이지가 전부 따로 잡힙니다.

자동으로 들어가는 것:
- 페이지마다 제목·설명·캐노니컬·OG 태그
- 구조화 데이터(JSON-LD): 동네 페이지는 ItemList·FAQPage·BreadcrumbList, 매장 페이지는 EntertainmentBusiness(주소·좌표·가격대)
- `/sitemap-index.xml`, `/robots.txt`, `/ads.txt`
- 제목에 확인 월 표기 → 검색 결과에서 "최신 정보"로 보이게

## 데이터 추가하기

`src/data/stores.json` 에 매장을 추가하면 페이지가 자동으로 생깁니다.

```json
{
  "slug": "영문-주소용-이름",
  "area": "dongtan",
  "name": "매장 이름",
  "dong": "반송동",
  "address": "경기 화성시 ...",
  "lat": 37.2, "lng": 127.07,
  "price": { "unitMinutes": 30, "weekday": [16000, 18000], "weekend": [22000, 22000] },
  "hours": "09:00~24:00", "open24": false,
  "booking": "네이버 예약", "partyOk": true, "parkingFree": false, "water": false,
  "features": ["집라인", "볼풀"],
  "sources": [{ "label": "네이버 예약", "url": "https://..." }],
  "checkedAt": "2026-12-09"
}
```

- `unitMinutes` 가 60이면 1시간 요금을 넣으세요. 30분으로 자동 환산합니다.
- 요금을 모르면 `"price": null` (목록에 "요금 확인 필요"로 표시)
- 좌표를 모르면 `"lat": null, "lng": null` (목록에만 나오고 지도 핀은 없음)
- 새 동네는 `src/data/areas.json` 에 한 줄 추가하면 `/새동네/` 페이지가 생깁니다.

**좌표 찾는 법:** 카카오맵이나 구글 지도에서 매장을 우클릭하면 좌표가 나옵니다.

**지금 들어 있는 동탄 6곳은 2026년 12월 맘맘·당근 등에 공개된 정보를 옮긴 것**입니다. 공개 전에 각 매장의 네이버 예약 화면에서 요금을 한 번씩 확인하세요. 비어 있는 곳은 꿀잼키즈룸 반송점 요금, 꾸러기·삼둥이네 주소, 윤916·꾸러기·삼둥이네 좌표입니다.

## 배포 (무료)

**GitHub Pages (설정 완료):** `main` 브랜치에 푸시하면 `.github/workflows/deploy.yml` 이 자동으로 빌드해서
`https://<아이디>.github.io/kidsroom-map/` 에 올립니다. 처음 한 번만 저장소 **Settings → Pages → Source 를 "GitHub Actions"** 로 바꾸세요.
환경 변수(애드센스 ID, 검색엔진 확인 코드 등)는 저장소 **Settings → Secrets and variables → Actions → Variables** 에 같은 이름으로 넣으면 됩니다.

> 검색 유입(SEO)이 목적이면 나중에 자체 도메인을 연결하세요. `github.io` 하위 경로는 robots.txt 가 도메인 최상위에 놓이지 않고, 애드센스도 자체 도메인을 요구합니다.
> 자체 도메인 연결 후에는 Variables 에 `SITE_URL=https://내도메인`, `BASE_PATH=/` 를 넣으면 됩니다.

**Cloudflare Pages** 기준:
1. 이 폴더를 GitHub 저장소에 올립니다.
2. Cloudflare Pages → 새 프로젝트 → 저장소 연결
3. 빌드 명령 `npm run build`, 출력 폴더 `dist`
4. 환경 변수에 `SITE_URL=https://내도메인` 추가
5. 도메인 연결 (`.kr` 도메인은 연 1~2만 원)

Vercel, Netlify도 같은 설정으로 됩니다.

## 검색엔진 등록 (배포 직후)

1. **구글 서치콘솔**: 도메인 등록 → 소유 확인 코드를 `.env` 의 `PUBLIC_GOOGLE_VERIFICATION` 에 넣고 재배포 → 사이트맵에 `sitemap-index.xml` 제출
2. **네이버 서치어드바이저**: 사이트 등록 → 확인 코드를 `PUBLIC_NAVER_VERIFICATION` 에 넣고 재배포 → 요청 > 사이트맵 제출 → **웹 페이지 수집 요청**으로 동네 페이지 주소를 직접 넣기 (네이버는 이게 빠릅니다)

## 애드센스

1. `src/config.ts` 에서 **사이트 이름, 운영자 이름, 연락 이메일**을 실제 값으로 바꾸세요. (심사 때 연락처·개인정보처리방침을 봅니다)
2. 매장 페이지가 어느 정도 쌓이고(목표: 동네 3~5곳, 매장 30곳 이상) 검색 유입이 생기기 시작하면 신청하세요. 페이지가 너무 적으면 "콘텐츠 부족"으로 반려되기 쉽습니다.
3. 승인되면 `.env` 에 `PUBLIC_ADSENSE_CLIENT=ca-pub-...` 를 넣고 재배포하세요.
   - 광고 스크립트(자동 광고 포함)가 모든 페이지에 들어갑니다.
   - `/ads.txt` 가 자동으로 채워집니다.
   - 디스플레이 광고 단위를 만들었다면 `PUBLIC_ADSENSE_SLOT_LIST`(동네 페이지 목록 아래), `PUBLIC_ADSENSE_SLOT_DETAIL`(매장 페이지 요금 아래)에 슬롯 ID를 넣으세요.

## 지도 바꾸기 (네이버 지도 추천)

지도는 `src/scripts/map.ts` 한 파일에 있고, 키가 있는 순서대로 **네이버 → 카카오 → 오픈스트리트맵(Leaflet, 회색 처리)** 을 씁니다. 오픈스트리트맵 기본 타일 서버는 트래픽이 많은 사이트에 쓰지 말라는 정책이 있으니, 공개 전에 네이버 키를 넣으세요.

**네이버 지도 (추천)**
1. [네이버 클라우드 플랫폼](https://console.ncloud.com) → Services → Maps → Application 등록 → Dynamic Map 선택
2. 서비스 URL 에 `https://kjinlee.github.io` (자체 도메인이면 그 주소)와 `http://localhost:4321` 등록
3. Client ID 를 저장소 Settings → Secrets and variables → Actions → **Variables** 에 `PUBLIC_NAVER_MAP_KEY_ID` 로 추가
4. (선택) Maps → Style Editor 에서 회색 스타일을 만들어 스타일 ID 를 `PUBLIC_NAVER_MAP_STYLE_ID` 로 추가
5. Actions 에서 배포를 다시 실행

**카카오맵**: [카카오 개발자](https://developers.kakao.com)에서 JavaScript 키를 받아 `PUBLIC_KAKAO_MAP_KEY` 로 넣으세요 (플랫폼 → Web 에 도메인 등록 필요).

## 색 테마 (2종)

기본은 검정, 파랑 테마는 지도 오른쪽 아래 팔레트 버튼, 페이지 맨 아래 "색 테마", 또는 주소 뒤 `?theme=blue` 로 바꿀 수 있어요. '최저' 표시는 두 테마 모두 빨강이에요.
하나로 확정하면 `src/styles/global.css` 맨 위 설명대로 정리하면 됩니다.

## 매장 사진

`src/data/stores.json` 의 매장에 `"photos": [{ "src": "...", "alt": "...", "credit": "..." }]` 를 넣으면 목록 썸네일과 상세 사진 줄이 생겨요. 매장에서 사용 허락을 받은 사진만 넣으세요.

## 파일 위치

```
src/
  config.ts              사이트 이름·연락처
  data/areas.json        동네 목록
  data/stores.json       매장 데이터
  lib/data.ts            가격 환산·통계·조사 처리
  scripts/map.ts         지도 (Leaflet / 카카오맵)
  components/
    SearchBox.astro      검색창 + 자동완성
    AreaExplorer.astro   지도 + 가격 핀 + 목록 + 필터
    AdSlot.astro         애드센스 광고 자리
  pages/
    index.astro          메인
    [area]/index.astro   동네 페이지
    [area]/[store].astro 매장 페이지
    about / privacy / contact / 404
    robots.txt.ts, ads.txt.ts
```
