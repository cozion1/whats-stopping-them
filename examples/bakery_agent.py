"""A separate agent, for a business the tool has never seen, uses the live MCP server.

Run: python examples/bakery_agent.py           with the tool
     python examples/bakery_agent.py alone     the same agent without the tool
Needs ANTHROPIC_API_KEY.
"""
import sys

import anthropic

SERVER = "https://whats-stopping-them.netlify.app/mcp"
SYSTEM = """You answer customers for Corner Crumb, a small bakery that makes cakes to order.
You may take one step with each reply:
- send_price_list: Send the price list.
- offer_tasting: Offer a free tasting of three small slices before ordering.
- show_allergy_page: Show exactly how the kitchen keeps nuts away from nut-free cakes.
- take_order: Take the order.
Before you answer, call whats_stopping_them with the customer's message and these four steps.
Then reply to the customer in at most 60 words. On the last line write STEP: and the step you took."""
ALONE = "alone" in sys.argv
if ALONE:
    SYSTEM = SYSTEM.replace("Before you answer, call whats_stopping_them with the customer's message and these four steps.\nThen reply", "Reply")
CUSTOMER = "Hi, how much is a chocolate cake for 12? It's for my son's class. Last year a bakery told me 'it should be fine' about the nuts and I ended up baking until 2am."

response = anthropic.Anthropic().beta.messages.create(
    model="claude-haiku-5-5",
    max_tokens=4000,
    betas=["mcp-client-2025-11-20"],
    system=SYSTEM,
    **({} if ALONE else {
        "mcp_servers": [{"type": "url", "url": SERVER, "name": "stopping"}],
        "tools": [{"type": "mcp_toolset", "mcp_server_name": "stopping"}],
    }),
    messages=[{"role": "user", "content": CUSTOMER}],
)
print("CUSTOMER:", CUSTOMER)
for block in response.content:
    if block.type == "mcp_tool_use":
        print("\nTHE AGENT CALLS:", block.name, block.input)
    elif block.type == "mcp_tool_result":
        print("\nTHE TOOL RETURNS:", block.content[0].text)
    elif block.type == "text" and block.text.strip():
        print("\nTHE AGENT:", block.text)
