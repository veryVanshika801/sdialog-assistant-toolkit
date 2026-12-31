"""Multi-agent simulation example with orchestration and export."""
from __future__ import annotations

import sdialog
from sdialog import Context
from sdialog.agents import Agent
from sdialog.orchestrators import SimpleReflexOrchestrator
from sdialog.personas import Customer, SupportAgent


def main() -> None:
    sdialog.config.llm("openai:gpt-4.1", temperature=0.6)
    support = Agent(persona=SupportAgent(name="Ava", politeness="high"), name="Support")
    customer = Agent(persona=Customer(name="Riley", issue="double charge", desired_outcome="refund"), name="Customer")
    rule = SimpleReflexOrchestrator(
        condition=lambda utt: "refund" in utt.lower(),
        instruction="Verify the customer account ID before issuing any refund.",
    )
    support = support | rule
    dialog = customer.dialog_with(
        support,
        context=Context(location="chat", environment="web", circumstances="billing"),
        max_turns=8,
    )
    dialog.print(all=True)


if __name__ == "__main__":
    main()
