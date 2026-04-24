const http = require("http");
const fs = require("fs");
const WebSocket = require("ws");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(fs.readFileSync("./index.html"));
});

const wss = new WebSocket.Server({ server });

wss.on("connection", (ws) => {
  console.log("connection established");
  ws.on("close", () => console.log("client disconnected"));
});

server.listen(3000, () => console.log("listening on 3000"));
