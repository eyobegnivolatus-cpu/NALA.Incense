export type StudioMode = 'film' | 'compare';

export type AspectMode = '9:16' | '16:9';

export type BackdropPresetId = 'sample-studio' | 'champagne-silk' | 'nala-navy' | 'royal-plum';

export interface BackdropPreset {
  id: BackdropPresetId;
  label: string;
  swatch: string;
  /** Primary hero sweep (dark top-left, mid tone, bright bottom-right) */
  darkColor: string;
  midColor: string;
  lightColor: string;
  /** High-key inverted spray sweep (bright top-left, dark top-right) */
  sprayLight: string;
  sprayMid: string;
  sprayDark: string;
  /** Dark macro cap-lift spotlight void */
  macroDark: string;
  macroEdge: string;
  /** Subtle mist tint for contrast on spray background */
  mistColorDark: string;
  mistColorLight: string;
  /** Accent rim color */
  accentHex: string;
}

export interface ShotDefinition {
  index: number;
  label: string;
  start: number;
  end: number;
  summary: string;
}

export interface ExportOptions {
  includeAudio: boolean;
  includeEndCard: boolean;
  fps: 30 | 60;
}

/** Exact duration matched to the attached sample video (12.833s) */
export const COMMERCIAL_DURATION = 12.833;

const BASE = import.meta.env.BASE_URL;

export const SAMPLE_VIDEO_URL = `${BASE}assets/aistudio/video_8c0e785f.mp4`;
export const NALA_PHOTO_URL = `${BASE}assets/aistudio/957925608_1967788690870998_2565516021598751984_n_9f03f16a.jpg`;
export const NALA_AUDIO_URL = `${BASE}assets/nala_cut/soundtrack.m4a`;

export const NALA_ASSET_URLS = {
  full: `${BASE}assets/nala_cut/nala_full.png`,
  cap: `${BASE}assets/nala_cut/nala_cap.png`,
  body: `${BASE}assets/nala_cut/nala_body.png`,
  labelMacro: `${BASE}assets/nala_cut/nala_label_macro.png`,
} as const;

/** Exact cut timestamps detected from video_8c0e785f.mp4 via ffmpeg scene detection */
export const SHOT_TIMELINE: ShotDefinition[] = [
  {
    index: 1,
    label: 'Hero Establish',
    start: 0.0,
    end: 1.733,
    summary: 'Real NALA IGNEUS bottle on diagonal studio sweep',
  },
  {
    index: 2,
    label: 'Macro Label',
    start: 1.733,
    end: 2.733,
    summary: 'Close-up push into navy Arabic label & glass bevels',
  },
  {
    index: 3,
    label: 'Cap Reveal',
    start: 2.733,
    end: 4.0,
    summary: 'Glossy black cap lifts off revealing chrome atomizer',
  },
  {
    index: 4,
    label: 'Mid-Air Float',
    start: 4.0,
    end: 5.25,
    summary: 'High-speed motion-blurred diagonal tumble on beat',
  },
  {
    index: 5,
    label: 'Echo Fan Trail',
    start: 5.25,
    end: 7.833,
    summary: 'Solid layered copies fan out along curved arc',
  },
  {
    index: 6,
    label: 'Spray Burst',
    start: 7.833,
    end: 9.467,
    summary: 'Bright high-key flash with upward pressurized mist plume',
  },
  {
    index: 7,
    label: 'Atomizer Macro',
    start: 9.467,
    end: 10.8,
    summary: 'Extreme macro chrome nozzle & sparkling micro-droplets',
  },
  {
    index: 8,
    label: 'Cap Lock & Finale',
    start: 10.8,
    end: 12.833,
    summary: 'Cap drops home into NALA IGNEUS packshot end-card',
  },
];

export const BACKDROP_PRESETS: BackdropPreset[] = [
  {
    id: 'sample-studio',
    label: 'Sample Studio',
    swatch: 'linear-gradient(135deg, #161413 0%, #6D665F 54%, #ECE7DF 100%)',
    darkColor: '#131110',
    midColor: '#69625B',
    lightColor: '#ECE7DF',
    sprayLight: '#F3F2EE',
    sprayMid: '#C7C5C0',
    sprayDark: '#232220',
    macroDark: '#0C0B0B',
    macroEdge: '#232120',
    mistColorDark: 'rgba(38, 38, 42, 0.72)',
    mistColorLight: 'rgba(255, 255, 255, 0.78)',
    accentHex: '#DFC58B',
  },
  {
    id: 'champagne-silk',
    label: 'Champagne Silk',
    swatch: 'linear-gradient(135deg, #31271F 0%, #9E8B71 54%, #F4ECE0 100%)',
    darkColor: '#2E251D',
    midColor: '#9A866B',
    lightColor: '#F5EDE1',
    sprayLight: '#FAF5EC',
    sprayMid: '#D8CBB8',
    sprayDark: '#4D3F31',
    macroDark: '#16110D',
    macroEdge: '#3D3025',
    mistColorDark: 'rgba(58, 46, 34, 0.62)',
    mistColorLight: 'rgba(255, 248, 232, 0.85)',
    accentHex: '#E5CFA0',
  },
  {
    id: 'nala-navy',
    label: 'NALA Navy',
    swatch: 'linear-gradient(135deg, #050B18 0%, #16264E 54%, #9FB0D1 100%)',
    darkColor: '#040812',
    midColor: '#142347',
    lightColor: '#AAB8D4',
    sprayLight: '#EEF2FA',
    sprayMid: '#8C9EBF',
    sprayDark: '#0B1633',
    macroDark: '#03060E',
    macroEdge: '#15254B',
    mistColorDark: 'rgba(18, 30, 58, 0.66)',
    mistColorLight: 'rgba(235, 242, 255, 0.86)',
    accentHex: '#DFC58B',
  },
  {
    id: 'royal-plum',
    label: 'Royal Plum',
    swatch: 'linear-gradient(135deg, #160D27 0%, #482B6B 54%, #DED4EA 100%)',
    darkColor: '#130A22',
    midColor: '#452866',
    lightColor: '#DBD0E6',
    sprayLight: '#F4F0F9',
    sprayMid: '#9B89B5',
    sprayDark: '#231338',
    macroDark: '#0A0513',
    macroEdge: '#2D1A45',
    mistColorDark: 'rgba(42, 24, 66, 0.62)',
    mistColorLight: 'rgba(246, 238, 255, 0.84)',
    accentHex: '#DFC58B',
  },
];

export function getShotAtTime(timeSec: number): ShotDefinition {
  const clamped = ((timeSec % COMMERCIAL_DURATION) + COMMERCIAL_DURATION) % COMMERCIAL_DURATION;
  for (let i = SHOT_TIMELINE.length - 1; i >= 0; i--) {
    if (clamped >= SHOT_TIMELINE[i].start) {
      return SHOT_TIMELINE[i];
    }
  }
  return SHOT_TIMELINE[0];
}
