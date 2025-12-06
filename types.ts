export enum GroupingMode {
  GENDER = 'GENDER',
  PARITY = 'PARITY',
  RANDOM_GROUP = 'RANDOM_GROUP'
}

export interface NumberRange {
  start: number;
  end: number;
}

export interface AppSettings {
  range: NumberRange;
  girlStartNumber: number; // Number where girls start (e.g., if 21, then 1-20 are boys)
  numberOfGroups: number;
  mode: GroupingMode;
}

export interface HistoryItem {
  number: number;
  timestamp: number;
  group: string; // 'Boy', 'Girl', 'Odd', 'Even'
}

export type DrawGroup = 'BOY' | 'GIRL' | 'ODD' | 'EVEN' | 'ALL';