import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Placeholder test for increment 01: guards the installable-app setup, which
// is easy to break silently (wrong paths only fail on the deployed site).
const publicDir = resolve(import.meta.dirname, '../public');
const manifest = JSON.parse(readFileSync(resolve(publicDir, 'manifest.webmanifest'), 'utf8'));

describe('web app manifest', () => {
  it('has the agreed name and portrait orientation', () => {
    expect(manifest.name).toBe('trtl-app');
    expect(manifest.orientation).toBe('portrait');
    expect(manifest.display).toBe('standalone');
  });

  it('uses relative URLs so it works under the GitHub Pages subpath', () => {
    expect(manifest.start_url.startsWith('/')).toBe(false);
    expect(manifest.scope.startsWith('/')).toBe(false);
    for (const icon of manifest.icons) expect(icon.src.startsWith('/')).toBe(false);
  });

  it('references icon files that exist', () => {
    for (const icon of manifest.icons) {
      expect(existsSync(resolve(publicDir, icon.src)), icon.src).toBe(true);
    }
  });

  it('includes the 192px and 512px PNG icons required for installation', () => {
    const sizes = manifest.icons.filter((i) => i.type === 'image/png').map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
  });
});
