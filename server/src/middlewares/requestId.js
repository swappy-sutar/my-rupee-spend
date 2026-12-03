import crypto from 'node:crypto';

export function requestId(req, res, next) {
  const incomingId = req.headers['x-request-id'];
  const id = typeof incomingId === 'string' && incomingId.trim() ? incomingId.trim() : `req_${crypto.randomUUID().slice(0, 8)}`;
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
}
