// ====================================================
// CUBERUN Multiplayer Server
// ====================================================
// Запуск: node server.js
// Порт: 9090 (или переменная окружения PORT)
// ====================================================

const http = require('http');

let WebSocket;
try {
  WebSocket = require('ws');
} catch(e) {
  console.log('Модуль ws не найден. Установи: npm install ws');
  console.log('Затем запусти: node server.js');
  process.exit(1);
}

const PORT = process.env.PORT || 9090;
const server = http.createServer();
const wss = new WebSocket.Server({ server });

const players = {};
let nextId = 1;

wss.on('connection', (ws) => {
  const id = 'p' + nextId++;
  players[id] = { name: 'Player', x: 0, y: 6, z: 0 };
  console.log(`[+] ${id} connected (total: ${Object.keys(players).length})`);

  ws.playerId = id;

  // Send current seed
  ws.send(JSON.stringify({ type: 'seed', seed: 1 }));

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'join') {
        players[id].name = msg.name || 'Player';
        console.log(`[*] ${id} = "${players[id].name}"`);
      } else if (msg.type === 'pos') {
        players[id].x = msg.x;
        players[id].y = msg.y;
        players[id].z = msg.z;
        if (msg.name) players[id].name = msg.name;
      }
    } catch(e) {}
  });

  ws.on('close', () => {
    delete players[id];
    console.log(`[-] ${id} disconnected (total: ${Object.keys(players).length})`);
  });
});

// Broadcast player positions 10 times/sec
setInterval(() => {
  const data = JSON.stringify({ type: 'players', data: players });
  wss.clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      // Send all players except self
      const filtered = {};
      for (const pid in players) {
        if (pid !== ws.playerId) filtered[pid] = players[pid];
      }
      ws.send(JSON.stringify({ type: 'players', data: filtered }));
    }
  });
}, 100);

server.listen(PORT, () => {
  console.log(`CubeRun MP Server on ws://localhost:${PORT}`);
  console.log('Ctrl+C to stop');
});
