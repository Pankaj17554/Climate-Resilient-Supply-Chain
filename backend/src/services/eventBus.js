// Lightweight Server-Sent Events (SSE) Event Bus for real-time updates
// Zero external dependencies — works natively with Express & EventSource.

const clients = new Set();

export function registerSseClient(req, res, user) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();

  const client = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    res,
    userId: user?.userId || 'anon',
    role: user?.role || 'guest',
  };
  clients.add(client);

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, clientId: client.id, role: client.role })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      clients.delete(client);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    clients.delete(client);
  });
}

export function broadcastEvent(eventType, payload = {}, filterFn = null) {
  const frame = `event: ${eventType}\ndata: ${JSON.stringify({
    type: eventType,
    timestamp: new Date().toISOString(),
    ...payload,
  })}\n\n`;

  for (const client of clients) {
    if (filterFn && !filterFn(client)) continue;
    try {
      client.res.write(frame);
    } catch {
      clients.delete(client);
    }
  }
}

export function getActiveSseClientCount() {
  return clients.size;
}
