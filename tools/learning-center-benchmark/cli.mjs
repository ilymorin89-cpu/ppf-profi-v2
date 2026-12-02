#!/usr/bin/env node
import { runCli } from "./engine.mjs";
try { await runCli(process.argv.slice(2)); }
catch (error) { process.stderr.write(String(error?.message||error)+"\\n"); process.exitCode=2; }
