import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { z } from "zod";
import type { Decision, FinalMinutes, PointMinutes, Room, Seat } from "./types";
import { AGREEMENT_MARK } from "./types";
import {
  claudeSystemPrompt,
  contextAck,
  contextIntro,
  finalSecretaryPrompt,
  finalSecretarySystem,
  participant,
  secretaryPrompt,
  secretarySystem,
  turnPrompt,
} from "./prompts";
import { readUpload } from "./store";
import { demoFinalMinutes, demoMinutes, demoTurn } from "./demo";

const MODEL = "claude-sonnet-5-5";
// Server-side refusal fallback: if the model declines a turn, the API
// continues it on a fallback model inside the same call.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** Demo mode = simulated Claudes, zero cost. On when there is no key or DEMO_MODE=1. */
export function isDemo(): boolean {
  return process.env.DEMO_MODE === "1" || !process.env.ANTHROPIC_API_KEY;
}

let client: Anthropic | null = null;
function getClient() {
  // Reads ANTHROPIC_API_KEY from the environment (.env.local in dev).
  return (client ??= new Anthropic());
}

export interface TurnResult {
  text: string;
  refused: boolean;
}

/** One Claude speaks. Streams text through onDelta; throws on abort. */
export async function streamTurn(
  room: Room,
  seat: Seat,
  onDelta: (text: string) => void,
  signal: AbortSignal,
): Promise<TurnResult> {
  if (isDemo()) return demoTurn(room, seat, onDelta, signal);

  const me = participant(room, seat);
  const contextBlocks: BetaContentBlockParam[] = me.files.map((f) => {
    const bytes = readUpload(room.id, f);
    return f.kind === "pdf"
      ? {
          type: "document",
          title: f.name,
          source: { type: "base64", media_type: "application/pdf", data: bytes.toString("base64") },
        }
      : {
          type: "document",
          title: f.name,
          source: { type: "text", media_type: "text/plain", data: bytes.toString("utf8") },
        };
  });
  // Cache breakpoint at the end of this Claude's context: system + context are
  // identical on every turn, so after the first turn they are read from cache.
  contextBlocks.push({ type: "text", text: contextIntro(room.lang, me), cache_control: { type: "ephemeral" } });

  const stream = getClient().beta.messages.stream(
    {
      model: MODEL,
      max_tokens: 16000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      // Conversational turns: low effort keeps them quick and cheap.
      output_config: { effort: "low" },
      system: [{ type: "text", text: claudeSystemPrompt(room, seat) }],
      messages: [
        { role: "user", content: contextBlocks },
        { role: "assistant", content: contextAck(room.lang) },
        { role: "user", content: turnPrompt(room, seat) },
      ],
    },
    { signal },
  );

  let text = "";
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      text += event.delta.text;
      onDelta(event.delta.text);
    }
  }
  const final = await stream.finalMessage();
  return { text, refused: final.stop_reason === "refusal" };
}

const MinutesSchema = z.object({
  summary: z.string(),
  decisions: z.array(z.object({ text: z.string(), owner: z.string() })),
  open_questions: z.array(z.string()),
});

export interface MinutesResult {
  summary: string;
  decisions: Decision[];
  openQuestions: string[];
}

/** The secretary: structured minutes for the current point. */
export async function writeMinutes(room: Room, closedBy: PointMinutes["closedBy"]): Promise<MinutesResult> {
  if (isDemo()) return demoMinutes(room, closedBy);

  const res = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(MinutesSchema) },
    system: secretarySystem(room.lang),
    messages: [{ role: "user", content: secretaryPrompt(room, closedBy) }],
  });
  const out = res.parsed_output;
  if (res.stop_reason === "refusal" || !out) {
    return {
      summary: room.lang === "en" ? "The secretary could not write the minutes for this point." : "El secretario no pudo redactar el acta de este punto.",
      decisions: [],
      openQuestions: [],
    };
  }
  return { summary: out.summary, decisions: out.decisions, openQuestions: out.open_questions };
}

const FinalMinutesSchema = z.object({
  executive_summary: z.string(),
  next_steps: z.array(z.object({ action: z.string(), owner: z.string(), due: z.string() })),
  open_issues: z.array(z.string()),
});

export type FinalMinutesResult = Pick<FinalMinutes, "executiveSummary" | "nextSteps" | "openIssues">;

/** The final secretary: executive summary, next steps and open issues for the whole meeting. */
export async function writeFinalMinutes(room: Room): Promise<FinalMinutesResult> {
  if (isDemo()) return demoFinalMinutes(room);

  const res = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(FinalMinutesSchema) },
    system: finalSecretarySystem(room.lang),
    messages: [{ role: "user", content: finalSecretaryPrompt(room) }],
  });
  const out = res.parsed_output;
  if (res.stop_reason === "refusal" || !out) {
    throw new Error(room.lang === "en" ? "the secretary could not write the final minutes" : "el secretario no pudo redactar el acta final");
  }
  return { executiveSummary: out.executive_summary, nextSteps: out.next_steps, openIssues: out.open_issues };
}

/** Strip a trailing agreement mark; report whether it was there. */
export function splitAgreement(text: string): { text: string; agreed: boolean } {
  const trimmed = text.trimEnd();
  const idx = trimmed.lastIndexOf(AGREEMENT_MARK);
  if (idx >= 0 && trimmed.slice(idx + AGREEMENT_MARK.length).trim() === "") {
    return { text: trimmed.slice(0, idx).trimEnd(), agreed: true };
  }
  return { text: trimmed, agreed: false };
}
