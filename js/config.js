/* Shared configuration, presets, and color palettes for Type Garden */
window.TG = window.TG || {};

window.TG.CONFIG = {
  // Supabase live multiplayer (add your own project URL + publishable key and /vendor-supabase.js to enable;
  // local multi-tab testing works without Supabase via ?tglocal)
  LIVE: {
    url: '',
    key: ''
  },

  // Optional vector glyph outlines file (e.g. '/glyphs.json') for outlined SVG text export
  GLYPHS_URL: '',

  // Random nicknames and badge tints assigned to live visitors
  FLOWERS: [
    'iris', 'fern', 'poppy', 'tulip', 'violet', 'clover', 'daisy', 'lilac',
    'aster', 'peony', 'sorrel', 'yarrow', 'thistle', 'bluebell', 'foxglove', 'primrose'
  ],
  TINTS: [
    '#FF8A00', '#E63CFF', '#7FD18B', '#9FB4FF',
    '#FFB7C5', '#FFE2B8', '#2FB8A6', '#FFD23F'
  ],

  // Zero-width space kept in the hidden field so Backspace on an empty field still reports
  SENT: String.fromCharCode(0x200b),

  // Flower species options (Rose is default; Mixed picks deterministically per bloom)
  FLOWER_TYPES: [
    { id: 'rose', label: 'Rose' },
    { id: 'tulip', label: 'Tulip' },
    { id: 'sunflower', label: 'Sunflower' },
    { id: 'daisy', label: 'Daisy' },
    { id: 'cherry', label: 'Cherry blossom' },
    { id: 'lotus', label: 'Lotus' },
    { id: 'lavender', label: 'Lavender' },
    { id: 'hibiscus', label: 'Hibiscus' },
    { id: 'mixed', label: 'Mixed' }
  ],

  // Poster aspect-ratio sizes (1:1 is default)
  POSTER_SIZES: [
    { id: '1:1', label: '1:1', w: 1080, h: 1080 },
    { id: '9:16', label: '9:16', w: 1080, h: 1920 },
    { id: '16:9', label: '16:9', w: 1920, h: 1080 }
  ],

  // Display serif stack used for canvas text & measurements
  F: '"GT Ultra","Playfair Display",Georgia,serif',

  // Default fallback colors
  C: {
    red: '#FF1400',
    blue: '#3257FF',
    line: '#FFB4A8',
    text: '#FFFFFF',
    vein: '#000000'
  },

  // Poster animation presets: id, label, subtitle, loop duration (ms)
  PRESETS: [
    { id: 'breathe', label: 'Breathe', sub: 'Slow sway · 3s', T: 3000 },
    { id: 'grow', label: 'Grow & wither', sub: 'Bloom, then back · 6s', T: 6000 },
    { id: 'typed', label: 'Typed', sub: 'Type, cut, repeat · 5s', T: 5000 },
    { id: 'wind', label: 'Gust', sub: 'Wind sweeps through · 4s', T: 4000 },
    { id: 'reach', label: 'Reach', sub: 'Stems follow a light · 6s', T: 6000 },
    { id: 'scatter', label: 'Scatter', sub: 'Random bloom, fade · 6s', T: 6000 },
    { id: 'visit', label: 'Visitor', sub: 'Butterfly drops by · 7s', T: 7000 }
  ],

  // Color palettes: [name, background, flower, stem & leaf, flower line, type]
  PAL: [
    ['Rose noir', '#000000', '#FF1400', '#3257FF', '#FFB4A8', '#FFFFFF'],
    ['Paper', '#F3EEE4', '#FF3B1F', '#1C2B8F', '#FFD2C4', '#111111'],
    ['Midnight', '#0D1B4C', '#FF5A4E', '#9FB4FF', '#FFD6CF', '#FFFFFF'],
    ['Citrus', '#0E1A12', '#FF8A00', '#1FA463', '#FFE2B8', '#FFF6E8'],
    ['Orchid', '#140A1F', '#E63CFF', '#2FB8A6', '#F9D1FF', '#FFFFFF'],
    ['Moss', '#133A2A', '#FFB7C5', '#7FD18B', '#FFFFFF', '#F6F1E7'],
    ['Tomato', '#FF1400', '#FFF1E0', '#0B0B0B', '#FF1400', '#000000'],
    ['Butter', '#FFE9A8', '#E4002B', '#0F5132', '#FFC2C2', '#1A1A1A'],
    ['Blush', '#FAD4D8', '#C8102E', '#274690', '#FFE3E6', '#1A1A1A'],
    ['Mono', '#000000', '#F2F2F2', '#6E6E6E', '#000000', '#FFFFFF'],
    ['Sakura', '#1A0F16', '#FFB7C5', '#68B07B', '#FFF0F5', '#FFF7FA'],
    ['Neon', '#070612', '#FF2E93', '#00F5D4', '#FFF34F', '#F8F9FF'],
    ['Ocean', '#061A2B', '#FF6F61', '#38D6C4', '#D7FAFF', '#F2FBFF'],
    ['Autumn', '#1C110A', '#E85D04', '#7F9138', '#FFD166', '#FFF3E0'],
    ['Gold', '#0E0C08', '#F4C430', '#5E8C61', '#FFF3B0', '#FFF9E6'],
    ['Pastel', '#F7F3FB', '#FF8FA3', '#74C69D', '#FFF0F3', '#2B2338']
  ],

  INITIAL_STATE: {
    mode: 'type',
    preset: 'breathe',
    palette: 0,
    customPal: ['#0B0B10', '#FF4D6D', '#4CC9F0', '#FFE5EC', '#FFFFFF'],
    flower: 'rose',
    effects: { petals: false, fireflies: false },
    posterSize: '1:1',
    text: '',
    seed: 7,
    status: '',
    busy: false
  }
};
