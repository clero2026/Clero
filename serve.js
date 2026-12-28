// Tiny static server for previewing this folder: node serve.js  ->  http://localhost:4815
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const port = Number(process.env.PORT) || 4815;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
};

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  // Same addresses as the live site: /about opens about.html, and /about.html moves to /about
  if (urlPath.endsWith('.html')) {
    const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    res.writeHead(308, { Location: encodeURI(urlPath.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')).replace(/^\/{2,}/, '/') + query });
    return res.end();
  }
  const page = urlPath === '/' ? 'index.html' : path.extname(urlPath) ? urlPath : urlPath + '.html';
  const file = path.normalize(path.join(root, page));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(port, () => console.log(`Clero hom15 preview on http://localhost:${port}`));
