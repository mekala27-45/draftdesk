import { readFileSync } from "node:fs";
import { processThread, SAMPLE_OTHER_THREAD, SAMPLE_THREAD } from "./desk.ts";
import { runEvaluation } from "./evaluate.ts";
import { formatSummary } from "./summary.ts";
import type { Tone } from "./models.ts";

function printResult(text: string, tone: Tone = "friendly"): void {
  const result = processThread(text, { tone }, [SAMPLE_OTHER_THREAD]);
  console.log(formatSummary(result.summary));
  console.log("Intent: " + result.intent.intent + " confidence " + result.intent.confidence.toFixed(2));
  console.log("Draft subject: " + result.draft.subject);
  console.log(result.draft.body);
  console.log("Fact support: " + result.safety.factCheck.supportRate.toFixed(3));
  console.log("Leakage hits: " + result.safety.leakage.length);
  console.log("Queue status: pending approval");
}

function demo(): void {
  const result = processThread(SAMPLE_THREAD, { tone: "friendly" }, [SAMPLE_OTHER_THREAD]);
  console.log(formatSummary(result.summary));
  console.log("Intent: " + result.intent.intent);
  console.log("Draft:");
  console.log(result.draft.body);
  console.log("Fact support: " + result.safety.factCheck.supportRate.toFixed(3));
  console.log("Leakage hits: " + result.safety.leakage.length);
  try {
    result.queue.dispatch(result.draft.id);
    console.log("Approval gate: failed open");
  } catch {
    console.log("Approval gate: held before approval");
  }
  result.queue.approve(result.draft.id, "Ajay Mekala");
  const payload = result.queue.dispatch(result.draft.id);
  console.log("Approval gate: payload prepared after named approval for " + payload.approvedBy);
  console.log("Payload only. Nothing sent.");
}

function main(): void {
  const command = process.argv[2] ?? "demo";
  if (command === "demo") demo();
  else if (command === "eval") {
    const report = runEvaluation();
    console.log("Cases: " + report.cases);
    console.log("Intent accuracy: " + report.intentAccuracy.toFixed(3));
    console.log("Draft claim support: " + report.claimSupportRate.toFixed(3));
    console.log("Leakage hits: " + report.leakageHits);
    console.log("Approval gate rate: " + report.approvalGateRate.toFixed(3));
    console.log(report.passed ? "Evaluation gates passed" : "Evaluation gates failed");
    if (!report.passed) process.exitCode = 1;
  } else if (command === "analyze") {
    const path = process.argv[3];
    if (!path) throw new Error("Usage: node src/cli.ts analyze <thread-file> [tone]");
    printResult(readFileSync(path, "utf8"), (process.argv[4] as Tone | undefined) ?? "friendly");
  } else {
    throw new Error("Unknown command: " + command);
  }
}

main();
