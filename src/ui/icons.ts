/** Inline stroke icons. All icons inherit `currentColor` and size from callers. */

export type IconName =
  | 'menu'
  | 'search'
  | 'plus'
  | 'x'
  | 'undo'
  | 'redo'
  | 'sun'
  | 'moon'
  | 'more'
  | 'sliders'
  | 'download'
  | 'upload'
  | 'trash'
  | 'copy'
  | 'edit'
  | 'calendar'
  | 'flag'
  | 'check'
  | 'checkCircle'
  | 'circle'
  | 'inbox'
  | 'loader'
  | 'eye'
  | 'tag'
  | 'help'
  | 'keyboard'
  | 'refresh'
  | 'chevronDown'
  | 'alert'
  | 'listChecks'
  | 'user'
  | 'arrowLeft'
  | 'arrowRight'
  | 'sparkle'
  | 'layers';

const ICON_PATHS: Record<IconName, string> = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.4 4.4l1.6 1.6M18 18l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.4 19.6 6 18M18 6l1.6-1.6"/>',
  moon: '<path d="M20.5 13.2A8.6 8.6 0 1 1 10.8 3.5a6.9 6.9 0 0 0 9.7 9.7Z"/>',
  more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12M10 11v5.5M14 11v5.5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6.2A1.7 1.7 0 0 0 13.8 4.5H6.2A1.7 1.7 0 0 0 4.5 6.2v7.6a1.7 1.7 0 0 0 1.7 1.7h2.3"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 7.5 3 3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  flag: '<path d="M5.5 21V4M5.5 4.5h12l-2.4 4 2.4 4h-12"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  checkCircle: '<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.3 2.6 2.6 5-5.2"/>',
  circle: '<circle cx="12" cy="12" r="8.5"/>',
  inbox: '<path d="M4 13.5 6.2 5.5h11.6L20 13.5v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4Z"/><path d="M4 13.5h4.5l1.3 2.2h4.4l1.3-2.2H20"/>',
  loader: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  tag: '<path d="M3.5 11.5V4.5h7l9.5 9.5-7 7-9.5-9.5Z"/><circle cx="7.8" cy="8" r="1.2" fill="currentColor" stroke="none"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.7 2.7 0 1 1 4.2 2.3c-.9.6-1.6 1.1-1.6 2.2"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7.5 14h9"/>',
  refresh: '<path d="M4 11a8 8 0 0 1 13.8-5.3L20 8M20 4v4h-4M20 13a8 8 0 0 1-13.8 5.3L4 16M4 20v-4h4"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 9.5v4.3"/><circle cx="12" cy="16.6" r="1" fill="currentColor" stroke="none"/>',
  listChecks: '<path d="m4 7 1.4 1.4L8 5.8M4 13l1.4 1.4L8 11.8M4 19l1.4 1.4L8 17.8M11 7h9M11 13h9M11 19h9"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
};

export function icon(name: IconName, size = 18, className = ''): string {
  const classes = className ? `icon ${className}` : 'icon';
  return `<svg class="${classes}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name]}</svg>`;
}

/** The four-tile Tandem mark: a tiny board in a square. */
export function logoMark(size = 32): string {
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <rect x="2" y="2" width="12.5" height="12.5" rx="4" fill="#F6A55C"/>
    <rect x="17.5" y="2" width="12.5" height="12.5" rx="4" fill="#FFF8EA" fill-opacity="0.94"/>
    <rect x="2" y="17.5" width="12.5" height="12.5" rx="4" fill="#FFF8EA" fill-opacity="0.52"/>
    <rect x="17.5" y="17.5" width="12.5" height="12.5" rx="4" fill="#7CC7AB"/>
  </svg>`;
}
