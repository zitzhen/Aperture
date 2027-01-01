export interface BuiltinSample {
  id: string;
  label: string;
  fileName: string;
  raw: string;
}

export const BUILTIN_SAMPLES: BuiltinSample[] = [
  {
    id: 'agent-stream',
    label: 'Stream Parser Debug (JSON)',
    fileName: 'openai-agent-session.json',
    raw: JSON.stringify(
      {
        title: 'Debugging JSONL Streaming Parser Backpressure',
        model: 'gpt-4o-2024-11-20',
        created: '2026-12-28 14:22 UTC',
        usage: {
          prompt_tokens: 2840,
          completion_tokens: 1126,
          total_tokens: 3966
        },
        messages: [
          {
            role: 'system',
            content:
              'You are a senior systems engineer assisting with the Aperture repository. Prioritize minimal, zero-dependency TypeScript solutions. Always inspect existing files before proposing edits, and explain trade-offs clearly.'
          },
          {
            role: 'user',
            timestamp: '14:22:08',
            content:
              'We are seeing OOM crashes when users drop a 180MB `.jsonl` conversation archive into Aperture. Can you inspect `src/core/jsonl-reader.ts` and propose a streaming fix that keeps memory flat?'
          },
          {
            role: 'assistant',
            timestamp: '14:22:14',
            reasoning_content:
              'The user reports OOM on 180MB JSONL files. Most likely the current reader calls `await file.text()` and `.split("\\n")`, duplicating the entire string in V8 heap before JSON.parse. Let me read the file first.',
            content: 'Let me inspect `src/core/jsonl-reader.ts` and check how line buffering is currently handled.',
            tool_calls: [
              {
                id: 'call_read_01',
                type: 'function',
                function: {
                  name: 'read_file',
                  arguments: JSON.stringify({
                    path: 'src/core/jsonl-reader.ts',
                    start_line: 1,
                    end_line: 60
                  })
                }
              }
            ]
          },
          {
            role: 'tool',
            tool_call_id: 'call_read_01',
            name: 'read_file',
            duration_ms: 18,
            content: JSON.stringify({
              path: 'src/core/jsonl-reader.ts',
              lines: 24,
              content:
                'export async function parseJsonlFile(file: File) {\n  const text = await file.text();\n  return text.split("\\n").filter(Boolean).map((line) => JSON.parse(line));\n}'
            })
          },
          {
            role: 'assistant',
            timestamp: '14:22:21',
            content:
              'Found the exact root cause. `await file.text()` materializes the entire 180MB UTF-16 string in memory (~360MB heap), and `text.split("\\n")` allocates a second full copy.\n\n### Recommended Fix: `ReadableStream` + `TextDecoder` Chunked Generator\n\n```typescript\nexport async function* streamJsonl(\n  file: File,\n  onProgress?: (bytesRead: number) => void\n): AsyncGenerator<Record<string, unknown>> {\n  const reader = file.stream().getReader();\n  const decoder = new TextDecoder("utf-8");\n  let buffer = "";\n  let bytesRead = 0;\n\n  while (true) {\n    const { value, done } = await reader.read();\n    if (done) break;\n    bytesRead += value.byteLength;\n    onProgress?.(bytesRead);\n    buffer += decoder.decode(value, { stream: true });\n    const lines = buffer.split("\\n");\n    buffer = lines.pop() ?? "";\n    for (const line of lines) {\n      const trimmed = line.trim();\n      if (trimmed) yield JSON.parse(trimmed);\n    }\n  }\n}\n```\n\n> **Why an `AsyncGenerator`?** It lets the React viewer render the first 50 turns immediately while the archive continues indexing.\n\nLet me run the benchmark to confirm peak heap reduction.',
            tool_calls: [
              {
                id: 'call_bench_02',
                type: 'function',
                function: {
                  name: 'run_benchmark',
                  arguments: JSON.stringify({
                    suite: 'jsonl-parser',
                    fixture: 'fixtures/180mb-agent-trace.jsonl',
                    track_heap: true
                  })
                }
              }
            ]
          },
          {
            role: 'tool',
            tool_call_id: 'call_bench_02',
            name: 'run_benchmark',
            duration_ms: 814,
            content: JSON.stringify({
              status: 'ok',
              fixture_size_mb: 180.4,
              records_parsed: 42180,
              elapsed_ms: 814,
              peak_heap_mb: 34.2,
              previous_peak_heap_mb: 612.8
            })
          },
          {
            role: 'assistant',
            timestamp: '14:22:29',
            content:
              'Benchmark results confirm the fix:\n\n- **Peak heap dropped from 612.8 MB to 34.2 MB** (~94% reduction).\n- **42,180 records** parsed in **814 ms** (~221 MB/s throughput).'
          }
        ]
      },
      null,
      2
    )
  },
  {
    id: 'sql-audit',
    label: 'Postgres Latency Audit (JSONL)',
    fileName: 'openai-sql-audit.jsonl',
    raw: [
      {
        role: 'system',
        content:
          'You are a PostgreSQL performance specialist. Diagnose slow queries using EXPLAIN ANALYZE output and recommend safe, zero-downtime index migrations.'
      },
      {
        role: 'user',
        timestamp: '09:14:03',
        content:
          'Our `/api/traces` endpoint jumped from 45ms to 2.4s p95 after `conversation_events` crossed 12M rows:\n\n```sql\nSELECT id, role, created_at\nFROM conversation_events\nWHERE workspace_id = $1 AND role = \'tool\'\nORDER BY created_at DESC\nLIMIT 50;\n```'
      },
      {
        role: 'assistant',
        timestamp: '09:14:09',
        content: 'Let me inspect the query plan and existing indexes.',
        tool_calls: [
          {
            id: 'call_sql_01',
            type: 'function',
            function: {
              name: 'pg_explain',
              arguments: JSON.stringify({
                table: 'conversation_events',
                workspace_id: 'ws_prod_09',
                role: 'tool'
              })
            }
          }
        ]
      },
      {
        role: 'tool',
        tool_call_id: 'call_sql_01',
        name: 'pg_explain',
        duration_ms: 2390,
        content: JSON.stringify({
          error: 'Seq Scan fallback detected',
          plan: 'Limit (actual time=2384.1..2384.2 rows=50) -> Sort (created_at DESC) -> Index Scan using idx_workspace (rows=418220)',
          existing_indexes: ['pkey(id)', 'idx_workspace(workspace_id)']
        })
      },
      {
        role: 'assistant',
        timestamp: '09:14:15',
        content:
          'Postgres is scanning all **418,220 rows** for `workspace_id`, filtering `role = \'tool\'` in memory, then sorting.\n\n### Zero-Downtime Composite Index\n\n```sql\nCREATE INDEX CONCURRENTLY idx_events_ws_role_created\nON conversation_events (workspace_id, role, created_at DESC);\n```\n\n1. `CONCURRENTLY` avoids taking a write lock on the 12M-row table.\n2. Equality columns come first, followed by `created_at DESC`, turning the query into an index-only backward scan (~1.2 ms).'
      }
    ]
      .map((m) => JSON.stringify(m))
      .join('\n')
  }
];
