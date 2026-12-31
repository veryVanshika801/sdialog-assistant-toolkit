"""Basic two-agent conversation example using the original SDialog toolkit."""
from __future__ import annotations

import sdialog
from sdialog import Context
from sdialog.agents import Agent
from sdialog.personas import Persona


def main() -> None:
    sdialog.config.llm("openai:gpt-4.1", temperature=0.7)
    alice = Agent(persona=Persona(name="Alice", role="Curious learner"), name="Alice")
    bob = Agent(persona=Persona(name="Bob", role="Patient tutor"), name="Bob")
    context = Context(location="Online chat", environment="Study session", circumstances="Intro to Python")
    dialog = alice.dialog_with(bob, context=context, max_turns=6)
    dialog.print()


if __name__ == "__main__":
    main()
