// Line icons on a 24 by 24 grid.
const PATHS = {
  grow: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  close: 'M6 6l12 12M18 6L6 18',
  add: 'M12 5v14M5 12h14',
  undo: 'M9 14L4 9l5-5M4 9h10a5.5 5.5 0 0 1 0 11h-3',
  done: 'M5 12l5 5L20 7',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3',
  dice: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  clear: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  village: 'M3 11l9-7 9 7M6 9v11h12V9M10 20v-6h4v6',
  quilt: 'M4 4h16v16H4zM4 12h16M12 4v16',
  tree: 'M12 3l5 7h-3l5 7H5l5-7H7zM12 17v4',
  sky: 'M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.3L12 17l-5.600 3.200 1.400-6.300L3 9.600l6.400-.600z',
};
export type Icon = keyof typeof PATHS;
export const icon = (name: Icon) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${PATHS[name]}"/></svg>`;
