// Typed access to the extracted catalogue + shared helpers + facet config.

export interface Product {
  id: string;
  category: string;
  categoryName: string;
  group: string;
  name: string;
  tagline: string;
  tier: string | null;
  value: string | null;
  priceIdr: number | null;
  priceText: string;
  review: string;
  links: Record<string, string>;
  scores: Record<string, number>;
  specs: Record<string, string>;
}

export interface Category {
  slug: string;
  name: string;
  group: string;
  count: number;
}

export interface GlossaryTerm {
  term: string;
  meaning: string;
  example: string;
}

export interface Catalogue {
  source: {
    author: string;
    title: string;
    handle: string;
    instagram: string;
    tiktok: string;
    threads: string;
    youtube: string;
    updated: string;
    disclaimer: string;
  };
  categories: Category[];
  glossary: GlossaryTerm[];
  products: Product[];
}

import raw from '../data/catalogue.json';

export const catalogue: Catalogue = raw as unknown as Catalogue;

export const SCORE_LABELS: Record<string, string> = {
  overall: 'Keseluruhan',
  bass: 'Bass',
  lo_mid: 'Low Mid',
  hi_mid: 'High Mid',
  treble: 'Treble',
  vocal: 'Vocal',
  soundstage: 'Soundstage',
  separation: 'Separasi',
  imaging: 'Imaging',
  timbre: 'Timbre',
  punch: 'Punch',
  clarity: 'Clarity',
  dynamics: 'Dinamika',
  technicality: 'Teknikalitas',
  driver_quality: 'Kualitas Driver',
  power: 'Power',
  detail: 'Detail',
  mic: 'Mic',
};

export const SPEC_LABELS: Record<string, string> = {
  bluetooth_codec: 'Codec Bluetooth',
  battery: 'Baterai',
  anc: 'ANC',
  transparency: 'Transparansi',
  gaming_mode: 'Gaming Mode',
  sound_tuning: 'Sound Tuning',
  ip_rating: 'IP Rating',
  multipoint: 'Multipoint',
  eartips: 'Eartips',
  equalizer: 'Equalizer',
  technicality: 'Teknikalitas',
  driver: 'Driver',
  bentuk: 'Bentuk',
  driver_quality: 'Kualitas Driver',
  fitting: 'Fitting',
  kabel: 'Kabel',
  monitor_fit: 'Monitor Fit',
  bias_percentage: 'Bias (%)',
  bias_tonal: 'Bias Tonal',
  koherensi: 'Koherensi',
  volume_linearity: 'Volume Linearity',
  kabel_recommend: 'Rekomendasi Kabel',
  ujung_cable: 'Ujung Kabel',
  mic: 'Mic',
  needs: 'Kebutuhan',
  type: 'Tipe',
  earpads: 'Earpads',
  driver_type: 'Tipe Driver',
  impedance: 'Impedansi',
  tipe_colokan: 'Tipe Colokan',
  output: 'Output',
  colok: 'Colok',
  dac_chip: 'Chip DAC',
  amp_chip: 'Chip Amp',
  sound_desc: 'Deskripsi Suara',
  analog_digital: 'Analog/Digital',
  power: 'Power',
  bluetooth: 'Bluetooth',
  mic_input: 'Mic Input',
  stack: 'Stack',
  tambahan_konektor: 'Konektor Tambahan',
  chip: 'Chip',
  dipakai_di: 'Dipakai di',
  karakter: 'Karakter',
  pernah_dipakai: 'Pernah dipakai di',
  konektor_iem: 'Konektor IEM',
  konektor_device: 'Konektor Device',
  bahan: 'Bahan',
  notes: 'Catatan',
  notes2: 'Catatan',
  jack_option: 'Jack Option',
  input_digital: 'Input Digital',
  input: 'Input',
  wireless: 'Wireless',
  spatial: 'Spatial',
  app: 'App',
  type_capsule: 'Tipe Kapsul',
  connection: 'Koneksi',
  polar_pattern: 'Pola Polar',
  dipakenya: 'Dipakainya',
  feature: 'Fitur',
  posisi: 'Posisi',
  additional_feature: 'Fitur Tambahan',
  sub_out: 'Sub Out',
  headphone_out: 'Headphone Out',
  saran_subwoofer: 'Saran Subwoofer',
  size: 'Ukuran',
  mobile_friendly: 'Mobile Friendly',
  stereo_mode: 'Mode Stereo',
  additional: 'Tambahan',
  unit: 'Unit',
  immersive_audio: 'Immersive Audio',
  wired: 'Wired',
  sub_connect: 'Sub Connect',
  android: 'Android',
  bt_transmitter: 'BT Transmitter',
  bt_receiver: 'BT Receiver',
  input_output: 'Input/Output',
  varian: 'Varian',
  snr: 'SNR',
  spl: 'SPL',
  noise_cancel: 'Noise Cancellation',
  tuning: 'Tuning',
  codec: 'Codec',
  comfort: 'Kenyamanan',
  rasa_jepit: 'Rasa Jepit',
  rasa_nyaman: 'Rasa Nyaman',
  ruang_pads: 'Ruang Pads',
  cable_mode: 'Cable Mode',
};

export const LINK_LABELS: Record<string, string> = {
  tokped: 'Tokopedia',
  shopee: 'Shopee',
  tiktok: 'TikTok',
  review: 'Review / Video',
  mic: 'Mic Test',
  eq: 'EQ',
  link: 'Link',
  soundtest: 'Soundtest',
  shopee_tiktok: 'Shopee / TikTok',
};

export const TIER_ORDER: Record<string, number> = { S: 0, A: 1, B: 2, C: 3, D: 4, E: 5 };

export function tierBase(t?: string | null): string | null {
  if (!t) return null;
  const m = t.trim().match(/[SABCDE]/i);
  return m ? m[0].toUpperCase() : null;
}

export function formatIDR(n: number | null): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);
}

export function scoreLabel(key: string): string {
  return SCORE_LABELS[key] ?? prettify(key);
}

export function specLabel(key: string): string {
  return SPEC_LABELS[key] ?? prettify(key);
}

export function linkLabel(key: string): string {
  return LINK_LABELS[key] ?? prettify(key);
}

function prettify(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// ---------------------------------------------------------------------------
// Facets: curated, category-specific keyword filters.
// ---------------------------------------------------------------------------
export interface FacetOption {
  label: string;
  match: string;
}
export interface Facet {
  label: string;
  keys: string[];
  options: FacetOption[];
}

export const FACETS: Record<string, Facet[]> = {
  tws: [
    {
      label: 'Tuning',
      keys: ['sound_tuning', 'tuning'],
      options: [
        { label: 'Balance', match: 'balance' },
        { label: 'Bright', match: 'bright' },
        { label: 'Warm', match: 'warm' },
        { label: 'Neutral', match: 'neutral' },
        { label: 'V-shape', match: 'v-shape' },
      ],
    },
    {
      label: 'Multipoint',
      keys: ['multipoint'],
      options: [{ label: 'Ya', match: 'yes' }],
    },
  ],
  ows: [
    {
      label: 'Bentuk',
      keys: ['bentuk'],
      options: [
        { label: 'Over Ear', match: 'over' },
        { label: 'Anting', match: 'anting' },
      ],
    },
  ],
  iem: [
    {
      label: 'Driver',
      keys: ['driver'],
      options: [
        { label: 'Dynamic', match: 'dynamic' },
        { label: 'Planar', match: 'planar' },
        { label: 'Electrostatic', match: 'electrostatic' },
        { label: 'BA', match: 'ba' },
        { label: 'Hybrid', match: 'hybrid' },
      ],
    },
    {
      label: 'Tonal',
      keys: ['bias_tonal'],
      options: [
        { label: 'Bright', match: 'bright' },
        { label: 'Neutral', match: 'neutral' },
        { label: 'Warm', match: 'warm' },
        { label: 'Balance', match: 'balance' },
      ],
    },
  ],
  headphone: [
    {
      label: 'Tipe',
      keys: ['type'],
      options: [
        { label: 'Open Back', match: 'open' },
        { label: 'Closed Back', match: 'closed' },
      ],
    },
    {
      label: 'Tuning',
      keys: ['tuning'],
      options: [
        { label: 'Neutral', match: 'neutral' },
        { label: 'Warm', match: 'warm' },
        { label: 'Bright', match: 'bright' },
        { label: 'Balance', match: 'balance' },
      ],
    },
  ],
  'w-headphone': [
    {
      label: 'Tuning',
      keys: ['tuning'],
      options: [
        { label: 'Balance', match: 'balance' },
        { label: 'Warm', match: 'warm' },
        { label: 'Neutral', match: 'neutral' },
      ],
    },
    {
      label: 'Multipoint',
      keys: ['multipoint'],
      options: [{ label: 'Ya', match: 'yes' }],
    },
  ],
  'dongle-dac': [
    {
      label: 'Chip',
      keys: ['dac_chip', 'chip'],
      options: [
        { label: 'ESS', match: 'ess' },
        { label: 'AKM', match: 'akm' },
        { label: 'Cirrus', match: 'cs' },
        { label: 'R2R', match: 'r2r' },
      ],
    },
  ],
  'blutut-dac': [
    {
      label: 'Chip',
      keys: ['chip', 'dac_chip'],
      options: [
        { label: 'ESS', match: 'ess' },
        { label: 'AKM', match: 'akm' },
        { label: 'Cirrus', match: 'cs' },
      ],
    },
  ],
  'desktop-dac': [
    {
      label: 'Chip',
      keys: ['chip', 'dac_chip'],
      options: [
        { label: 'R2R', match: 'r2r' },
        { label: 'ESS', match: 'ess' },
        { label: 'AKM', match: 'akm' },
      ],
    },
  ],
  mic: [
    {
      label: 'Koneksi',
      keys: ['connection'],
      options: [
        { label: 'XLR', match: 'xlr' },
        { label: 'USB', match: 'usb' },
        { label: '3.5mm', match: '3.5' },
      ],
    },
    {
      label: 'Kapsul',
      keys: ['type_capsule'],
      options: [
        { label: 'Condenser', match: 'condenser' },
        { label: 'Dynamic', match: 'dynamic' },
      ],
    },
  ],
  'clip-on-wireless': [
    {
      label: 'Koneksi',
      keys: ['connection'],
      options: [
        { label: '3.5mm', match: '3.5' },
        { label: 'Type C', match: 'type c' },
        { label: 'Lightning', match: 'lightning' },
      ],
    },
  ],
  gaming: [
    {
      label: 'Tipe',
      keys: ['type'],
      options: [
        { label: 'Wireless', match: 'wireless' },
        { label: 'Kabel', match: 'kabel' },
      ],
    },
  ],
  speaker: [
    {
      label: 'Tipe',
      keys: ['type'],
      options: [
        { label: 'Active', match: 'active' },
        { label: 'Passive', match: 'passive' },
      ],
    },
  ],
  dap: [
    {
      label: 'Android',
      keys: ['android'],
      options: [{ label: 'Ya', match: 'yes' }],
    },
  ],
};

export const CATEGORY_ICONS: Record<string, { icon: string; color: string }> = {
  tws: { icon: '🎧', color: '#f2b544' },
  'tws-no-karet': { icon: '🎧', color: '#f2b544' },
  ows: { icon: '👂', color: '#43a9f5' },
  iem: { icon: '🎶', color: '#45d483' },
  eartips: { icon: '🫧', color: '#a88bf5' },
  kabel: { icon: '🔌', color: '#f59a3e' },
  'headset-normies': { icon: '🎤', color: '#43a9f5' },
  'w-headphone': { icon: '🎧', color: '#f2b544' },
  headphone: { icon: '🎧', color: '#45d483' },
  'dongle-dac': { icon: '🎛️', color: '#f5c451' },
  'blutut-dac': { icon: '📶', color: '#43a9f5' },
  'desktop-dac': { icon: '🖥️', color: '#a88bf5' },
  gaming: { icon: '🎮', color: '#f56a6a' },
  mic: { icon: '🎙️', color: '#f59a3e' },
  'headphone-amp': { icon: '🔊', color: '#45d483' },
  speaker: { icon: '🔊', color: '#f2b544' },
  'blutut-speaker': { icon: '📻', color: '#43a9f5' },
  soundbar: { icon: '📺', color: '#a88bf5' },
  dap: { icon: '📱', color: '#45d483' },
  soundcard: { icon: '🎛️', color: '#f5c451' },
  'clip-on-wireless': { icon: '🎙️', color: '#f56a6a' },
  'charger-powerbank': { icon: '🔋', color: '#f59a3e' },
};

export const GROUPS: { label: string; slug: string }[] = [
  { label: 'Earbuds', slug: 'Earbuds' },
  { label: 'IEM', slug: 'IEM' },
  { label: 'Headphones', slug: 'Headphones' },
  { label: 'DAC', slug: 'DAC' },
  { label: 'Microphones', slug: 'Microphones' },
  { label: 'Amps & Speakers', slug: 'Amps & Speakers' },
  { label: 'Players', slug: 'Players' },
  { label: 'Other', slug: 'Other' },
];
