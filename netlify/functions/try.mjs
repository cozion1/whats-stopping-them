import { businessAgent } from "../../lib/core.mjs";
import { underDailyLimit } from "../../lib/limit.mjs";
import businesses from "../../eval/confirm_businesses.json" with { type: "json" };

const say = (status, body) => Response.json(body, { status });

export default async (req) => {
  if (req.method !== "POST") return say(405, { error: "Send a POST request." });
  let body;
  try { body = await req.json(); } catch { return say(400, { error: "The request is not valid JSON." }); }
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const business = Object.hasOwn(businesses, body?.business) ? businesses[body.business] : null;
  if (!business || message.length < 5 || message.length > 600) return say(400, { error: "Choose a business and write between 5 and 600 characters." });
  try {
    if (!(await underDailyLimit("try", 800))) return say(429, { error: "The live demo reached its limit for today. The 48 recorded customers above still work." });
    return say(200, await businessAgent({ business, messages: [message], withTool: body.withTool === true }));
  } catch (e) {
    console.error(e?.name, e?.message);
    return say(502, { error: "The agent did not answer this time. Please try again." });
  }
};
export const config = { path: "/api/try" };
