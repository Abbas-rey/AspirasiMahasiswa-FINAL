import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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

  it('vercel.json menetapkan region Singapore (sin1) untuk latensi rendah ke Supabase ap-southeast-1', () => {
    const vercelConfigPath = path.resolve(process.cwd(), 'vercel.json');
    assert.ok(fs.existsSync(vercelConfigPath), 'staging/vercel.json harus ada');
    const config = JSON.parse(fs.readFileSync(vercelConfigPath, 'utf-8'));
    assert.deepEqual(config.regions, ['sin1']);
  });
});
