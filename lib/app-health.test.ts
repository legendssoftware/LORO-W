import { describe, expect, it } from 'vitest';
import { classifyAppHealth } from './app-health';

describe('classifyAppHealth', () => {
  it('is good only when the browser is online and the server reports healthy', () => {
    expect(classifyAppHealth({ online: true, reachable: true, ok: true })).toBe('good');
  });

  it('is bad when the server answers but is unhealthy', () => {
    expect(classifyAppHealth({ online: true, reachable: true, ok: false })).toBe('bad');
  });

  it('is offline when there is no connection or the probe cannot reach the server', () => {
    expect(classifyAppHealth({ online: false, reachable: true, ok: true })).toBe('offline');
    expect(classifyAppHealth({ online: true, reachable: false, ok: false })).toBe('offline');
  });
});
