import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';

let wss = null;

// Track client connections
// candidateClients: Map of cleanEmail -> Set of ws connections
const candidateClients = new Map();
// adminClients: Set of ws connections
const adminClients = new Set();

const extractTokenFromCookie = (cookieHeader = '') => {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('cinecraft_token='));
  return match ? decodeURIComponent(match.slice('cinecraft_token='.length)) : null;
};

const verifyAdminSocketToken = (token) => {
  if (!token || typeof token !== 'string') return null;
  try {
    const jwtSecret = process.env.JWT_SECRET || 'super_secret_jwt_key_cinecraft_2026_change_in_production';
    const decoded = jwt.verify(token, jwtSecret);
    if (decoded && (decoded.role === 'admin' || decoded.role === 'superadmin')) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
};

export const initSocketServer = (server) => {
  try {
    wss = new WebSocketServer({ server });

    wss.on('connection', (ws, req) => {
      let clientEmail = null;
      let isAdmin = false;
      const cookieToken = extractTokenFromCookie(req?.headers?.cookie || '');

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());

          // Candidate requesting access status updates
          if (data.type === 'subscribe_request' && data.email) {
            clientEmail = data.email.toLowerCase().trim();
            if (!candidateClients.has(clientEmail)) {
              candidateClients.set(clientEmail, new Set());
            }
            candidateClients.get(clientEmail).add(ws);
            ws.send(
              JSON.stringify({
                type: 'subscribed',
                email: clientEmail,
                timestamp: new Date().toISOString(),
              })
            );
          }

          // Active Admin listening for live access requests (JWT verified via token or HttpOnly cookie)
          if (data.type === 'subscribe_admin') {
            const adminUser = verifyAdminSocketToken(data.token || cookieToken);
            if (!adminUser) {
              ws.send(
                JSON.stringify({
                  type: 'admin_auth_error',
                  message: 'Unauthorized admin socket subscription.',
                  timestamp: new Date().toISOString(),
                })
              );
              return;
            }
            isAdmin = true;
            adminClients.add(ws);
            ws.send(
              JSON.stringify({
                type: 'admin_subscribed',
                email: adminUser.email,
                timestamp: new Date().toISOString(),
              })
            );
          }
        } catch {
          // Ignore invalid JSON
        }
      });

      ws.on('close', () => {
        if (clientEmail && candidateClients.has(clientEmail)) {
          candidateClients.get(clientEmail).delete(ws);
          if (candidateClients.get(clientEmail).size === 0) {
            candidateClients.delete(clientEmail);
          }
        }
        if (isAdmin) {
          adminClients.delete(ws);
        }
      });

      ws.on('error', () => {
        if (clientEmail && candidateClients.has(clientEmail)) {
          candidateClients.get(clientEmail).delete(ws);
        }
        if (isAdmin) {
          adminClients.delete(ws);
        }
      });
    });

    console.log('[WebSocket Service] Realtime notification engine initialized.');
  } catch (err) {
    console.error('[WebSocket Service Error] Failed to attach WebSocketServer:', err.message);
  }
};

export const notifyNewAccessRequest = (request) => {
  const payload = JSON.stringify({
    type: 'new_access_request',
    request,
    timestamp: new Date().toISOString(),
  });

  for (const client of adminClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
};

export const notifyRequestStatusChanged = ({ email, status, token, permanentGrantToken, user, message }) => {
  const cleanEmail = (email || '').toLowerCase().trim();
  const payload = JSON.stringify({
    type: 'request_status_update',
    email: cleanEmail,
    status, // 'approved' | 'rejected' | 'pending'
    token,
    permanentGrantToken,
    user,
    message,
    timestamp: new Date().toISOString(),
  });

  // Notify candidate clients waiting on this email
  if (candidateClients.has(cleanEmail)) {
    for (const client of candidateClients.get(cleanEmail)) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  // Also broadcast to active admin clients
  for (const client of adminClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
};
