// 선 아이콘 (SVG 문자열). 서버에서는 set:html, 브라우저 스크립트에서는 innerHTML 로 씁니다.
// 모두 장식용이라 aria-hidden 처리합니다.
const s = (w: number, body: string, vb = w) =>
  `<svg width="${w}" height="${w}" viewBox="0 0 ${vb} ${vb}" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICON = {
  pin: s(13, '<path d="M7 13s4.5-4.2 4.5-7.3A4.5 4.5 0 0 0 2.5 5.7C2.5 8.8 7 13 7 13z" fill="currentColor"/><circle cx="7" cy="5.8" r="1.6" fill="#fff"/>', 14),
  pinOff: s(13, '<path d="M7 13s4.5-4.2 4.5-7.3A4.5 4.5 0 0 0 2.5 5.7C2.5 8.8 7 13 7 13z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2 1.6"/>', 14),
  clock: s(13, '<circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="M7 4v3.2l2 1.3" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/>', 14),
  party: s(13, '<path d="M2 12.5l3.2-9 5.8 5.8z" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round"/><path d="M9 2.5l.6 1.4M11.6 4.4l1.4-.6M10.5 6.6h1.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>', 14),
  drop: s(13, '<path d="M7 1.8C5 4.5 3.5 6.4 3.5 8.4a3.5 3.5 0 0 0 7 0C10.5 6.4 9 4.5 7 1.8z" stroke="currentColor" stroke-width="1.4" fill="none"/>', 14),
  park: '<span class="pk" aria-hidden="true">P</span>',
  search: s(20, '<circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="2" fill="none"/><path d="M13.5 13.5l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  chevDown: s(16, '<path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>'),
  chevRight: s(16, '<path d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>'),
  back: s(22, '<path d="M14 4l-7 7 7 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  close: s(18, '<path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  filter: s(16, '<path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.5"/><circle cx="5" cy="4" r="1.8" style="fill:var(--chip-bg, #fff)" stroke="currentColor" stroke-width="1.5"/><circle cx="11" cy="8" r="1.8" style="fill:var(--chip-bg, #fff)" stroke="currentColor" stroke-width="1.5"/><circle cx="7" cy="12" r="1.8" style="fill:var(--chip-bg, #fff)" stroke="currentColor" stroke-width="1.5"/>'),
  locate: s(20, '<circle cx="10" cy="10" r="5" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  list: s(16, '<path d="M5 4h9M5 8h9M5 12h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="2" cy="4" r="1" fill="currentColor"/><circle cx="2" cy="8" r="1" fill="currentColor"/><circle cx="2" cy="12" r="1" fill="currentColor"/>'),
  map: s(16, '<path d="M1.5 3.5l4-1.5 5 1.5 4-1.5v10.5l-4 1.5-5-1.5-4 1.5z M5.5 2v10.5 M10.5 3.5V14" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round"/>'),
  ext: s(14, '<path d="M5 2h7v7M12 2L5 9M10 9v3H2V4h3" stroke="currentColor" stroke-width="1.5" fill="none"/>'),
  share: s(20, '<path d="M10 3v10M6 7l4-4 4 4M4 11v5h12v-5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  copy: s(14, '<rect x="4.5" y="4.5" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="M2.5 9V3.5A1 1 0 0 1 3.5 2.5H9" stroke="currentColor" stroke-width="1.4" fill="none"/>'),
  reset: s(16, '<path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5V5h2.5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  check: s(14, '<path d="M3 7.5l2.5 2.5L11 4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>'),
  plus: s(16, '<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  palette: s(18, '<path d="M9 2a7 7 0 1 0 0 14c1 0 1.5-.6 1.5-1.4 0-.9-.7-1.2-.7-2s.6-1.4 1.6-1.4H13a3 3 0 0 0 3-3C16 4.9 12.9 2 9 2z" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="5.5" cy="8" r="1.1" fill="currentColor"/><circle cx="8" cy="5.2" r="1.1" fill="currentColor"/><circle cx="11.5" cy="5.8" r="1.1" fill="currentColor"/>'),
  phone: s(16, '<path d="M4 2h2.5l1 3-1.6 1.1a8 8 0 0 0 4 4L11 8.5l3 1V12a2 2 0 0 1-2 2A10 10 0 0 1 2 4a2 2 0 0 1 2-2z" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round"/>'),
  cal: s(18, '<rect x="2.5" y="3.5" width="13" height="12" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M2.5 7.5h13M6 2v3M12 2v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'),
  car: s(18, '<path d="M3 12.5h12V9l-1.8-4H4.8L3 9z M3 12.5V14M15 12.5V14" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="6" cy="10" r=".9" fill="currentColor"/><circle cx="12" cy="10" r=".9" fill="currentColor"/>'),
  star: s(18, '<path d="M9 2.5l2 4.2 4.5.6-3.3 3.1.9 4.5L9 12.7l-4.1 2.2.9-4.5-3.3-3.1 4.5-.6z" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round"/>'),
  route: s(18, '<path d="M9 16s5.5-4.8 5.5-8.9A5.5 5.5 0 0 0 3.5 7.1C3.5 11.2 9 16 9 16z" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="9" cy="7.2" r="2" stroke="currentColor" stroke-width="1.5" fill="none"/>'),
  phoneL: s(18, '<path d="M4.6 2.5h2.6l1.2 3.4-1.8 1.2a9 9 0 0 0 4.3 4.3l1.2-1.8 3.4 1.2v2.6c0 .9-.7 1.6-1.6 1.6A12.5 12.5 0 0 1 3 4.1c0-.9.7-1.6 1.6-1.6z" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round"/>'),
  heart: s(22, '<path d="M11 19s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 18 9c0 5.6-7 10-7 10z" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/>'),
  nav: s(16, '<path d="M2.5 7.5l11-4.8-4.8 11-1.4-4.8z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/>'),
  home: s(24, '<path d="M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>'),
  mapT: s(24, '<path d="M3 6.5l5.5-2 7 2 5.5-2v13l-5.5 2-7-2-5.5 2z M8.5 4.5v13 M15.5 6.5v13" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>'),
  user: s(24, '<circle cx="12" cy="8.5" r="3.8" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M4.5 20c.6-3.6 3.6-5.6 7.5-5.6s6.9 2 7.5 5.6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>'),
  info: s(18, '<circle cx="9" cy="9" r="6.5" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M9 8.2v4M9 5.8v.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
};

/** 로고: 놀이 블록 (블록 색은 테마, 원은 오렌지 고정) */
export const LOGO = (size = 28) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><rect x="2" y="9" width="17" height="17" rx="4" style="fill:var(--logo-block)"/><circle cx="20" cy="9" r="7" style="fill:var(--logo-accent)"/><circle cx="7.5" cy="17" r="1.6" fill="#fff"/><circle cx="13" cy="17" r="1.6" fill="#fff"/><path d="M8 21.5 Q 10.3 23.5 12.6 21.5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
