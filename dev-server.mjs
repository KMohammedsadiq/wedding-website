import http from 'node:http';
import presignHandler from './api/presign.js';
import verifyPinHandler from './api/verify-pin.js';
import photosHandler from './api/photos/index.js';
import photoByIdHandler from './api/photos/[id].js';

const PORT = Number(process.env.API_PORT || 3001);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (pathname === '/api/presign') {
    return presignHandler(req, res);
  }
  if (pathname === '/api/verify-pin') {
    return verifyPinHandler(req, res);
  }
  if (pathname === '/api/photos') {
    return photosHandler(req, res);
  }

  const photoMatch = pathname.match(/^\/api\/photos\/([^/]+)$/);
  if (photoMatch) {
    req.query = {
      ...Object.fromEntries(url.searchParams.entries()),
      id: decodeURIComponent(photoMatch[1]),
    };
    return photoByIdHandler(req, res);
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'API route not found.' }));
});

server.listen(PORT, () => {
  console.log(`[dev-api] Local API server listening on http://localhost:${PORT}`);
});
