import { describe, expect, it } from 'vitest';
import { clamp, damp, lerp } from '../utils/Math';

describe('Math utils', () => {
  it('clamps values into range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(100, 0, 10)).toBe(10);
  });

  it('lerps linearly', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(-4, 4, 1)).toBe(4);
  });

  it('damp approaches the target without overshooting', () => {
    const result = damp(0, 100, 10, 1);
    expect(result).toBeGreaterThan(50);
    expect(result).toBeLessThan(100);
  });

  it('damp converges over time', () => {
    let value = 0;
    for (let i = 0; i < 60; i += 1) value = damp(value, 100, 5, 1 / 60);
    expect(value).toBeGreaterThan(95);
  });
});
