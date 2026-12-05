import { sendDigests } from "../services/mailer/mailer.service.js";
import { runCli } from "./cli.js";

await runCli(() => sendDigests());
