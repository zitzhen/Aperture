import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CLI_BIN = resolve(import.meta.dirname, '../dist/index.js');

describe('@aperture/cli', () => {
  it('converts an OpenAI JSON file into a standalone HTML file with redaction', () => {
    const dir = mkdtempSync(join(tmpdir(), 'aperture-cli-'));
    try {
      const inFile = join(dir, 'trace.json');
      const outFile = join(dir, 'trace.html');
      writeFileSync(
        inFile,
        JSON.stringify({
          title: 'CLI Test Session',
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: 'Be brief.' },
            { role: 'user', content: 'My key is sk-proj-abcdefghijklmnopqrstuvwxyz12345' },
            { role: 'assistant', content: 'Got it.' }
          ]
        })
      );

      const res = spawnSync(process.execPath, [CLI_BIN, inFile, '-o', outFile, '--theme', 'dark', '--redact'], {
        encoding: 'utf8'
      });

      expect(res.status).toBe(0);
      const html = readFileSync(outFile, 'utf8');
      expect(html).toContain('CLI Test Session');
      expect(html).toContain('#141413');
      expect(html).not.toContain('sk-proj-');
      expect(html).toContain('[REDACTED_API_KEY]');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('supports stdin pipe to stdout', () => {
    const jsonl = [
      JSON.stringify({ role: 'user', content: 'Hello from stdin' }),
      JSON.stringify({ role: 'assistant', content: 'Hi there!' })
    ].join('\n');

    const res = spawnSync(process.execPath, [CLI_BIN, '--theme', 'swiss', '--title', 'Piped Run'], {
      input: jsonl,
      encoding: 'utf8'
    });

    expect(res.status).toBe(0);
    expect(res.stdout).toContain('<!doctype html>');
    expect(res.stdout).toContain('Piped Run');
    expect(res.stdout).toContain('Hello from stdin');
  });
});
