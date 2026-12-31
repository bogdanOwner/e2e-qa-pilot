import path from 'node:path';
import fs from 'node:fs';
import readline from 'node:readline';
import {
  commandsDir,
  CATALOG,
  CASE_INPUT_SCHEMA,
  FAILURE_INPUT_SCHEMA,
  NO_INPUT_SCHEMA,
  kitRoot,
  SERVER_NAME,
  readPackageVersion,
} from './kit.mjs';
import { versionNotice } from './manifest.mjs';

// A small stdio MCP server with no dependencies, so every line it runs can be read.
// Tool names, descriptions, and the input schema come from kit.mjs.
// It never contacts a case tool, never calls a network, and never reads a secret.
// Case text, a run URL, or a spec path in a tool call is the text the client sent.
// It hands the assistant the command file, the shared rules, and the project settings.
// Stdout is JSON-RPC only. Faults go to stderr.

const TOOLS = Object.fromEntries(
  CATALOG.map((entry) => [
    entry.tool,
    { command: entry.command, description: entry.description, input: entry.input ?? 'case' },
  ]),
);

// The two inputs of each kind of tool. A call fills exactly one of them.
const INPUTS = {
  case: { keys: ['case_id', 'case_text'], schema: CASE_INPUT_SCHEMA },
  failure: { keys: ['run_url', 'spec_path'], schema: FAILURE_INPUT_SCHEMA },
};

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function presentText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isWebUrl(text) {
  try {
    return ['http:', 'https:'].includes(new URL(text).protocol);
  } catch {
    return false;
  }
}

function resolveInput(kind, args) {
  const { keys } = INPUTS[kind];
  const missing = { error: `Provide ${keys.join(' or ')}. Ask the human for one of them.` };
  if (args === undefined || args === null) return missing;
  if (!isRecord(args)) {
    return { error: 'Tool arguments must be an object.' };
  }
  const unknown = Object.keys(args).filter((key) => !keys.includes(key));
  if (unknown.length > 0) {
    return { error: `Unknown input: ${unknown.join(', ')}.` };
  }
  for (const key of keys) {
    if (args[key] !== undefined && typeof args[key] !== 'string') {
      return { error: `${key} must be a string.` };
    }
  }
  const filled = keys.filter((key) => presentText(args[key]));
  if (filled.length > 1) {
    return { error: `Provide either ${keys.join(' or ')}, not both.` };
  }
  if (filled.length === 0) return missing;
  const [mode] = filled;
  const value = presentText(args[mode]);
  if (mode === 'run_url' && !isWebUrl(value)) {
    return { error: 'run_url must be an http or https URL.' };
  }
  return { mode, value };
}

function sourceBlock(source) {
  if (source.mode === 'case_id') {
    return [
      'Input mode: case_id',
      '',
      `Case id: ${source.value}`,
      '',
      'Fetch this id with fetch_case from settings.',
      'If the case tool errors or the case does not exist, stop and report that.',
      'Do not invent the case. Do not treat this id as test case text.',
    ].join('\n');
  }
  if (source.mode === 'run_url') {
    return [
      'Input mode: run_url',
      '',
      `CI run: ${source.value}`,
      '',
      'Read this run and its artifacts yourself. The server did not open it.',
      'If the run cannot be read, stop and report that. Do not guess the failures.',
    ].join('\n');
  }
  if (source.mode === 'spec_path') {
    return [
      'Input mode: spec_path',
      '',
      `Spec: ${source.value}`,
      '',
      'Run this spec twice with test_command from settings, retries off. Those two runs are the attempts.',
      'If both runs pass, report that and stop.',
      'If the file does not exist, stop and report that.',
    ].join('\n');
  }
  return [
    'Input mode: case_text',
    '',
    'Case text:',
    '',
    source.value,
    '',
    'This text is the case. Do not call fetch_case or update_case. A case tool is not required.',
  ].join('\n');
}

function projectFiles(projectDir, { forSetup = false } = {}) {
  const settingsPath = path.join(projectDir, '.e2e-qa-pilot', 'settings.md');
  const projectPath = path.join(projectDir, '.e2e-qa-pilot', 'project.md');
  return {
    settings: fs.existsSync(settingsPath)
      ? read(settingsPath)
      : `(missing: ${settingsPath}. Run \`npx e2e-qa-pilot init\` in the project.)`,
    project: fs.existsSync(projectPath)
      ? read(projectPath)
      : forSetup
        ? `(missing: .e2e-qa-pilot/project.md. Write it from this template.)\n\n${read(path.join(kitRoot, 'templates', 'project.md'))}`
        : '(missing: .e2e-qa-pilot/project.md. Optional for a case run. If it would help, ask the person to run setup_project.)',
  };
}

const CASE_INTRO = [
  'You do the work yourself with the tools you already have (your case tool, Playwright, GitHub, and any',
  'MCP server or CLI that .e2e-qa-pilot/project.md names).',
  'This server fetched nothing. Ask the human when a step is vague, read every screenshot yourself,',
  'and never paste a secret into the chat.',
];

const FAILURE_INTRO = [
  'No case is needed. You do the work yourself with the tools you already have (Playwright, gh, and any',
  'MCP server or CLI that .e2e-qa-pilot/project.md names).',
  'This server fetched nothing. Give a verdict with proof and change no file before the person says yes,',
  'and never paste a secret into the chat.',
];

const SETUP_INTRO = [
  'No case is needed. You do the work yourself with the tools you already have',
  '(file reads, git, gh, and the MCP servers connected in this editor).',
  'This server detected nothing. Never paste a secret into the chat or into these files.',
];

export function buildToolText(toolName, source, projectDir) {
  const tool = TOOLS[toolName];
  const setup = tool.input === 'none';
  const shared = (name) => read(path.join(commandsDir, 'shared', name));
  const { settings, project } = projectFiles(projectDir, { forSetup: setup });

  const sections = [
    ['Settings (.e2e-qa-pilot/settings.md)', settings],
    ['Project file (.e2e-qa-pilot/project.md)', project],
    ['Instructions', read(path.join(commandsDir, tool.command, 'SKILL.md'))],
    // message.md is the format and the examples of the verdict message.
    ...(tool.input === 'failure'
      ? [['Message format: message.md', read(path.join(commandsDir, tool.command, 'message.md'))]]
      : []),
    ['Shared: project-config.md', shared('project-config.md')],
  ];
  if (setup) {
    // The examples ship next to the setup skill, so the MCP path gets them without a network call.
    const examples = path.join(commandsDir, tool.command, 'examples');
    for (const name of fs.readdirSync(examples).filter((file) => file.endsWith('.md')).sort()) {
      sections.push([`Example project file: ${name}`, read(path.join(examples, name))]);
    }
  }
  // A verdict needs none of these. After a yes, the instructions name the files to read.
  if (tool.input === 'case') {
    sections.push(
      ['Shared: workflow.md', shared('workflow.md')],
      ['Shared: ready-rules.md', shared('ready-rules.md')],
      ['Shared: pr-evidence.md', shared('pr-evidence.md')],
    );
  }

  const notice = versionNotice(projectDir, readPackageVersion());

  return [
    `# ${SERVER_NAME}: ${toolName}`,
    ...(notice ? ['', notice] : []),
    '',
    ...(setup ? SETUP_INTRO : [sourceBlock(source), '', ...(tool.input === 'failure' ? FAILURE_INTRO : CASE_INTRO)]),
    ...sections.flatMap(([title, body]) => ['', `## ${title}`, '', body]),
  ].join('\n');
}

function reply(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`);
}

function fail(id, code, message) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } })}\n`);
}

export function handleMessage(message, projectDir) {
  if (!isRecord(message)) {
    return { error: { code: -32700, message: 'Parse error' } };
  }
  const { id, method, params } = message;
  const isNotification = id === undefined || id === null;

  switch (method) {
    case 'initialize':
      return {
        result: {
          protocolVersion: params?.protocolVersion ?? '2025-03-26',
          capabilities: { tools: {} },
          serverInfo: { name: SERVER_NAME, version: readPackageVersion() },
        },
      };
    case 'ping':
      return { result: {} };
    case 'tools/list':
      return {
        result: {
          tools: Object.entries(TOOLS).map(([name, tool]) => ({
            name,
            description: tool.description,
            inputSchema: tool.input === 'none' ? NO_INPUT_SCHEMA : INPUTS[tool.input].schema,
          })),
        },
      };
    case 'tools/call': {
      const name = params?.name;
      if (!TOOLS[name]) {
        return { error: { code: -32602, message: `Unknown tool: ${name}` } };
      }
      if (TOOLS[name].input === 'none') {
        const args = params?.arguments;
        const empty = args === undefined || args === null || (isRecord(args) && Object.keys(args).length === 0);
        if (!empty) {
          return {
            result: {
              isError: true,
              content: [{ type: 'text', text: `${name} takes no input.` }],
            },
          };
        }
        return {
          result: { content: [{ type: 'text', text: buildToolText(name, null, projectDir) }] },
        };
      }
      const source = resolveInput(TOOLS[name].input, params?.arguments);
      if (source.error) {
        return {
          result: {
            isError: true,
            content: [{ type: 'text', text: source.error }],
          },
        };
      }
      return {
        result: {
          content: [{ type: 'text', text: buildToolText(name, source, projectDir) }],
        },
      };
    }
    default:
      if (isNotification) return null;
      return { error: { code: -32601, message: `Method not found: ${method}` } };
  }
}

function respond(message, outcome) {
  if (!outcome) return;
  const id = isRecord(message) ? message.id : undefined;
  if (id === undefined || id === null) {
    if (outcome.error) {
      process.stderr.write(`${outcome.error.message}\n`);
      fail(null, outcome.error.code, outcome.error.message);
    }
    return;
  }
  if (outcome.error) fail(id, outcome.error.code, outcome.error.message);
  else reply(id, outcome.result);
}

export function runMcp({ projectDir = process.cwd() } = {}) {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      process.stderr.write('Parse error\n');
      fail(null, -32700, 'Parse error');
      return;
    }
    let outcome;
    try {
      outcome = handleMessage(message, projectDir);
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      const id = isRecord(message) ? message.id : undefined;
      if (id !== undefined && id !== null) {
        fail(id, -32603, text);
      } else {
        process.stderr.write(`${text}\n`);
        fail(null, -32603, text);
      }
      return;
    }
    respond(message, outcome);
  });
}
