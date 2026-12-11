import test from "node:test";
import assert from "node:assert/strict";
import { checkEvidence } from "../lib/core.mjs";
const reading = (evidence) => ({ is_stopped: true, stopped_by: "x", evidence, next_step: "a", tell_the_agent: "y" });
test("keeps a reading whose quote the customer wrote", () => assert.equal(checkEvidence(reading("we’re only  45"), ["Hi, we're only 45 people"]).is_stopped, true));
test("withholds a reading whose quote was invented", () => { const r = checkEvidence(reading("I am afraid"), ["Hi, we're only 45 people"]); assert.equal(r.is_stopped, false); assert.equal(r.next_step, ""); assert.equal(r.tell_the_agent, ""); assert.ok(r.withheld); });
test("withholds a reading with no quote", () => assert.equal(checkEvidence(reading(""), ["Hi"]).is_stopped, false));
