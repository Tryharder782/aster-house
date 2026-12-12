import { describe, expect, it } from 'vitest';
import { walkable, walkStep, walkStops } from '../src/scene/walkRoute';
import { benches, gardenCourt, reflectingPool } from '../src/data/courtyard';
import { site } from '../src/data/site';

describe('First-person route', () => {
  it('starts every viewpoint on clear paving', () => {
    for (const { x, z } of walkStops) expect(walkable(x, z)).toBe(true);
  });
  it('connects the promenade to the entrance and stops before the steps', () => {
    const start = walkStep(14, 32, -14, 0);
    expect(start.x).toBeCloseTo(0);
    const end = walkStep(start.x, start.z, 0, -60);
    expect(end.z).toBeGreaterThan(18.45);
    expect(end.z).toBeLessThan(19.1);
    expect(walkable(end.x, end.z)).toBe(true);
  });
  it('cannot tunnel through a kerb or walk into residents, planters or water', () => {
    for (const { x, z } of [...site.residents, gardenCourt, reflectingPool])
      expect(walkable(x, z)).toBe(false);
    for (const [x, z] of benches) expect(walkable(x, z)).toBe(false);
    const edge = walkStep(17, 43, 72, 0);
    expect(edge.x).toBeLessThan(19.5);
    expect(edge.x).toBeGreaterThan(19);
    expect(walkStep(0, 29.6, 60, 0).x).toBeLessThan(4);
  });
  it('keeps sideways motion at the edge of the walk', () => {
    const end = walkStep(17.8, 40, 8, -4);
    expect(end.z).toBeCloseTo(36);
    expect(walkable(end.x, end.z)).toBe(true);
  });
});
