const jwt = require('jsonwebtoken');
const { db } = require('../database/mysql-connection');
const { JWT_SECRET } = require('../config/env');

const wsClients = new Set();

function createWebSocketAcceptValue(key) {
  return require('crypto')
    .createHash('sha1')
    .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
    .digest('base64');
}

function encodeWebSocketMessage(payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  if (body.length < 126) {
    return Buffer.concat([Buffer.from([0x81, body.length]), body]);
  }
  if (body.length < 65536) {
    const header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(body.length, 2);
    return Buffer.concat([header, body]);
  }
  const header = Buffer.alloc(10);
  header[0] = 0x81;
  header[1] = 127;
  header.writeBigUInt64BE(BigInt(body.length), 2);
  return Buffer.concat([header, body]);
}

function sendWebSocketMessage(socket, payload) {
  if (!socket || socket.destroyed) return;
  try {
    socket.write(encodeWebSocketMessage(payload));
  } catch (_) {}
}

function broadcastAdminEvent(type, payload) {
  for (const client of wsClients) {
    if (client.destroyed || client.user?.role !== 'admin') continue;
    sendWebSocketMessage(client, { type, payload });
  }
}

function attachAdminWebSocketServer(server, sanitizeRole) {
  server.on('upgrade', (req, socket) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (url.pathname !== '/ws') {
        socket.destroy();
        return;
      }

      const wsKey = req.headers['sec-websocket-key'];
      const token = url.searchParams.get('token');
      if (!wsKey || !token) {
        socket.destroy();
        return;
      }

      jwt.verify(token, JWT_SECRET, (err, payload) => {
        if (err) {
          socket.destroy();
          return;
        }

        db.query('SELECT id, username, role FROM users WHERE id = ? LIMIT 1', [payload.id], (dbErr, rows) => {
          if (dbErr || !rows.length) {
            socket.destroy();
            return;
          }

          const user = {
            id: rows[0].id,
            username: rows[0].username,
            role: sanitizeRole(rows[0].role),
          };
          const acceptValue = createWebSocketAcceptValue(wsKey);
          socket.write(
            'HTTP/1.1 101 Switching Protocols\r\n' +
            'Upgrade: websocket\r\n' +
            'Connection: Upgrade\r\n' +
            `Sec-WebSocket-Accept: ${acceptValue}\r\n\r\n`
          );

          socket.user = user;
          wsClients.add(socket);
          sendWebSocketMessage(socket, {
            type: 'connection:ready',
            payload: { role: user.role, userId: user.id, username: user.username },
          });

          socket.on('close', () => wsClients.delete(socket));
          socket.on('end', () => wsClients.delete(socket));
          socket.on('error', () => wsClients.delete(socket));
          socket.on('data', () => {});
        });
      });
    } catch (_) {
      socket.destroy();
    }
  });
}

module.exports = {
  sendWebSocketMessage,
  broadcastAdminEvent,
  attachAdminWebSocketServer,
};
