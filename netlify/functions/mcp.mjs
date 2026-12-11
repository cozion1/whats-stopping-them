import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { whatsStoppingThem } from "../../lib/core.mjs";
import { underDailyLimit } from "../../lib/limit.mjs";

function build() {
  const server = new McpServer({ name: "whats-stopping-them", version: "1.0.0" });
  server.registerTool("whats_stopping_them", {
    title: "What's stopping them?",
    description: "Call this before you answer a customer. Give it the customer's messages and the steps you are allowed to take. It returns what the customer asked for, what is holding them back (with an exact quote from their words, or nothing when nothing is), which of your steps to take first, and which step to wait with. It does not write the reply.",
    inputSchema: {
      customer_messages: z.array(z.string().min(1).max(2000)).min(1).max(10).describe("What the customer wrote, oldest first."),
      allowed_steps: z.array(z.object({ id: z.string().regex(/^[a-z0-9_]{1,60}$/), does: z.string().min(1).max(300) })).min(2).max(20).describe("The steps you may take. 'does' says in one sentence what the step gives the customer."),
      about_business: z.string().max(600).optional().describe("One or two sentences of facts about the business."),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ customer_messages, allowed_steps, about_business }) => {
    const fail = (text) => ({ isError: true, content: [{ type: "text", text }] });
    try {
      if (!(await underDailyLimit("mcp", 500))) return fail("This public server reached its limit for today. Run your own copy from the repository.");
      const reading = await whatsStoppingThem({ messages: customer_messages, steps: Object.fromEntries(allowed_steps.map((s) => [s.id, s.does])), about: about_business });
      return { content: [{ type: "text", text: JSON.stringify(reading, null, 1) }] };
    } catch (e) {
      console.error(e?.name, e?.message);
      return fail("The reading did not finish. Answer the customer without it.");
    }
  });
  return server;
}

export default async (req) => {
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await build().connect(transport);
  return transport.handleRequest(req);
};
export const config = { path: "/mcp" };
