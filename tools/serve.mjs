import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const host = '127.0.0.1';
const args = process.argv.slice(2);
const ports = args.filter((arg) => arg !== '--open');
const firstPort = Number(ports[0] ?? 8080);
if (ports.length > 1 || !Number.isInteger(firstPort) || firstPort < 1 || firstPort > 65535) {
  console.error('Usage: node tools/serve.mjs [port] [--open]');
  process.exit(1);
}

const mimeTypes = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.hdr': 'image/vnd.radiance',
}));

function reply(res, status, message) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(message);
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return reply(res, 405, 'Method Not Allowed');
  }

  let pathname;
  try {
    // Decode the raw path before any URL parser can remove dot segments.
    pathname = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    return reply(res, 400, 'Bad Request');
  }

  const segments = pathname.split('/').filter(Boolean);
  if (!pathname.startsWith('/') || /[\\:\x00-\x1f]/.test(pathname)
      || segments.some((segment) => segment.startsWith('.') || /[ .]$/.test(segment))) {
    return reply(res, 403, 'Forbidden');
  }
  if (pathname.endsWith('/')) segments.push('index.html');

  let file;
  let info;
  try {
    file = await realpath(join(root, ...segments));
    const resolved = relative(root, file);
    if (isAbsolute(resolved) || resolved.split(sep).some((segment) => segment.startsWith('.'))) {
      return reply(res, 403, 'Forbidden');
    }
    info = await stat(file);
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) return reply(res, 404, 'Not Found');
    if (['EACCES', 'EPERM'].includes(error.code)) return reply(res, 403, 'Forbidden');
    return reply(res, 500, 'Internal Server Error');
  }
  if (!info.isFile()) return reply(res, 404, 'Not Found');

  res.writeHead(200, {
    'Content-Type': mimeTypes.get(extname(file).toLowerCase()) ?? 'application/octet-stream',
    'Content-Length': info.size,
  });
  if (req.method === 'HEAD') return res.end();
  try {
    await pipeline(createReadStream(file), res);
  } catch {
    res.destroy();
  }
});

function listen(port) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen({ host, port, backlog: 1024 }, () => {
      server.off('error', reject);
      resolve();
    });
  });
}

function openBrowser(url) {
  const [command, ...browserArgs] = process.platform === 'win32'
    ? ['cmd.exe', '/d', '/c', 'start', '""', url]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', url];
  const browser = spawn(command, browserArgs, {
    stdio: 'ignore',
    detached: true,
    windowsVerbatimArguments: process.platform === 'win32',
  });
  browser.on('error', (error) => console.error('Could not open browser:', error.message));
  browser.unref();
}

const lastPort = Math.min(firstPort + 10, 65535);
for (let port = firstPort; port <= lastPort; port++) {
  try {
    await listen(port);
  } catch (error) {
    if (error.code === 'EADDRINUSE' && port < lastPort) continue;
    console.error(error.message);
    process.exitCode = 1;
    break;
  }
  const url = 'http://' + host + ':' + port + '/';
  console.log(url);
  if (args.includes('--open')) openBrowser(url);
  break;
}
