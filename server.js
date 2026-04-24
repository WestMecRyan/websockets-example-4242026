const http = require("http");
const WebSocket = require("ws");
const server = http.createServer();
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
