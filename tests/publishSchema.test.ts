import { publishDetailsSchema } from '@/schemas/publish';
describe('publish metadata schema', () => {
  it('accepts license, jurisdictions, and co-authors', () => {
    const result = publishDetailsSchema.safeParse({ title: 'AquaLoop', description: 'A sufficiently long project description for schema validation.', category: 'Projects', visibility: 'private', license: 'proprietary', jurisdictions: ['US', 'EP'], coAuthors: ['did:idif:ben-iro'] });
    expect(result.success).toBe(true);
  });
  it('rejects unsupported jurisdictions', () => {
    const result = publishDetailsSchema.safeParse({ title: 'AquaLoop', description: 'A sufficiently long project description for schema validation.', category: 'Projects', visibility: 'private', jurisdictions: ['ZZ'] });
    expect(result.success).toBe(false);
  });
});
