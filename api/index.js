const app = require('../backend/src/app');

module.exports = (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const forwardedPath = url.searchParams.get('__vercel_path');

  if (forwardedPath !== null) {
    url.searchParams.delete('__vercel_path');
    const qs = url.searchParams.toString();
    req.url = `/api/${forwardedPath}${qs ? `?${qs}` : ''}`;
  }

  return app(req, res);
};
