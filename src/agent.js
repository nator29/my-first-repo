import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./persona.js";
import { getHistory, addMessage } from "./conversation.js";

const client = new Anthropic();

export async function reply(userId, userMessage) {
  addMessage(userId, "user", userMessage);

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: getHistory(userId),
  });

  const text = response.content[0].text;
  addMessage(userId, "assistant", text);
  return text;
}
