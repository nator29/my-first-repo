import "dotenv/config";
import express from "express";
import { reply } from "./agent.js";
import { sendMessage, parseIncoming } from "./whatsapp.js";
import { clearHistory } from "./conversation.js";

const app = express();
app.use(express.json());

// Meta webhook verification
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === process.env.VERIFY_TOKEN) {
    console.log("Webhook verified");
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// Incoming WhatsApp messages
app.post("/webhook", (req, res) => {
  res.sendStatus(200); // Acknowledge immediately so Meta doesn't retry

  const incoming = parseIncoming(req.body);
  if (!incoming) return;

  const { from, text } = incoming;
  console.log(`[${from}] ${text}`);

  // "reset" clears conversation memory
  if (text.trim().toLowerCase() === "reset") {
    clearHistory(from);
    sendMessage(from, "Memory cleared. Fresh start!").catch(console.error);
    return;
  }

  reply(from, text)
    .then((response) => sendMessage(from, response))
    .catch((err) => {
      console.error("Error handling message:", err);
      sendMessage(from, "Sorry, something went wrong. Try again in a moment.").catch(console.error);
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`WhatsApp AI agent running on port ${PORT}`);
  console.log(`Webhook URL: http://your-domain.com/webhook`);
});
