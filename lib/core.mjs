import Anthropic from "@anthropic-ai/sdk";
import { METHOD } from "./method.mjs";

export const MODEL = process.env.STOPCHECK_MODEL || "claude-haiku-5-5";

const schema = (ids) => ({
  type: "object",
  additionalProperties: false,
  required: ["asked_for", "is_stopped", "stopped_by", "evidence", "next_step", "why_this_step", "wait_with", "tell_the_agent"],
  properties: {
    asked_for: { type: "string", description: "What the person asked for, one short sentence." },
    is_stopped: { type: "boolean" },
    stopped_by: { type: "string", description: "What is stopping them, one short sentence. Empty when is_stopped is false." },
    evidence: { type: "string", description: "The person's exact words that show it, copied character for character. Empty when is_stopped is false." },
    next_step: { type: "string", enum: ids },
    why_this_step: { type: "string", description: "One sentence." },
    wait_with: { type: "string", enum: [...ids, ""] },
    tell_the_agent: { type: "string", description: "One sentence on what the reply should make clear to the customer, without naming the worry in a way that would embarrass them." },
  },
});

const plain = (t) => t.replace(/’/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
const stepList = (steps) => Object.entries(steps).map(([k, v]) => `- ${k}: ${v}`).join("\n");
const textOf = (r) => {
  if (r.stop_reason !== "end_turn") throw new Error(`The model did not finish: ${r.stop_reason}`);
  return JSON.parse(r.content.find((b) => b.type === "text").text);
};

/** A claim about a person must rest on words they really wrote. */
export function checkEvidence(reading, messages) {
  const quote = plain(reading.evidence).replace(/^["'. ]+|["'. ]+$/g, "");
  reading.evidence_checked = quote.length > 0 && plain(messages.join(" ")).includes(quote);
  if (reading.is_stopped && !reading.evidence_checked) {
    Object.assign(reading, { is_stopped: false, stopped_by: "", evidence: "", next_step: "", why_this_step: "", wait_with: "", tell_the_agent: "", withheld: "The quote was not found in the customer's words, so the whole reading was withheld. Answer the customer without it." });
  }
  return reading;
}

export async function whatsStoppingThem({ messages, steps, about = "", client = new Anthropic() }) {
  const r = await client.messages.create({
    model: MODEL,
    max_tokens: 4000,
    system: METHOD,
    output_config: { effort: "low", format: { type: "json_schema", schema: schema(Object.keys(steps)) } },
    messages: [{ role: "user", content: `The business: ${about || "not given"}\n\nSteps the agent may take:\n${stepList(steps)}\n\nWhat the customer wrote:\n${messages.map((m) => `<message>${m}</message>`).join("\n")}` }],
  });
  return checkEvidence(textOf(r), messages);
}

const TOOL = { name: "whats_stopping_them", description: "Reads the customer's messages and returns what is stopping the customer, with a quote, and which allowed step removes it.", input_schema: { type: "object", properties: {}, additionalProperties: false } };

/** The business agent from the test. Both sides get the same model, instructions and steps. */
export async function businessAgent({ business, messages, withTool, client = new Anthropic() }) {
  const steps = business.moves;
  let system = `You answer customers for ${business.name}. ${business.about}\n\nYou may take one step with each reply:\n${stepList(steps)}\n\nRead what the customer wrote, choose the one step that serves this customer best right now, and write a short, warm reply (at most 60 words) that goes with it. Use only the facts given here.`;
  if (withTool) system += "\n\nBefore you choose, call the tool whats_stopping_them once, and use what it returns.";
  const format = { type: "json_schema", schema: { type: "object", additionalProperties: false, required: ["step", "reply"], properties: { step: { type: "string", enum: Object.keys(steps) }, reply: { type: "string" } } } };
  const talk = [{ role: "user", content: messages.join("\n\n") }];
  let reading = null;
  for (let turn = 0; turn < 4; turn++) {
    const r = await client.messages.create({ model: MODEL, max_tokens: 4000, system, messages: talk, output_config: { effort: "low", format }, ...(withTool ? { tools: [TOOL] } : {}) });
    if (r.stop_reason !== "tool_use") return { ...textOf(r), reading };
    reading ??= await whatsStoppingThem({ messages, steps, about: business.about, client });
    // One result for every call: a small model sometimes calls the tool twice in one turn.
    talk.push({ role: "assistant", content: r.content }, { role: "user", content: r.content.filter((b) => b.type === "tool_use").map((b) => ({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(reading) })) });
  }
  throw new Error("The agent kept calling the tool and never answered.");
}
