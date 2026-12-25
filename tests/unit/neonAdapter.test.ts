import { describe, expect, it } from 'vitest';
import { translateSqliteToPostgres } from '../../api/_lib/neonAdapter';

describe('neonAdapter SQL translator', () => {
  it('converts positional ? placeholders to $1, $2 while ignoring quoted question marks', () => {
    const out = translateSqliteToPostgres(
      "SELECT * FROM articles WHERE headline != 'What?' AND id = ? AND primary_category = ?"
    );
    expect(out).toBe(
      "SELECT * FROM articles WHERE headline != 'What?' AND id = $1 AND primary_category = $2"
    );
  });

  it('converts INSERT OR IGNORE INTO into ON CONFLICT DO NOTHING', () => {
    const out = translateSqliteToPostgres('INSERT OR IGNORE INTO article_categories (article_id, category_slug) VALUES (?, ?)');
    expect(out).toBe('INSERT INTO article_categories (article_id, category_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING');
  });

  it('converts SQLite 2-arg scalar MAX() to PostgreSQL GREATEST()', () => {
    const out = translateSqliteToPostgres('UPDATE articles SET bookmarks = MAX(0, bookmarks + ?) WHERE id = ?');
    expect(out).toBe('UPDATE articles SET bookmarks = GREATEST(0, bookmarks + $1) WHERE id = $2');
  });
});
