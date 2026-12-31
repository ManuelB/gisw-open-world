// Small in-memory Nostr relay for tests, from https://github.com/ManuelB/crypto-manager
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { matchFilters } from 'nostr-tools/filter';
import { verifyEvent } from 'nostr-tools/pure';

/** `limit`: 'connect' answers connections with 429, 'events' refuses events in words. Both can be changed at any time. */
export function startRelay(port = 7447, events = new Map()) {
  const state = { limit: '', connections: 0 };
  const verifyClient = (_, done) => { state.connections++; done(state.limit !== 'connect', 429, 'Too Many Requests'); };
  const server = new WebSocketServer({ port, host: '127.0.0.1', verifyClient });
  const replaceable = (e) => e.kind >= 30000 && e.kind < 40000;
  const slot = (e) => `${e.kind}:${e.pubkey}:${e.tags.find((t) => t[0] === 'd')?.[1] ?? ''}`;

  server.on('connection', (socket) => {
    socket.subscriptions = new Map();
    const send = (...message) => socket.send(JSON.stringify(message));
    socket.on('message', (data) => {
      const [type, ...rest] = JSON.parse(String(data));
      if (type === 'EVENT') {
        const [event] = rest;
        if (state.limit === 'events') return send('OK', event.id, false, 'rate-limited: slow down');
        if (!verifyEvent(event)) return send('OK', event.id, false, 'invalid: bad signature');
        const key = replaceable(event) ? slot(event) : event.id, passing = event.kind >= 20000 && event.kind < 30000;
        const old = events.get(key);
        send('OK', event.id, true, '');
        if (old && (old.id === event.id || old.created_at > event.created_at)) return;
        if (!passing) events.set(key, event);
        for (const client of server.clients) {
          client.subscriptions.forEach((filters, id) => { if (matchFilters(filters, event)) client.send(JSON.stringify(['EVENT', id, event])); });
        }
      } else if (type === 'REQ') {
        const [id, ...filters] = rest;
        const newest = [...events.values()].sort((a, b) => b.created_at - a.created_at);
        const found = filters.flatMap((f) => newest.filter((e) => matchFilters([f], e)).slice(0, Math.min(500, f.limit ?? 500)));
        new Set(found).forEach((e) => send('EVENT', id, e));
        send('EOSE', id);
        socket.subscriptions.set(id, filters);
      } else if (type === 'CLOSE') {
        socket.subscriptions.delete(rest[0]);
      }
    });
  });
  return { events, state, close: () => new Promise((done) => { server.clients.forEach((c) => c.terminate()); server.close(done); }) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  startRelay();
  console.log('Relay running at ws://localhost:7447');
}
