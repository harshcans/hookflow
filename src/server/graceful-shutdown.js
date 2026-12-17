const shutdowns = new WeakMap();

export function closeHttpServer(server, timeoutMs = 10_000) {
  const existingShutdown = shutdowns.get(server);
  if (existingShutdown) return existingShutdown;

  const shutdown = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      server.closeAllConnections?.();
      reject(new Error(`HTTP server did not close within ${timeoutMs} ms`));
    }, timeoutMs);
    timer.unref();

    server.close((error) => {
      clearTimeout(timer);
      if (error) reject(error);
      else resolve();
    });
    server.closeIdleConnections?.();
  });

  shutdowns.set(server, shutdown);
  return shutdown;
}
