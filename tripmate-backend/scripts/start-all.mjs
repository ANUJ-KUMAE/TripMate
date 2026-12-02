import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const envPath = path.join(rootDir, '.env');
const nestCliPath = path.join(rootDir, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js');

if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const isWatch = process.argv.includes('--watch');
const isBuildOnly = process.argv.includes('--build');

const SERVICES = [
  { name: 'api-gateway', color: '\x1b[36m' },
  { name: 'auth-service', color: '\x1b[35m' },
  { name: 'property-service', color: '\x1b[33m' },
  { name: 'booking-service', color: '\x1b[32m' },
];

const RESET = '\x1b[0m';
const children = new Set();
let shuttingDown = false;

function prefixStream(stream, prefix) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        process.stdout.write(`${prefix} ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      process.stdout.write(`${prefix} ${buffer}\n`);
    }
  });
}

function runNestCommand(args, service) {
  const child = spawn(process.execPath, [nestCliPath, ...args, service.name], {
    cwd: rootDir,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const prefix = `${service.color}[${service.name}]${RESET}`;
  prefixStream(child.stdout, prefix);
  prefixStream(child.stderr, prefix);

  return child;
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }

  setTimeout(() => {
    for (const child of children) {
      if (!child.killed) {
        child.kill('SIGKILL');
      }
    }
    process.exit(exitCode);
  }, 1500).unref();
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

if (isBuildOnly) {
  for (const service of SERVICES) {
    await new Promise((resolve, reject) => {
      const child = runNestCommand(['build'], service);
      child.on('exit', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Build failed for ${service.name} with exit code ${code}`));
      });
    });
  }
  process.exit(0);
}

const commandArgs = isWatch ? ['start', '--watch'] : ['start'];

for (const service of SERVICES) {
  const child = runNestCommand(commandArgs, service);
  children.add(child);

  child.on('exit', (code) => {
    children.delete(child);
    if (!shuttingDown && code !== 0) {
      console.error(`${service.color}[${service.name}]${RESET} exited with code ${code}`);
      shutdown(code ?? 1);
    } else if (children.size === 0) {
      process.exit(code ?? 0);
    }
  });
}
