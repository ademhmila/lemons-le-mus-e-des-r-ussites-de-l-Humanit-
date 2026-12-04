import { EXHIBITS } from './exhibits';
import type { ExhibitItem } from './types';

/**
 * Maps IDs from the team's Python MCP server (aycha-belkahla/musee-mcp)
 * onto the corresponding real 3D/2D exhibits in CHRONOS 2046.
 */
const MCP_TO_CHRONOS_ID: Record<string, string> = {
  crispr: 'crispr-2012',
  arnm: 'mrna-2020',
  alphafold: 'dna-personalized-2037',
  webb: 'jwst-2022',
  'ondes-gravitationnelles': 'quantum-2046',
  'trou-noir': 'jwst-2022',
  'jardin-mars': 'lunar-asteroid-economy-2045',
  'filet-bleu': 'plastic-enzymes-2018',
  'haute-mer': 'plastic-enzymes-2018',
  'recif-phenix': 'orbital-solar-fusion-2039',
  'accord-paris': 'solar-leap-2010',
  'reseau-solaire': 'orbital-solar-fusion-2039',
  'droits-handicap': 'n2i-20years-2006',
  malala: 'immersive-vr-edu-2038',
  'voix-libre': 'bci-neuro-2041',
};

/**
 * Resolves either a native CHRONOS 2046 exhibit ID or an alias ID from musee-mcp
 * to a real ExhibitItem (including optional visitor-created ephemeral exhibits).
 */
export function resolveExhibitByAnyId(
  rawId: string,
  extraExhibits: ExhibitItem[] = [],
): ExhibitItem | undefined {
  const cleaned = rawId.trim();
  if (!cleaned) return undefined;
  const pool = [...EXHIBITS, ...extraExhibits];
  const direct = pool.find((item) => item.id === cleaned);
  if (direct) return direct;
  const mappedId = MCP_TO_CHRONOS_ID[cleaned.toLowerCase()];
  if (!mappedId) return undefined;
  return pool.find((item) => item.id === mappedId);
}

/**
 * Resolves a list of raw exhibit IDs (from URL ?tour=... or Atari #5 postMessage)
 * into a deduplicated sequence of real CHRONOS 2046 exhibits.
 */
export function resolveExhibitTour(
  rawIds: string[],
  extraExhibits: ExhibitItem[] = [],
): ExhibitItem[] {
  const seen = new Set<string>();
  const resolved: ExhibitItem[] = [];
  for (const raw of rawIds) {
    const item = resolveExhibitByAnyId(raw, extraExhibits);
    if (item && !seen.has(item.id)) {
      seen.add(item.id);
      resolved.push(item);
    }
  }
  return resolved;
}
