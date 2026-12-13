const path = require("path");
const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const jogadores = new Map();

app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({ online: true });
});

function enviarEstado() {
  const mensagem = JSON.stringify({
    tipo: "estado",
    jogadores: [...jogadores.values()]
  });

  for (const cliente of wss.clients) {
    if (cliente.readyState === WebSocket.OPEN) {
      cliente.send(mensagem);
    }
  }
}

wss.on("connection", (socket) => {
  const id = Math.random().toString(36).slice(2);

  jogadores.set(id, {
    id,
    nome: "Jogador",
    x: 0,
    y: 0,
    z: 20,
    rotacao: 0,
    vida: 100
  });

  socket.send(JSON.stringify({
    tipo: "conectado",
    id
  }));

  socket.on("message", (dados) => {
    try {
      const mensagem = JSON.parse(dados.toString());
      const jogador = jogadores.get(id);

      if (!jogador) return;

      if (mensagem.tipo === "entrar") {
        jogador.nome = String(mensagem.nome || "Jogador").slice(0, 16);
      }

      if (mensagem.tipo === "movimento") {
        jogador.x = Number(mensagem.x) || 0;
        jogador.y = Number(mensagem.y) || 0;
        jogador.z = Number(mensagem.z) || 0;
        jogador.rotacao = Number(mensagem.rotacao) || 0;
      }

      enviarEstado();
    } catch (erro) {
      console.log("Mensagem inválida:", erro.message);
    }
  });

  socket.on("close", () => {
    jogadores.delete(id);
    enviarEstado();
  });
});

setInterval(enviarEstado, 50);

const porta = process.env.PORT || 8080;

server.listen(porta, "0.0.0.0", () => {
  console.log(`Strike Zone online na porta ${porta}`);
});
