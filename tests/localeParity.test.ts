import en from '@/locales/en.json';
import de from '@/locales/de.json';
function keys(value: unknown, prefix = ''): string[] { if (!value || typeof value !== 'object' || Array.isArray(value)) return [prefix]; return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key)); }
describe('locale key parity', () => { it('keeps English and German translation keys aligned', () => { expect(keys(de).sort()).toEqual(keys(en).sort()); }); });
