import { runPipeline } from "../services/pipeline/run.js";
import { runCli } from "./cli.js";

await runCli(() => runPipeline());
