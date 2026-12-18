import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { extname, resolve, sep } from 'node:path';

const PORT = Number(process.env.PORT || process.env.PARTY_PORT || 8787);
const HOST = process.env.PARTY_HOST || '0.0.0.0';
const ROOM_CAPACITY = 4;
const MAX_SAVE_LENGTH = 512 * 1024;
const MAX_MESSAGE_LENGTH = 1100 * 1024;
const MAX_WORLD_PEDS = 192;
const DIST = resolve('dist');
const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json'], ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.webp', 'image/webp'],
  ['.ico', 'image/x-icon'], ['.ttf', 'font/ttf'], ['.woff', 'font/woff'], ['.woff2', 'font/woff2'],
  ['.wasm', 'application/wasm'], ['.mp4', 'video/mp4'], ['.bin', 'application/octet-stream'],
]);
const rooms = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const colors = ['#75d49a', '#f5bd4f', '#7db9ff', '#ff8b7e'];

function validSave(value) {
  if (typeof value !== 'string' || value.length > MAX_SAVE_LENGTH) return undefined;
  try {
    const save = JSON.parse(value);
    const location = save?.savedLocation;
    if (save?.version !== 1 || !location ||
        ![location.x, location.y, location.z, location.heading, location.timeMinutes]
          .every(number => typeof number === 'number' && Number.isFinite(number))) return undefined;
    return value;
  } catch { return undefined; }
}

const server = createServer((request, response) => {
  if (request.url === '/healthz') {
    response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' }); response.end(); return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`).pathname); }
  catch { response.writeHead(400); response.end('Bad request'); return; }
  const file = resolve(DIST, pathname === '/' ? 'index.html' : `.${pathname}`);
  if (file !== DIST && !file.startsWith(`${DIST}${sep}`)) { response.writeHead(400); response.end('Bad path'); return; }
  void stat(file).then(info => {
    if (!info.isFile()) { response.writeHead(404); response.end('Not found'); return; }
    const cache = file.endsWith('.html') ? 'no-cache' : 'public, max-age=3600';
    response.writeHead(200, { 'content-type': MIME_TYPES.get(extname(file).toLowerCase()) || 'application/octet-stream', 'cache-control': cache });
    if (request.method === 'HEAD') { response.end(); return; }
    createReadStream(file).on('error', () => { if (!response.headersSent) response.writeHead(404); response.end(); }).pipe(response);
  }).catch(() => { response.writeHead(404); response.end('Not found'); });
});

server.on('upgrade', (request, socket) => {
  const key = request.headers['sec-websocket-key'];
  if (request.url !== '/party' || request.headers.upgrade?.toLowerCase() !== 'websocket' || typeof key !== 'string') {
    socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.setNoDelay(true);
  const client = { socket, room: undefined, id: randomUUID(), buffer: Buffer.alloc(0), closed: false };
  clients.set(client.id, client);
  socket.on('data', chunk => receive(client, chunk));
  socket.on('error', () => leave(client));
  socket.on('close', () => { client.closed = true; leave(client); clients.delete(client.id); });
});

function receive(client, chunk) {
  if (client.closed) return;
  client.buffer = Buffer.concat([client.buffer, chunk]);
  while (client.buffer.length >= 2) {
    const first = client.buffer[0], second = client.buffer[1];
    const opcode = first & 0x0f, masked = (second & 0x80) !== 0;
    let length = second & 0x7f, offset = 2;
    if (!masked) return close(client, 1002, 'Client frames must be masked');
    if (length === 126) {
      if (client.buffer.length < 4) return;
      length = client.buffer.readUInt16BE(2); offset = 4;
    } else if (length === 127) {
      if (client.buffer.length < 10) return;
      const wide = client.buffer.readBigUInt64BE(2);
      if (wide > BigInt(MAX_MESSAGE_LENGTH)) return close(client, 1009, 'Message too large');
      length = Number(wide); offset = 10;
    }
    if (length > MAX_MESSAGE_LENGTH) return close(client, 1009, 'Message too large');
    if (client.buffer.length < offset + 4 + length) return;
    const mask = client.buffer.subarray(offset, offset + 4); offset += 4;
    const payload = Buffer.from(client.buffer.subarray(offset, offset + length));
    client.buffer = client.buffer.subarray(offset + length);
    for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
    if (opcode === 8) return close(client, 1000, '');
    if (opcode === 9) { sendFrame(client.socket, 10, payload); continue; }
    if (opcode !== 1 || !(first & 0x80)) return close(client, 1003, 'Text messages only');
    let message;
    try { message = JSON.parse(payload.toString('utf8')); }
    catch { send(client, { type: 'error', message: 'Invalid room message.' }); continue; }
    handle(client, message);
  }
}

function handle(client, message) {
  if (message.type === 'create') {
    const code = newRoomCode();
    rooms.set(code, { owner: client.id, members: new Map(), save: validSave(message.save), world: [] });
    join(client, code, message.name);
    return;
  }
  if (message.type === 'join') {
    const code = String(message.code || '').toUpperCase();
    const room = rooms.get(code);
    if (!room) return send(client, { type: 'error', message: 'Room not found. Check the invite code.' });
    if (room.members.size >= ROOM_CAPACITY) return send(client, { type: 'error', message: 'This room is full (4 players maximum).' });
    if (!room.save) room.save = validSave(message.save);
    join(client, code, message.name);
    return;
  }
  if (message.type === 'state' && client.room) {
    const room=rooms.get(client.room),member = room?.members.get(client.id);
    const state = validState(message.state);
    if (!member || !state) return;
    member.state = state;
    if(room.owner===client.id&&Array.isArray(message.world))room.world=validWorld(message.world);
    broadcast(client.room);
    return;
  }
  if(message.type==='npc-hit'&&client.room){
    const room=rooms.get(client.room),hit=validNpcHit(message.hit);
    if(!room||room.owner===client.id||!hit)return;
    const host=clients.get(room.owner);
    if(host)send(host,{type:'npc-hit',from:client.id,hit});
    return;
  }
  if (message.type === 'save' && client.room) {
    const room = rooms.get(client.room), save = validSave(message.save);
    if (!room || room.owner !== client.id || !save) return;
    room.save = save;
    broadcastSave(client.room, client.id);
    return;
  }
  if (message.type === 'leave') leave(client);
}

function join(client, code, requestedName) {
  leave(client, false);
  const room = rooms.get(code);
  if (!room || room.members.size >= ROOM_CAPACITY) return send(client, { type: 'error', message: 'This room is unavailable.' });
  if (!room.owner) room.owner = client.id;
  const name = String(requestedName || 'Player').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 18) || 'Player';
  const state = { x: 0, y: 0, z: 0, heading: 0 };
  room.members.set(client.id, { id: client.id, name, color: colors[room.members.size % colors.length], state });
  client.room = code;
  send(client, { type: 'joined', room: code, playerId: client.id, hostId: room.owner, save: room.save });
  broadcast(code);
}

function validState(value) {
  if (!value || !['x', 'y', 'z', 'heading'].every(key => Number.isFinite(value[key]))) return undefined;
  const { x, y, z, heading } = value;
  if (Math.abs(x) > 20000 || Math.abs(y) > 20000 || Math.abs(z) > 20000 || Math.abs(heading) > 100) return undefined;
  const speed=Number.isFinite(value.speed)?Math.max(0,Math.min(30,value.speed)):0;
  return { x, y, z, heading, speed, sprinting:value.sprinting===true, walking:value.walking===true, grounded:value.grounded!==false, crouched:value.crouched===true };
}

function validNpcHit(value){
  if(!value||!Number.isSafeInteger(value.id)||value.id<0||!Number.isFinite(value.damage)||value.damage<=0||value.damage>1000||!Number.isSafeInteger(value.weapon)||!value.direction||!Number.isFinite(value.direction.x)||!Number.isFinite(value.direction.z))return undefined;
  return {id:value.id,damage:value.damage,weapon:value.weapon,direction:{x:Math.max(-1,Math.min(1,value.direction.x)),z:Math.max(-1,Math.min(1,value.direction.z))},...(Number.isSafeInteger(value.piece)?{piece:value.piece}:{})};
}

function validWorld(value){
  return value.slice(0,MAX_WORLD_PEDS).filter(p=>p&&Number.isSafeInteger(p.id)&&p.id>=0&&
    ((Number.isSafeInteger(p.model)&&p.model>=0)||(typeof p.model==='string'&&p.model.length<=48))&&
    [p.x,p.y,p.z,p.heading,p.speed,p.health,p.armour].every(Number.isFinite)&&Math.abs(p.x)<=20000&&Math.abs(p.y)<=20000&&Math.abs(p.z)<=20000)
    .map(p=>({id:p.id,model:p.model,x:p.x,y:p.y,z:p.z,heading:p.heading,speed:Math.max(-30,Math.min(30,p.speed)),health:Math.max(0,Math.min(1000,p.health)),armour:Math.max(0,Math.min(1000,p.armour)),down:p.down===true,reaction:typeof p.reaction==='string'?p.reaction.slice(0,48):undefined,officer:p.officer===true,...(Number.isSafeInteger(p.gang)&&p.gang>=0&&p.gang<10?{gang:p.gang}:{})}));
}

function broadcast(code) {
  const room = rooms.get(code);
  if (!room) return;
  const members = [...room.members.values()];
  const packet = { type: 'room', members, hostId: room.owner, world:room.world??[] };
  for (const member of members) {
    const client = clients.get(member.id);
    if (client) send(client, packet);
  }
}

function broadcastSave(code, from) {
  const room = rooms.get(code);
  if (!room?.save) return;
  const packet = { type: 'shared-save', save: room.save, from };
  for (const member of room.members.values()) {
    const client = clients.get(member.id);
    if (client) send(client, packet);
  }
}

const clients = new Map();

function newRoomCode() {
  let code;
  do {
    code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function leave(client, announce = true) {
  if (!client.room) return;
  const code = client.room;
  client.room = undefined;
  const room = rooms.get(code);
  room?.members.delete(client.id);
  if (room?.owner === client.id) room.owner = room.members.keys().next().value ?? '';
  if (room?.members.size && announce) broadcast(code);
}

function send(client, value) {
  if (!client.closed && !client.socket.destroyed) sendFrame(client.socket, 1, Buffer.from(JSON.stringify(value)));
}

function sendFrame(socket, opcode, payload) {
  const length = payload.length;
  let header;
  if (length < 126) { header = Buffer.from([0x80 | opcode, length]); }
  else if (length < 65536) { header = Buffer.alloc(4); header[0] = 0x80 | opcode; header[1] = 126; header.writeUInt16BE(length, 2); }
  else { header = Buffer.alloc(10); header[0] = 0x80 | opcode; header[1] = 127; header.writeBigUInt64BE(BigInt(length), 2); }
  socket.write(Buffer.concat([header, payload]));
}

function close(client, status, reason) {
  if (client.closed) return;
  client.closed = true;
  leave(client);
  clients.delete(client.id);
  const text = Buffer.from(reason || '');
  const payload = Buffer.alloc(2 + text.length);
  payload.writeUInt16BE(status, 0); text.copy(payload, 2);
  if (!client.socket.destroyed) sendFrame(client.socket, 8, payload);
  client.socket.end();
}

server.listen(PORT, HOST, () => console.log(`Party rooms listening on ws://${HOST}:${PORT}/party`));
