import { runCapabilityBenchmarkCli } from "./engine.mjs";

try {
  await runCapabilityBenchmarkCli(process.argv.slice(2));
} catch (error) {
  console.error("Capability benchmark failed:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
