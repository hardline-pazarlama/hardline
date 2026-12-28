// Canlı siteyi yerelde gösterir ve shopify-font.css'i ekler. Çalıştır: node anasayfa-font/onizleme.mjs
// Neue Haas Grotesk tasarımı: node anasayfa-font/onizleme.mjs haas
// Salt okunur: GET dışındaki istekler (sepet, sipariş, form) canlı siteye iletilmez.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const SITE = 'https://www.hardlinenutrition.com';
const PORT = Number(process.env.PORT || 4173);
const CSS = ['shopify-font.css', ...(process.argv[2] === 'haas' ? ['haas-font.css'] : [])];
const local = (f) => readFile(new URL('./' + f, import.meta.url));

createServer(async (req, res) => {
  try {
    if (req.url === '/__shopify-font.css') {
      res.writeHead(200, { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(Buffer.concat(await Promise.all(CSS.map(local))));
    }
    const font = req.url.match(/^\/__fonts\/([a-z-]+\.woff2)$/);
    if (font) {
      res.writeHead(200, { 'content-type': 'font/woff2' });
      return res.end(await local('fonts/' + font[1]));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end('Önizleme salt okunurdur');
    }
    const target = SITE + (req.url.startsWith('/') ? req.url : '/');
    const r = await fetch(target, { method: req.method, headers: { accept: req.headers.accept || '*/*', 'accept-language': 'tr', 'user-agent': req.headers['user-agent'] || 'Mozilla/5.0' } });
    const type = r.headers.get('content-type') || 'application/octet-stream';
    let body = Buffer.from(await r.arrayBuffer());
    if (/text\/html|json/.test(type)) {
      // Panel içeriğinde "Hardlıne" (noktasız ı) yazıyor; eski büyük harf stili bunu gizliyordu.
      // Burada yalnız önizleme için düzeltilir, canlıda panelden düzeltilmelidir.
      let text = body.toString('utf8').replaceAll('Hardlıne', 'Hardline').replaceAll('Hardl\\u0131ne', 'Hardline');
      if (type.includes('text/html')) text = text.replace('</head>', '<link rel="stylesheet" href="/__shopify-font.css"></head>');
      body = Buffer.from(text);
    }
    res.writeHead(r.status, { 'content-type': type });
    res.end(body);
  } catch (e) {
    res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Canlı siteye ulaşılamadı: ' + e.message);
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Önizleme: http://localhost:${PORT}`));
