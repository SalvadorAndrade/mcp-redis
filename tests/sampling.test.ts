import { describe, expect, it } from 'vitest';
import { sampleKeys } from '../src/sampling.js';

const limits = { maxIterations: 10, maxKeys: 10, maxMs: 100 };

describe('sampleKeys', () => {
  it('marks the exact key cap truncated when the cursor is still pending', async () => {
    const sample = await sampleKeys(async () => ['17', ['key:a', 'key:b']], { ...limits, maxKeys: 2 });
    expect(sample).toMatchObject({ keys: ['key:a', 'key:b'], examined: 2, iterations: 1, truncated: true });
  });

  it('does not mark an exact key cap truncated when SCAN returned the final cursor', async () => {
    const sample = await sampleKeys(async () => ['0', ['key:a', 'key:b']], { ...limits, maxKeys: 2 });
    expect(sample).toMatchObject({ keys: ['key:a', 'key:b'], examined: 2, iterations: 1, truncated: false });
  });

  it('deduplicates keys across batches', async () => {
    const pages = [['4', ['key:a', 'key:a']], ['0', ['key:a', 'key:b']]];
    const sample = await sampleKeys(async () => pages.shift(), limits);
    expect(sample.keys).toEqual(['key:a', 'key:b']);
    expect(sample.examined).toBe(2);
    expect(sample.truncated).toBe(false);
  });

  it('marks truncation when the configured iteration limit leaves a cursor pending', async () => {
    const sample = await sampleKeys(async () => ['3', ['key:a']], { ...limits, maxIterations: 1 });
    expect(sample).toMatchObject({ iterations: 1, truncated: true });
  });

  it('marks truncation when the configured time limit leaves a cursor pending', async () => {
    let time = 0;
    const sample = await sampleKeys(async () => { time = 6; return ['3', ['key:a']]; }, { ...limits, maxMs: 5 }, () => time);
    expect(sample).toMatchObject({ iterations: 1, truncated: true, durationMs: 6 });
  });
});
