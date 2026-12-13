// La SPA se sirve desde GitHub Pages, que no permite headers propios: la
// única CSP es la del <meta>. Este test impide borrarla, debilitarla o dejar
// el origen de la API fuera de connect-src al cambiarlo en config.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

const html = readFileSync('indexx.html', 'utf8');
const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);

describe('CSP de indexx.html', () => {
  it('existe y va antes del primer <script>', () => {
    expect(meta).not.toBeNull();
    expect(html.indexOf('http-equiv="Content-Security-Policy"')).toBeLessThan(html.indexOf('<script'));
  });

  it('bloquea exfiltración y scripts remotos no listados', () => {
    const p = meta[1];
    expect(p).toContain("default-src 'self'");
    expect(p).toContain("object-src 'none'");
    // `about:` permite el <base href="about:srcdoc"> de la vista previa de
    // firma; sin él, el índice del reporte navegaba a indexx.html.
    expect(p).toContain("base-uri 'self' about:");
    expect(p).not.toContain("'unsafe-eval'");
    // El origen real de la API debe estar permitido en connect-src.
    const api = (readFileSync('js/core/config.js', 'utf8').match(/https:\/\/[a-z0-9.-]+\.fly\.dev/) || [])[0];
    expect(api).toBeTruthy();
    expect(p).toContain(`connect-src 'self' ${api}`);
  });
});
