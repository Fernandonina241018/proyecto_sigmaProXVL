// _jsAttr/_attr viven en indexx-analysis.js y se usan para meter nombres en
// atributos HTML (onclick="...", title="..."). El escapeHtml de ese archivo
// es DOM-based y NO escapa comillas: un " en el nombre rompía el atributo.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

const src = readFileSync('js/core/indexx-analysis.js', 'utf8');
function grab(name) {
  const m = src.match(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}'));
  if (!m) throw new Error('no se encontró ' + name);
  return m[0];
}
const { _jsAttr, _attr } = new Function(
  grab('_jsAttr') + '\n' + grab('_attr') + '\nreturn { _jsAttr: _jsAttr, _attr: _attr };'
)();

describe('_jsAttr / _attr en indexx-analysis.js', () => {
  it('_jsAttr escapa comillas y & para un onclick="..."', () => {
    const out = _jsAttr('a"b&c\\d\'e');
    expect(out).not.toMatch(/["<>]/);
    expect(out.replace(/&(?:quot|amp|lt|gt);/g, '')).not.toContain('&');
    expect(out).toContain('&quot;');
    expect(out).toContain('&amp;');
    expect(out).toContain("\\'");
  });

  it('_attr neutraliza comillas sin meter backslashes', () => {
    const out = _attr('x" onmouseover="alert(1)');
    expect(out).toBe('x&quot; onmouseover=&quot;alert(1)');
    expect(_attr('a&b')).toBe('a&amp;b');
  });
});
