"""Conversation evaluation example using SDialog LLMJudgeYesNo and ToolSequenceValidator."""
from __future__ import annotations

from sdialog import Dialog
from sdialog.evaluation import LLMJudgeYesNo, ToolSequenceValidator


def main() -> None:
    dialog = Dialog.from_file("examples/sample_data/sample_conversations.json")
    seq_validator = ToolSequenceValidator(["verify_account", "refund"])
    judge = LLMJudgeYesNo(
        "Did the support agent verify the customer's account before processing a refund?",
        reason=True,
    )
    print("Tool sequence valid:", seq_validator(dialog))
    verdict = judge.judge(dialog)
    print("LLM judge passed:", verdict.positive, "-", verdict.reason)


if __name__ == "__main__":
    main()
