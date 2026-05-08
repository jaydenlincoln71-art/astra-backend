const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());

let recentFindings = [];

// Scanner sends data here
app.post('/report', (req, res) => {
    const data = req.body;
    const finding = {
        id: Date.now().toString(),
        jobId: data.jobId,
        placeId: data.placeId,
        animals: data.animals || [],
        players: data.players || "0/8",
        timestamp: Date.now(),
        source: data.source || "Astra"
    };

    recentFindings.unshift(finding);
    if (recentFindings.length > 30) recentFindings.pop();

    console.log(`New finding! ${finding.animals.length} animals`);

    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: "newFinding", finding: finding }));
        }
    });

    res.json({ success: true });
});

app.get('/latest', (req, res) => {
    res.json({ findings: recentFindings });
});

wss.on('connection', (ws) => {
    console.log('GUI Connected');
    ws.send(JSON.stringify({ type: "init", findings: recentFindings }));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
