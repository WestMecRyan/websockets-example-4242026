const http = require("http");
const fs = require('fs');
const WebSocket = require("ws");
const server = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/index.html") {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(fs.readFileSync("index.html"));
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});
const wss = new WebSocket.Server({ server });

wss.on("connection", (ws) => {
  console.log("Client connected");

  ws.on("message", (data) => {
    const msg = JSON.parse(data);
    console.log("Received:", msg);

    // echo it back for now
    ws.send(JSON.stringify({ type: "echo", payload: msg }));
  });

  ws.on("close", () => console.log("Client disconnected"));
});

server.listen(3000, () => console.log("Server running on port 3000"));
