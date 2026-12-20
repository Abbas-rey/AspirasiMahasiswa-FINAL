import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import robots from '../../src/app/robots.ts';
import sitemap from '../../src/app/sitemap.ts';

describe('Staging Environment Guardrails — SEO & Indexing Isolation', () => {
  it('robots() memblokir seluruh crawler pada lingkungan Staging', () => {
    const config = robots();
    assert.ok(!Array.isArray(config.rules));
    assert.equal(config.rules.userAgent, '*');
    assert.equal(config.rules.disallow, '/');
  });

  it('sitemap() mengembalikan array kosong dan tidak membocorkan domain Production', () => {
    const entries = sitemap();
    assert.ok(Array.isArray(entries));
    assert.equal(entries.length, 0);
  });
});
