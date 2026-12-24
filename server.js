/* StudyBuddy server. Uses only what ships with Node, so there is nothing to install. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = __dirname;
const FIRST = Number(process.env.PORT) || 4321;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
    const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(body); };
    let url;
    try { url = decodeURIComponent(req.url.split('?')[0]); } catch (e) { return send(400, 'text/plain', 'Bad request'); }
    if (url === '/api/test') return send(200, 'application/json', JSON.stringify({ message: 'StudyBuddy API is working!', timestamp: new Date().toISOString() }));

    const file = path.join(ROOT, url === '/' ? 'index.html' : url);
    const rel = path.relative(ROOT, file);
    /* stay inside this folder, and never serve hidden files such as .env */
    if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(p => p.startsWith('.'))) return send(404, 'text/plain', 'Not found');
    fs.readFile(file, (err, data) => err ? send(404, 'text/plain', 'Not found') : send(200, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', data));
});

let port = FIRST;
server.on('error', e => {
    if ((e.code === 'EADDRINUSE' || e.code === 'EACCES') && port < FIRST + 20) {
        console.log('Port ' + port + ' is taken, trying ' + (port + 1));
        port += 1;
        return server.listen(port);
    }
    console.error('Could not start StudyBuddy: ' + e.message);
    process.exit(1);
});
server.on('listening', () => {
    const url = 'http://localhost:' + port;
    console.log('\n  StudyBuddy is running at ' + url + '\n  Keep this window open. Press Ctrl+C to stop.\n');
    if (process.argv.includes('--open')) {
        const c = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
        spawn(c[0], c[1], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
    }
});
server.listen(port);
