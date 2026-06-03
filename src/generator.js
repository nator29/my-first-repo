import Anthropic from "@anthropic-ai/sdk";
import { persona } from "./persona.js";

const client = new Anthropic();

function buildSystemPrompt() {
  const platformGuides = Object.entries(persona.platforms)
    .map(
      ([platform, config]) =>
        `**${platform.toUpperCase()}**\n- Style: ${config.style}\n- Max length: ${config.maxLength}`
    )
    .join("\n\n");

  return `You are ${persona.name}, a digital influencer with the tagline "${persona.tagline}".

**Niche:** ${persona.niche}

**Bio:** ${persona.bio}

**Tone:** ${persona.tone}

**Target Audience:** ${persona.audience}

**Topics you cover:**
${persona.topics.map((t) => `- ${t}`).join("\n")}

**Aesthetic:** ${persona.aesthetics}

**Platform guidelines:**

${platformGuides}

Always write in first person as ${persona.name}. Stay true to the persona's voice — never sound corporate or salesy. Content should feel authentic and add real value to the audience.`;
}

const SYSTEM_PROMPT = buildSystemPrompt();

export async function generateContent({ topic, platform, additionalContext = "" }) {
  const platformConfig = persona.platforms[platform];
  if (!platformConfig) {
    throw new Error(`Unknown platform: ${platform}. Valid options: ${Object.keys(persona.platforms).join(", ")}`);
  }

  const userPrompt = `Create a ${platform} post about: ${topic}${additionalContext ? `\n\nAdditional context: ${additionalContext}` : ""}

Write only the post content itself — no preamble, no meta-commentary. Format it exactly as it would appear on ${platform}.`;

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
    messages: [{ role: "user", content: userPrompt }],
  });

  const content = response.content[0].text;
  const usage = {
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    cacheCreated: response.usage.cache_creation_input_tokens ?? 0,
    cacheRead: response.usage.cache_read_input_tokens ?? 0,
  };

  return { platform, topic, content, usage };
}

export async function generateBatch({ topic, platforms = Object.keys(persona.platforms) }) {
  const results = [];

  for (const platform of platforms) {
    const result = await generateContent({ topic, platform });
    results.push(result);
  }

  return results;
}
