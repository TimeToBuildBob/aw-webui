import { matchString, Category } from '~/util/classes';
import { parseCategoryImport } from '~/util/importFile';

const cat = (name: string, regex: string): Category =>
  ({ name: [name], rule: { type: 'regex', regex } } as any);

describe('imported categorization with a regex JS cannot compile', () => {
  const imported = JSON.stringify({
    categories: [
      { name: ['Good'], rule: { type: 'regex', regex: 'github' } },
      // valid on the server (Rust regex) but a SyntaxError for new RegExp()
      { name: ['Inline flag'], rule: { type: 'regex', regex: '(?i)youtube' } },
      { name: ['Unclosed'], rule: { type: 'regex', regex: '[' } },
    ],
  });

  test('import accepts the file', () => {
    expect(parseCategoryImport(imported).categories).toHaveLength(3);
  });

  test.each(['(?i)youtube', '['])('matchString does not throw on %s and still matches other categories', bad => {
    const cats = [cat('Good', 'github'), cat('Bad', bad)];
    expect(() => matchString('github.com', cats)).not.toThrow();
    expect(matchString('github.com', cats)?.name).toEqual(['Good']);
  });
});
