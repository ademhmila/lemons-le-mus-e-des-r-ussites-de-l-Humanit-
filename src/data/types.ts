import type { LocalizedText } from '@/arcade/types';

export type HallId = 'climate' | 'health' | 'tech' | 'insolite';

export type SculptureType =
  | 'turbine'
  | 'enzyme'
  | 'fusion'
  | 'orbital-solar'
  | 'dna'
  | 'mrna'
  | 'neural'
  | 'bci'
  | 'agentic'
  | 'quantum'
  | 'lunar-base'
  | 'telescope'
  | 'bulb'
  | 'vr-edu'
  | 'humanoid'
  | 'n2i-moon'
  | 'hologram';

export interface HallDefinition {
  id: HallId;
  color: string;
  direction: 'north' | 'east' | 'south' | 'west';
  spawnPosition: [number, number];
  spawnYaw: number;
  tourLookAt: [number, number, number];
  title: LocalizedText;
  subtitle: LocalizedText;
}

export interface RestorationPrompt {
  question: LocalizedText;
  choices: [LocalizedText, LocalizedText, LocalizedText];
  correctIndex: 0 | 1 | 2;
  restoredInsight: LocalizedText;
}

export interface ExhibitModelCredit {
  title: string;
  author: string;
  source: string;
  sourceUrl: string;
  license: string;
}

export interface ExhibitItem {
  id: string;
  year: number;
  era: 'archive' | 'future' | 'ephemeral';
  hallId: HallId;
  sculptureType: SculptureType;
  modelUrl?: string;
  modelCredit?: ExhibitModelCredit;
  position: [number, number, number];
  accentColor: string;
  author?: string;
  title: LocalizedText;
  tagline: LocalizedText;
  story: LocalizedText;
  impact: LocalizedText;
  restoration?: RestorationPrompt;
}
