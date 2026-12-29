import React from "react";

const glyphs = {
  deck: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="4" fill="#efb429" stroke="none" />
      <path d="M5.5 7.5h13v8h-13z" stroke="#fffdf4" />
      <path d="M8 18h8" stroke="#92630a" />
    </>
  ),
  star: <path d="m12 2.8 2.8 5.9 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9L12 2.8Z" />,
  folder: <path d="M3 6.3h6.2l2 2H21v10.4H3z" />,
  saved: <path d="M6.7 18h11a3.5 3.5 0 0 0 .6-7 5.9 5.9 0 0 0-11.2-1 4 4 0 0 0-.4 8ZM9.1 13.5l2.1 2L15 12" />,
  history: <path d="M3.2 11a8.9 8.9 0 1 1 1.1 5M3.2 6v5h5M12 7v5l3.5 2" />,
  comment: <path d="M4 4.5h16v13h-4v3l-4-3H4zM7.5 8.5h9M7.5 12h6.5" />,
  video: <path d="M3.5 6.5h12v11h-12zM15.5 10l5-2.6v9.2l-5-2.6" />,
  lock: <path d="M6 10h12v10H6zM8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14v2" />,
  spark: <path d="M11 2.8c.8 4.8 3.4 7.4 8.1 8.2-4.7.8-7.3 3.4-8.1 8.2-.8-4.8-3.4-7.4-8.1-8.2 4.7-.8 7.3-3.4 8.1-8.2ZM19 15.2v5.6m-2.8-2.8h5.6" />,
  search: <><circle cx="10" cy="10" r="5.5" /><path d="m14 14 5.4 5.4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  create: <path d="M12 6H4v13h16v-6m-3.5-10v8m-4-4h8" />,
  undo: <path d="M8 6 4 10l4 4m-4-4h10a4 4 0 0 1 0 8H9" />,
  redo: <path d="m16 6 4 4-4 4m4-4H10a4 4 0 0 0 0 8h5" />,
  print: <path d="M7 8V4h10v4M7 16H4V9h16v7h-3M7 14h10v6H7zM17 11.5h.25" />,
  paint: <path d="M5 5h13v5H5zM5 7H3.5v5.5h8.4V16m-1.7 0h3.4v5h-3.4z" />,
  zoom: <><circle cx="9.5" cy="9.5" r="5.5" /><path d="m13.5 13.5 6.3 6.3M7 9.5h5M9.5 7v5" /></>,
  pointer: <path d="m6 3.5 12 11h-6l-3.2 5.2L6 3.5Z" />,
  text: <path d="M3.5 6.5h11m-5.5 0v12m5.5-8h6m-3 0v8" />,
  shape: <><circle cx="9" cy="9" r="5" /><path d="M16 10h4v10h-9v-4" /></>,
  line: <><path d="m5.5 5.5 13 13" /><circle cx="4.6" cy="4.6" r="1.35" /><circle cx="19.4" cy="19.4" r="1.35" /></>,
  addComment: <path d="M4 4.5h16V17H8l-4 3V4.5ZM8.5 10.8h7m-3.5-3.5v7" />,
  transform: <path d="M4 9a8.3 8.3 0 0 1 14.7-2.6L21 9m0-5v5h-5m4 6a8.3 8.3 0 0 1-14.7 2.6L3 15m0 5v-5h5m4-6.5v7m-3.5-3.5h7" />,
  up: <path d="m6.5 14.5 5.5-5.5 5.5 5.5" />,
  down: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  right: <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />,
  left: <path d="m14.5 6.5-5.5 5.5 5.5 5.5" />,
  fill: <path d="m4.5 12 7-7 6.5 6.5-7 7L4.5 12ZM4 12h13m-8-8 6 6m4.5 4.5c.9 1.3 1.5 2.2 1.5 3a1.5 1.5 0 0 1-3 0c0-.8.6-1.7 1.5-3Z" />,
  pen: <path d="m5 15 10.6-10.6 4 4L9 19H5v-4Zm8.4-8.3 4 4" />,
  weight: <path d="M4 6h16M4 11.5h16M4 18h16" strokeWidth="2.2" />,
  dash: <path d="M4 6h6m4 0h6M4 12h4m4 0h3m3 0h2M4 18h2m3 0h2m3 0h2m3 0h1" />,
  minus: <path d="M5 12h14" />,
  bold: <path d="M7.5 19V5h5a3.5 3.5 0 0 1 0 7h-5m0 0h6a3.5 3.5 0 0 1 0 7h-6z" strokeWidth="2.3" />,
  italic: <path d="M11 5h7m-12 14h7m-3.5 0 5-14" />,
  underline: <path d="M7 5v7a5 5 0 0 0 10 0V5M5.5 20h13" />,
  color: <path d="m7 15 5-11 5 11m-8.2-3h6.4M5 20h14" />,
  highlight: <path d="M6 13.5 15.5 4l4.5 4.5-9.5 9.5H6zm0 0 4.5 4.5M4 21h11" />,
  more: <path d="M12 5v.1m0 6.9v.1m0 6.9v.1" strokeWidth="3.1" />,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="1.7" /><circle cx="15.9" cy="8.7" r="1.15" /><path d="m5 17 4.7-5 3.5 3.6 2.1-2.3 3.7 3.7" /></>,
  templates: <><rect x="3.5" y="5.5" width="17" height="13" rx="1.2" /><path d="M7 9h4m-4 3h4m-4 3h4m3-6h3v6h-3z" /></>,
  blocks: <><rect x="7" y="4" width="13" height="13" rx="1.3" /><path d="M4 8v12h12m-2.5-13 3 1.7v3.6l-3 1.7-3-1.7V8.7z" /></>,
  media: <><rect x="3.5" y="4.5" width="17" height="15" rx="1.7" /><path d="m10 8 5.8 4-5.8 4V8Z" /></>,
  record: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" /></>,
  speaker: <><path d="M3.5 6.5h13v11h-13zM16.5 10.2l4-2.2v8l-4-2.2M7 15a3 3 0 0 1 6 0" /><circle cx="10" cy="10" r="1" /></>,
  grid: <path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  duplicate: <path d="M6 17H4V4h13v2m-9 2h12v12H8z" />,
  delete: <path d="M4.5 6.5h15m-12.5 0 1 13h8l1-13M9 6.5V4h6v2.5m-4.5 3.5v6m3-6v6" />,
  skip: <path d="M7.5 7.5c1.4-1.2 2.9-1.8 4.5-1.8 3.4 0 6.3 2.2 9 6.3-1.1 1.9-2.3 3.2-3.5 4.3m-3.4 1.8c-.6.1-1.4.2-2.1.2-3.4 0-6.3-2.2-9-6.3.6-1 1.3-1.9 1.9-2.6M4 4l16 16" />,
  move: <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3" />,
  layout: <path d="M3.5 5.5h17v13h-17zM3.5 10h17m-8.5 0v8.5" />,
  palette: <><path d="M19.8 13.1c1-4.7-2.9-9.1-7.8-9.1a8 8 0 0 0 0 16h1.1a2 2 0 0 0 1.6-3.1c-1.1-1.4-.2-2.8 1.3-2.8h2a1.8 1.8 0 0 0 1.8-1Z" /><path d="M7.3 10.5h.1m3.4-3h.1m4.3 1h.1M8 15h.1" strokeWidth="2.6" /></>,
  order: <path d="M4 4h11v11H4zm14 5h2v11H9v-2" />,
  align: <path d="M4.5 5H20M4.5 10h11M4.5 15H20M4.5 20h11" />,
  center: <path d="M12 3v18M5.5 8h13v3h-13zm2 6h9v3h-9z" />,
  rotate: <path d="M4 9a8 8 0 0 1 15-2.5M20 3.5V8h-4.5m-8 4.5 5-3 4 7-5 3z" />,
  group: <path d="M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4m3-9h6v6H7zm6 6h4v4h-4z" />,
  table: <path d="M3.5 5h17v14h-17zm0 4.7h17m-17 4.6h17M9 5v14m6-14v14" />,
  chart: <path d="M4 4v16h16M8 16v-4m4 4V8m4 8v-6m4 6V5" />,
  link: <path d="m9.8 8.5 2.9-2.9a3.7 3.7 0 1 1 5.2 5.2L15 13.6m-.8 1.9-2.9 2.9a3.7 3.7 0 0 1-5.2-5.2L9 10.4m.5 4.1 5-5" />,
  play: <path d="m7 4.5 12 7.5-12 7.5v-15Z" />,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  download: <path d="M12 4v11m-4-4 4 4 4-4M5 16v4h14v-4" />,
  menu: <path d="M4.5 6h15M4.5 12h15M4.5 18h15" />,
};

export type IconName = keyof typeof glyphs;

export default function Icon({name, size = 18}: {name: string; size?: number}) {
  const glyph = Object.hasOwn(glyphs, name) ? glyphs[name as IconName] : undefined;
  if (!glyph) return null;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyph}
    </svg>
  );
}
