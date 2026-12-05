import { classifyNewOffers } from "../services/classifier/classifier.service.js";
import { runCli } from "./cli.js";

const limitArgument = process.argv[2];
const limit = limitArgument ? Number(limitArgument) : 50;

await runCli(async () => {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("limit must be an integer between 1 and 100");
  }
  return classifyNewOffers(limit);
});
