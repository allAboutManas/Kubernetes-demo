const express = require("express");
const app = express();
const PORT = 3000;

let visits = 0;

app.get("/", (req, res) => {
  visits++;
  res.send(`
    <html>
      <body style="font-family:system-ui;text-align:center;margin-top:100px">
        <h1>Hello from Kubernetes!</h1>
        <p>This page has been visited <strong>${visits}</strong> times.</p>
        <p style="color:gray">Pod: ${process.env.HOSTNAME || "unknown"}</p>
      </body>
    </html>
  `);
});

app.listen(PORT, () => console.log(`App running on port ${PORT}`));
