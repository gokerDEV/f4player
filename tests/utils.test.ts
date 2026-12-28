import { describe, expect, it } from 'bun:test';
import { clamp, formatTime } from '../src/utils.js';

describe('utils', () => {
  it('formats seconds into MM:SS and H:MM:SS', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(7)).toBe('00:07');
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(3661)).toBe('1:01:01');
  });

  it('handles invalid or negative durations safely', () => {
    expect(formatTime(Number.NaN)).toBe('00:00');
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe('00:00');
    expect(formatTime(-10)).toBe('00:00');
  });

  it('clamps numeric values within bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(clamp(25, 0, 10)).toBe(10);
    expect(clamp(Number.NaN, 0, 10)).toBe(0);
  });
});
