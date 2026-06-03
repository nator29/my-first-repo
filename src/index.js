import { generateContent, generateBatch } from "./generator.js";
import { persona } from "./persona.js";

const PLATFORMS = Object.keys(persona.platforms);

function formatCacheStatus(usage) {
  if (usage.cacheRead > 0) return `CACHE HIT  (saved ${usage.cacheRead} tokens)`;
  if (usage.cacheCreated > 0) return `CACHE MISS (wrote ${usage.cacheCreated} tokens to cache)`;
  return "no cache info";
}

function printResult(result) {
  const divider = "─".repeat(60);
  console.log(`\n${divider}`);
  console.log(`Platform : ${result.platform.toUpperCase()}`);
  console.log(`Topic    : ${result.topic}`);
  console.log(`Cache    : ${formatCacheStatus(result.usage)}`);
  console.log(`Tokens   : ${result.usage.inputTokens} in / ${result.usage.outputTokens} out`);
  console.log(divider);
  console.log(result.content);
}

function printUsage() {
  console.log(`
Usage:
  node src/index.js <topic> [platform]

Arguments:
  topic     The topic or idea for the post (use quotes for multi-word topics)
  platform  One of: ${PLATFORMS.join(", ")}, or "all" (default: all)

Examples:
  node src/index.js "morning routines" instagram
  node src/index.js "AI tools changing how we work" twitter
  node src/index.js "digital minimalism" linkedin
  node src/index.js "productivity hacks" all
`);
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Error: ANTHROPIC_API_KEY environment variable is not set.");
    console.error("Copy .env.example to .env and add your API key.");
    process.exit(1);
  }

  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    printUsage();
    process.exit(0);
  }

  const topic = args[0];
  const platformArg = (args[1] || "all").toLowerCase();

  if (platformArg !== "all" && !PLATFORMS.includes(platformArg)) {
    console.error(`Error: Unknown platform "${platformArg}". Valid options: ${PLATFORMS.join(", ")}, all`);
    process.exit(1);
  }

  console.log(`\nGenerating content for: "${topic}"`);
  console.log(`Persona: ${persona.name} — ${persona.tagline}`);

  try {
    if (platformArg === "all") {
      console.log(`Platforms: all (${PLATFORMS.join(", ")})\n`);
      console.log("Note: First request writes the persona to cache; subsequent requests read from cache.\n");
      const results = await generateBatch({ topic });
      for (const result of results) {
        printResult(result);
      }

      const totalIn = results.reduce((sum, r) => sum + r.usage.inputTokens, 0);
      const totalOut = results.reduce((sum, r) => sum + r.usage.outputTokens, 0);
      const totalCacheRead = results.reduce((sum, r) => sum + r.usage.cacheRead, 0);
      const totalCacheCreated = results.reduce((sum, r) => sum + r.usage.cacheCreated, 0);

      console.log(`\n${"─".repeat(60)}`);
      console.log("TOTAL USAGE");
      console.log(`  Input tokens    : ${totalIn}`);
      console.log(`  Output tokens   : ${totalOut}`);
      console.log(`  Cache written   : ${totalCacheCreated}`);
      console.log(`  Cache read hits : ${totalCacheRead}`);
    } else {
      const result = await generateContent({ topic, platform: platformArg });
      printResult(result);
    }
  } catch (err) {
    console.error(`\nError: ${err.message}`);
    process.exit(1);
  }
}

main();
