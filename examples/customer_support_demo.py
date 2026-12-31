"""Customer support agent example with Python tool functions."""
from __future__ import annotations

import sdialog
from sdialog.agents import Agent
from sdialog.personas import SupportAgent


def verify_account(user_id: str) -> dict:
    """Verify user account by user id."""
    return {"user_id": user_id, "verified": True}


def refund(amount: float) -> dict:
    """Process a refund for the given amount."""
    return {"status": "refunded", "amount": amount}


def main() -> None:
    sdialog.config.llm("openai:gpt-4.1", temperature=0.4)
    support_agent = Agent(
        persona=SupportAgent(name="Ava", politeness="high", communication_style="friendly"),
        tools=[verify_account, refund],
        name="Support",
    )
    print(support_agent("Hi, I was charged twice for $29.99."))


if __name__ == "__main__":
    main()
