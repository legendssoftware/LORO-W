import { describe, expect, it } from 'vitest';
import { filterFiles, matchesAccept } from './file-accept';

function file(name: string, type: string, size = 10): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe('matchesAccept', () => {
  it('accepts everything when accept is empty', () => {
    expect(matchesAccept(file('a.bin', ''), undefined)).toBe(true);
  });

  it('matches extensions case-insensitively', () => {
    expect(matchesAccept(file('Scan.PDF', ''), '.pdf,.png')).toBe(true);
    expect(matchesAccept(file('a.doc', ''), '.pdf,.png')).toBe(false);
  });

  it('matches wildcard and exact mime types', () => {
    expect(matchesAccept(file('a.jpg', 'image/jpeg'), 'image/*')).toBe(true);
    expect(matchesAccept(file('a.pdf', 'application/pdf'), 'application/pdf,image/*')).toBe(true);
    expect(matchesAccept(file('a.txt', 'text/plain'), 'application/pdf,image/*')).toBe(false);
  });
});

describe('filterFiles', () => {
  it('rejects by type and size', () => {
    const { accepted, rejected } = filterFiles(
      [file('ok.pdf', 'application/pdf'), file('bad.txt', 'text/plain'), file('big.pdf', 'application/pdf', 100)],
      { accept: 'application/pdf', maxBytes: 50, multiple: true },
    );
    expect(accepted.map((f) => f.name)).toEqual(['ok.pdf']);
    expect(rejected.map((r) => [r.file.name, r.reason])).toEqual([
      ['bad.txt', 'type'],
      ['big.pdf', 'size'],
    ]);
  });

  it('keeps only the first file when not multiple', () => {
    const { accepted } = filterFiles([file('a.pdf', 'application/pdf'), file('b.pdf', 'application/pdf')], {
      accept: '.pdf',
    });
    expect(accepted.map((f) => f.name)).toEqual(['a.pdf']);
  });
});
