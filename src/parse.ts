import type { Message, Participant, Thread } from "./models.ts";

export function parseParticipant(value: string): Participant {
  const trimmed = value.trim();
  const match = trimmed.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) return { name: match[1].trim(), email: match[2].trim().toLowerCase() };
  if (trimmed.includes("@")) return { name: trimmed.split("@")[0], email: trimmed.toLowerCase() };
  return { name: trimmed, email: "" };
}

function parseParticipants(value: string): Participant[] {
  return value.split(",").map((part) => parseParticipant(part)).filter((part) => part.name.length > 0);
}

export function parseThread(text: string): Thread {
  const rawLines = text.replace(/\r\n/g, "\n").split("\n");
  let id = "thread";
  let subject = "";
  let owner: Participant = { name: "Owner", email: "" };
  let participants: Participant[] = [];
  const messages: Message[] = [];
  let current: { from: Participant; date: string; lines: string[]; lineNumbers: number[]; startLine: number } | null = null;

  const flush = () => {
    if (!current) return;
    const pairs = current.lines.map((line, index) => ({ line: line.trim(), number: current?.lineNumbers[index] ?? current?.startLine ?? 1 })).filter((pair) => pair.line.length > 0);
    const lines = pairs.map((pair) => pair.line);
    messages.push({
      index: messages.length,
      from: current.from,
      date: current.date,
      body: lines.join("\n"),
      lines,
      lineNumbers: pairs.map((pair) => pair.number),
      startLine: current.startLine,
    });
    current = null;
  };

  rawLines.forEach((raw, offset) => {
    const line = raw.trim();
    const lineNumber = offset + 1;
    if (!current && line.toLowerCase().startsWith("thread:")) id = line.slice(7).trim() || id;
    else if (!current && line.toLowerCase().startsWith("subject:")) subject = line.slice(8).trim();
    else if (!current && line.toLowerCase().startsWith("owner:")) owner = parseParticipant(line.slice(6));
    else if (!current && line.toLowerCase().startsWith("participants:")) participants = parseParticipants(line.slice(13));
    else if (line.toLowerCase().startsWith("from:")) {
      flush();
      current = { from: parseParticipant(line.slice(5)), date: "", lines: [], lineNumbers: [], startLine: lineNumber };
    } else if (current && line.toLowerCase().startsWith("date:")) {
      current.date = line.slice(5).trim();
    } else if (line === "---") {
      flush();
    } else if (current && line.length > 0) {
      current.lines.push(line);
      current.lineNumbers.push(lineNumber);
    }
  });
  flush();
  if (messages.length === 0) throw new Error("Thread has no messages");
  if (participants.length === 0) {
    const seen = new Map<string, Participant>();
    for (const message of messages) seen.set(message.from.email || message.from.name, message.from);
    participants = [...seen.values()];
  }
  if (!subject) subject = "No subject";
  return { id, subject, owner, participants, messages, rawLines };
}

export function latestInbound(thread: Thread): Message {
  const inbound = [...thread.messages].reverse().find((message) => {
    if (thread.owner.email) return message.from.email !== thread.owner.email;
    return message.from.name !== thread.owner.name;
  });
  return inbound ?? thread.messages[thread.messages.length - 1];
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}
