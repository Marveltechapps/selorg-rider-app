/**
 * RID-04: Maps API key must not ship in tracked source; config must tolerate
 * a missing key without crashing module load.
 */
import {describe, expect, it} from '@jest/globals';
import fs from 'fs';
import path from 'path';

describe('RID-04 Google Maps API key security', () => {
  const root = path.join(__dirname, '..');
  const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  const example = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

  it('ignores local .env files and keeps .env.example', () => {
    expect(gitignore).toMatch(/^\.env$/m);
    expect(gitignore).toMatch(/^\.env\.\*$/m);
    expect(gitignore).toContain('!.env.example');
  });

  it('example uses a placeholder, not a live AIza key', () => {
    const line = example
      .split(/\r?\n/)
      .find((l) => l.startsWith('GOOGLE_MAPS_API_KEY='));
    expect(line).toBeTruthy();
    const value = line!.slice('GOOGLE_MAPS_API_KEY='.length).trim();
    expect(value).toBe('your-google-maps-api-key');
    expect(value.startsWith('AIza')).toBe(false);
  });

  it('does not track a committed .env in the working tree index expectation', () => {
    // Local .env may exist for developers; it must remain gitignored.
    expect(gitignore).toMatch(/^\.env$/m);
  });
});
