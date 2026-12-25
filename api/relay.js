// Backup path for multiplayer: passes messages between a host and guests when their networks cannot connect directly.
// Nothing is stored. Sockets are cut every few minutes by the platform; the game reconnects by itself.
import http from 'node:http';
import { WebSocketServer } from 'ws';
const rooms = new Map(), MAX_ROOMS = 300;
const server = http.createServer((q, r) => { r.writeHead(426, { 'content-type': 'text/plain' }); r.end('WebSocket only'); });
const wss = new WebSocketServer({ server, maxPayload: 32 * 1024 });
const tell = (ws, o) => { if (ws && ws.readyState === 1 && ws.bufferedAmount < 1e6) ws.send(JSON.stringify(o)); };
wss.on('connection', (ws, req) => {
  const q = new URL(req.url, 'http://x').searchParams, room = q.get('room') || '', role = q.get('role'), id = q.get('id') || '';
  let same = false; try { same = new URL(req.headers.origin).host === (req.headers['x-forwarded-host'] || req.headers.host); } catch {}
  if (!same || !/^[A-Z0-9]{6}$/.test(room) || !/^[a-z0-9]{12,24}$/.test(id)) return ws.close(4000, 'bad request');
  ws.on('error', () => {});
  let count = 0, since = Date.now();
  const flood = () => { const n = Date.now(); if (n - since > 5000) { since = n; count = 0; } return ++count > 1500; };
  if (role === 'host') {
    let r = rooms.get(room);
    if (r && r.key !== id) return ws.close(4003, 'taken');
    if (!r) { if (rooms.size >= MAX_ROOMS) return ws.close(4008, 'busy'); r = { key: id, guests: new Map() }; rooms.set(room, r); }
    const old = r.host; r.host = ws; if (old) old.close(4001, 'replaced');
    tell(ws, { r: 'ready' }); for (const g of r.guests.keys()) tell(ws, { r: 'join', id: g });
    ws.on('message', d => { if (flood()) return ws.close(4009, 'too fast'); let m; try { m = JSON.parse(d); } catch { return; }
      const g = r.guests.get(m && m.to); if (!g) return; if (m.bye) g.close(4005, 'bye'); else tell(g, { m: m.m }); });
    ws.on('close', () => { if (r.host !== ws) return; rooms.delete(room); for (const g of r.guests.values()) g.close(4004, 'no host'); });
  } else {
    const r = rooms.get(room); if (!r || !r.host) return ws.close(4004, 'no host');
    if (r.guests.size >= 8 && !r.guests.has(id)) return ws.close(4008, 'full');
    const old = r.guests.get(id); r.guests.set(id, ws); if (old) old.close(4001, 'replaced');
    tell(ws, { r: 'ready' }); tell(r.host, { r: 'join', id });
    ws.on('message', d => { if (flood()) return ws.close(4009, 'too fast'); let m; try { m = JSON.parse(d); } catch { return; } tell(r.host, { from: id, m }); });
    ws.on('close', () => { if (r.guests.get(id) === ws) { r.guests.delete(id); tell(r.host, { r: 'leave', id }); } });
  }
});
export default server;
