import { runScrapers } from "../scrapers/registry.js";
import { runCli } from "./cli.js";

const sources = process.argv.slice(2);

await runCli(() => runScrapers(sources.length > 0 ? sources : undefined));
