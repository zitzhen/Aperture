# Aperture

**Aperture** is an open-source, reading-first AI conversation log viewer, single-file HTML exporter, and CLI.

Drop or upload an AI conversation `JSON` or `JSONL` file to read System Prompts, User/Assistant turns, Reasoning traces, paired Tool Calls & Results, and syntax-highlighted code blocks — **100% locally in your browser or terminal**.

## Features

- **Reading-First Editorial UI**: 3 built-in reading themes (**Paper Editorial**, **Ink Dark**, **Swiss Technical**), configurable reading width & density, outline navigation, role filters, and live search with inline highlighting.
- **Privacy by Default**: The web viewer parses files entirely client-side — nothing is uploaded to any server.
- **Paired Tool Call & Result Inspector**: Automatically matches `tool_calls` with `role: "tool"` results via `tool_call_id`, with syntax-highlighted JSON, latency badges, and error status.
- **Self-Contained Single-File HTML Export**: Export any conversation to a zero-dependency `.html` file that works offline, with optional **API Key / Bearer Token redaction**.
- **CLI Included**: Convert logs directly from files or `stdin` pipes using the exact same parser and HTML renderer.
- **Adapter Architecture**: Ships with full **OpenAI** support (`Chat Completions JSON`, raw `messages` arrays, and `JSONL`), designed so additional formats (Anthropic, Gemini, Claude Code, Codex CLI) can be added cleanly via `FormatAdapter`.

## Project Structure

```text
packages/
├── core/   # @aperture/core — IR types, OpenAI adapter, highlight.js, redactor, HTML exporter
├── web/    # @aperture/web  — React + Vite + Tailwind reading-first web viewer
└── cli/    # @aperture/cli  — Node CLI (`aperture`)
fixtures/   # Sample OpenAI JSON & JSONL conversation logs
```

## Quick Start

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Start the Web Viewer locally
pnpm dev
```

## CLI Usage

```bash
# Convert an OpenAI JSON or JSONL file to standalone HTML
node packages/cli/dist/index.js fixtures/openai-agent-session.json -o session.html

# Choose a theme, redact API keys, and open in browser
node packages/cli/dist/index.js fixtures/openai-sql-audit.jsonl -o audit.html --theme dark --redact --open

# Pipe from stdin
cat fixtures/openai-sql-audit.jsonl | node packages/cli/dist/index.js --theme swiss --title "SQL Audit" > audit.html
```

### CLI Options

| Flag | Description |
| --- | --- |
| `-o, --output <path>` | Output HTML file path (defaults to `<input>.html`, or `stdout` for stdin) |
| `-t, --theme <name>` | Reading theme: `editorial` (default), `dark`, or `swiss` |
| `--title <text>` | Override the document title |
| `--expand-system` | Expand System Prompt blocks by default |
| `--redact` | Mask common API keys (`sk-...`), AWS keys, and Bearer tokens |
| `--open` | Open the generated HTML in your default browser |

## Adding a New Format Adapter

Implement `FormatAdapter` in `packages/core/src/adapters/` and register it via `registerAdapter`:

```ts
import { registerAdapter, type FormatAdapter } from '@aperture/core';

export const myAdapter: FormatAdapter = {
  id: 'my-format',
  name: 'My Format',
  detect(raw) {
    return raw.includes('"my_schema"');
  },
  parse(raw, options) {
    // Return normalized ConversationDocument
  }
};

registerAdapter(myAdapter);
```

## Development & Testing

```bash
pnpm typecheck
pnpm test
pnpm build
```

## License

MIT © 2027 ZIT小圳创科工作室 — see [LICENSE](./LICENSE).
