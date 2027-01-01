#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { parseArgs } from 'node:util';
import { exportToHtml, parseConversation, type ReadingTheme } from '@aperture/core';

const VERSION = '0.1.0';

const HELP_TEXT = `Aperture v${VERSION} — Convert OpenAI JSON / JSONL conversation logs to standalone HTML

Usage:
  aperture <input.json|jsonl> [options]
  cat trace.jsonl | aperture -o trace.html [options]

Options:
  -o, --output <path>   Output HTML file path (defaults to <input>.html, or stdout if reading stdin without -o)
  -t, --theme <name>    Reading theme: editorial (default) | dark | swiss
      --title <text>    Override document title
      --expand-system   Expand system prompt blocks by default
      --redact          Redact API keys (sk-...) and Bearer tokens before exporting
      --open            Open the generated HTML file in your default browser
  -h, --help            Show this help message
  -v, --version         Show version number
`;

function readStdin(): Promise<string> {
  return new Promise((resolveStr, reject) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => resolveStr(data));
    process.stdin.on('error', reject);
  });
}

function openInBrowser(filePath: string): void {
  const abs = resolve(filePath);
  const cmd =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
      ? 'cmd'
      : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', abs] : [abs];
  const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
  child.unref();
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      output: { type: 'string', short: 'o' },
      theme: { type: 'string', short: 't', default: 'editorial' },
      title: { type: 'string' },
      'expand-system': { type: 'boolean', default: false },
      redact: { type: 'boolean', default: false },
      open: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', short: 'v', default: false }
    }
  });

  if (values.help) {
    process.stdout.write(HELP_TEXT);
    return;
  }

  if (values.version) {
    process.stdout.write(`${VERSION}\n`);
    return;
  }

  const theme = values.theme as ReadingTheme;
  if (!['editorial', 'dark', 'swiss'].includes(theme)) {
    throw new Error(`Invalid theme "${values.theme}". Expected editorial, dark, or swiss.`);
  }

  const inputPath = positionals[0];
  let rawInput = '';
  let fileName: string | undefined;

  if (inputPath) {
    rawInput = readFileSync(inputPath, 'utf8');
    fileName = basename(inputPath);
  } else if (!process.stdin.isTTY) {
    rawInput = await readStdin();
    fileName = 'stdin-conversation.jsonl';
  } else {
    process.stderr.write(HELP_TEXT);
    process.exitCode = 1;
    return;
  }

  const doc = parseConversation(rawInput, { fileName });

  for (const w of doc.warnings) {
    process.stderr.write(`[aperture warn]${w.line ? ` line ${w.line}:` : ''} ${w.message}\n`);
  }

  const html = exportToHtml(doc, {
    theme,
    title: values.title,
    expandSystem: Boolean(values['expand-system']),
    redact: Boolean(values.redact)
  });

  let outputPath = values.output;
  if (!outputPath && inputPath) {
    const ext = extname(inputPath);
    const stem = ext ? inputPath.slice(0, -ext.length) : inputPath;
    outputPath = `${stem}.html`;
  }

  if (outputPath) {
    const target = resolve(outputPath);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html, 'utf8');
    process.stderr.write(
      `Generated ${join(dirname(outputPath), basename(outputPath))} (${doc.stats.turns} turns, ${doc.stats.toolCalls} tool calls)\n`
    );
    if (values.open) {
      openInBrowser(target);
    }
  } else {
    process.stdout.write(html);
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`[aperture error] ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});
