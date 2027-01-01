import { describe, expect, it } from 'vitest';
import {
  exportToHtml,
  highlightCode,
  parseConversation,
  redactDocument
} from '../src/index.js';

describe('@aperture/core', () => {
  it('parses OpenAI Chat Completions JSON and pairs tool_calls with tool results', () => {
    const payload = JSON.stringify({
      title: 'Tool Pairing Test',
      model: 'gpt-4o',
      usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
      messages: [
        { role: 'system', content: 'You are concise.' },
        { role: 'user', content: 'Check package.json' },
        {
          role: 'assistant',
          reasoning_content: 'Need to inspect package.json first.',
          content: 'Reading file.',
          tool_calls: [
            {
              id: 'call_1',
              type: 'function',
              function: { name: 'read_file', arguments: '{"path":"package.json"}' }
            }
          ]
        },
        {
          role: 'tool',
          tool_call_id: 'call_1',
          name: 'read_file',
          duration_ms: 12,
          content: '{"name":"aperture"}'
        },
        { role: 'assistant', content: 'All good.' }
      ]
    });

    const doc = parseConversation(payload);
    expect(doc.title).toBe('Tool Pairing Test');
    expect(doc.model).toBe('gpt-4o');
    expect(doc.systemPrompts).toHaveLength(1);
    expect(doc.turns).toHaveLength(3);
    expect(doc.stats.toolCalls).toBe(1);
    expect(doc.turns[1]?.reasoning).toContain('package.json');
    expect(doc.turns[1]?.toolCalls[0]?.result?.formatted).toContain('"name": "aperture"');
    expect(doc.turns[1]?.toolCalls[0]?.result?.durationMs).toBe(12);
  });

  it('parses OpenAI JSONL and collects warnings on malformed lines without throwing', () => {
    const jsonl = [
      JSON.stringify({ role: 'system', content: 'System rule' }),
      JSON.stringify({ role: 'user', content: 'Hello' }),
      '{bad json line',
      JSON.stringify({ role: 'assistant', content: 'World' })
    ].join('\n');

    const doc = parseConversation(jsonl, { fileName: 'trace.jsonl' });
    expect(doc.title).toBe('trace');
    expect(doc.sourceFormat).toBe('OpenAI JSONL');
    expect(doc.turns).toHaveLength(2);
    expect(doc.warnings).toHaveLength(1);
    expect(doc.warnings[0]?.line).toBe(3);
  });

  it('extracts multimodal image_url attachments', () => {
    const payload = JSON.stringify([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Describe this screenshot' },
          { type: 'image_url', image_url: { url: 'https://example.com/shot.png', detail: 'high' } }
        ]
      }
    ]);

    const doc = parseConversation(payload);
    expect(doc.turns[0]?.content).toBe('Describe this screenshot');
    expect(doc.turns[0]?.images?.[0]?.url).toBe('https://example.com/shot.png');
  });

  it('highlights code safely and escapes HTML', () => {
    const ts = highlightCode('const x: number = 42;', 'typescript');
    expect(ts).toContain('hljs-keyword');
    const escaped = highlightCode('<script>alert(1)</script>', 'plain');
    expect(escaped).not.toContain('<script>');
  });

  it('redacts API keys and bearer tokens when exporting', () => {
    const raw = JSON.stringify([
      { role: 'user', content: 'Key is sk-proj-1234567890abcdefghijklmno and Bearer eyJhbGciOiJIUzI1NiJ9.payload' }
    ]);
    const doc = parseConversation(raw);
    const redacted = redactDocument(doc);
    expect(redacted.turns[0]?.content).not.toContain('sk-proj-');
    expect(redacted.turns[0]?.content).toContain('[REDACTED_API_KEY]');
    expect(redacted.turns[0]?.content).toContain('[REDACTED_TOKEN]');

    const html = exportToHtml(doc, { theme: 'dark', redact: true });
    expect(html).toContain('<!doctype html>');
    expect(html).not.toContain('sk-proj-');
    expect(html).toContain('Exported with Aperture');
  });
});
