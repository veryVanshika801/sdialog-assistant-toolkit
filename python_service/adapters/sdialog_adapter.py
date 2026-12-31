"""Real adapter connecting SDialog Studio to the original `sdialog` Python package.

This module MUST NOT return mock or fabricated results. If the original `sdialog`
package or required model backend credentials are unavailable, it raises a clear
SDialogUnavailableError so callers can report the error explicitly or opt into
the separately labelled `mock_adapter`.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

REPO_SRC = Path(__file__).resolve().parents[2] / "src"


class SDialogUnavailableError(RuntimeError):
    """Raised when the original `sdialog` package or model backend cannot run."""


def _ensure_repo_src_on_path() -> None:
    if REPO_SRC.exists() and str(REPO_SRC) not in sys.path:
        sys.path.insert(0, str(REPO_SRC))


def probe_sdialog() -> Dict[str, Any]:
    """Inspect whether the real `sdialog` package and LLM credentials are available."""
    _ensure_repo_src_on_path()
    info: Dict[str, Any] = {
        "package_available": False,
        "version": None,
        "error": None,
        "credentials_configured": {
            "openai": bool(os.getenv("OPENAI_API_KEY")),
            "anthropic": bool(os.getenv("ANTHROPIC_API_KEY")),
            "google": bool(os.getenv("GOOGLE_API_KEY")),
            "azure": bool(os.getenv("AZURE_OPENAI_API_KEY")),
            "aws": bool(os.getenv("AWS_ACCESS_KEY_ID") and os.getenv("AWS_SECRET_ACCESS_KEY")),
            "ollama": bool(os.getenv("OLLAMA_HOST")),
        },
    }
    try:
        import sdialog  # type: ignore

        info["package_available"] = True
        info["version"] = getattr(sdialog, "__version__", "unknown")
    except Exception as exc:
        info["error"] = f"{type(exc).__name__}: {exc}"
    return info


class SDialogAdapter:
    """Direct wrapper around the original `sdialog` library."""

    def __init__(self) -> None:
        self._status = probe_sdialog()

    @property
    def available(self) -> bool:
        return bool(self._status.get("package_available"))

    def status(self) -> Dict[str, Any]:
        return dict(self._status)

    def _require_sdialog(self):
        _ensure_repo_src_on_path()
        try:
            import sdialog  # type: ignore
            from sdialog import Context, Dialog  # type: ignore
            from sdialog.personas import Persona  # type: ignore
            from sdialog.agents import Agent  # type: ignore
            from sdialog.evaluation import LLMJudgeYesNo, ToolSequenceValidator  # type: ignore

            return {
                "sdialog": sdialog,
                "Context": Context,
                "Dialog": Dialog,
                "Persona": Persona,
                "Agent": Agent,
                "LLMJudgeYesNo": LLMJudgeYesNo,
                "ToolSequenceValidator": ToolSequenceValidator,
            }
        except Exception as exc:
            raise SDialogUnavailableError(
                f"Original sdialog package could not be imported: {type(exc).__name__}: {exc}. "
                "Install dependencies with `pip install -e .` from the repository root."
            ) from exc

    def _build_persona(self, lib: Dict[str, Any], persona_data: Optional[Dict[str, Any]]):
        Persona = lib["Persona"]
        if not persona_data:
            return None
        fields = {
            k: v
            for k, v in persona_data.items()
            if k in ("name", "age", "gender", "language", "role", "background", "personality", "circumstances", "rules")
            and v is not None
        }
        return Persona(**fields)

    def _build_agent(self, lib: Dict[str, Any], agent_data: Dict[str, Any], persona_data: Optional[Dict[str, Any]]):
        Agent = lib["Agent"]
        persona = self._build_persona(lib, persona_data)
        kwargs: Dict[str, Any] = {
            "name": agent_data["name"],
            "model": agent_data.get("model_name") or "openai:gpt-4.1",
        }
        if persona is not None:
            kwargs["persona"] = persona
        if agent_data.get("first_utterance"):
            kwargs["first_utterance"] = agent_data["first_utterance"]
        if agent_data.get("system_prompt"):
            kwargs["system_prompt"] = agent_data["system_prompt"]
        if agent_data.get("temperature") is not None:
            kwargs["temperature"] = agent_data["temperature"]
        if agent_data.get("max_tokens") is not None:
            kwargs["max_tokens"] = agent_data["max_tokens"]
        return Agent(**kwargs)

    def run_simulation(
        self,
        agent_a_data: Dict[str, Any],
        agent_b_data: Dict[str, Any],
        persona_a: Optional[Dict[str, Any]],
        persona_b: Optional[Dict[str, Any]],
        context_location: str,
        context_environment: str,
        context_circumstances: str,
        max_turns: int = 6,
        seed: Optional[int] = 13,
    ) -> Dict[str, Any]:
        """Run a real multi-agent dialog using `sdialog.agents.Agent.dialog_with`."""
        lib = self._require_sdialog()
        Context = lib["Context"]

        agent_a = self._build_agent(lib, agent_a_data, persona_a)
        agent_b = self._build_agent(lib, agent_b_data, persona_b)
        context = Context(
            location=context_location,
            environment=context_environment,
            circumstances=context_circumstances,
        )
        dialog = agent_a.dialog_with(
            agent_b,
            context=context,
            max_turns=max_turns,
            seed=seed,
        )
        payload = dialog.to_dict() if hasattr(dialog, "to_dict") else {}
        turns = [
            {"speaker": t.speaker, "text": t.text}
            for t in getattr(dialog, "turns", [])
        ]
        events = []
        for ev in getattr(dialog, "events", []) or []:
            events.append(
                {
                    "agent": getattr(ev, "agent", ""),
                    "action": getattr(ev, "action", ""),
                    "actionLabel": getattr(ev, "actionLabel", None),
                    "content": getattr(ev, "content", ""),
                    "timestamp": int(getattr(ev, "timestamp", 0) or 0),
                }
            )
        return {
            "mode": "sdialog",
            "turns": turns,
            "events": events,
            "personas": payload.get("personas", {}),
            "context": payload.get("context", {
                "location": context_location,
                "environment": context_environment,
                "circumstances": context_circumstances,
            }),
            "disclaimer": None,
        }

    def evaluate_conversation(
        self,
        conversation: Dict[str, Any],
        metrics: List[str],
        expected_tools: List[str],
        judge_question: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Evaluate a persisted conversation using real `sdialog.evaluation` evaluators."""
        lib = self._require_sdialog()
        Dialog = lib["Dialog"]
        ToolSequenceValidator = lib["ToolSequenceValidator"]
        LLMJudgeYesNo = lib["LLMJudgeYesNo"]

        dialog = Dialog.from_dict(
            {
                "turns": conversation.get("turns", []),
                "events": conversation.get("events", []),
                "personas": conversation.get("personas", {}),
                "context": conversation.get("context", {}),
            }
        )
        results: List[Dict[str, Any]] = []
        if "tool_sequence" in metrics:
            validator = ToolSequenceValidator(expected_tools)
            passed = bool(validator(dialog))
            results.append(
                {
                    "metric_name": "Tool Sequence Validator",
                    "metric_type": "tool_sequence",
                    "score": 1.0 if passed else 0.0,
                    "passed": passed,
                    "reason": f"Validated expected tool sequence: {expected_tools}",
                    "source_mode": "sdialog",
                    "details": {"expected_tools": expected_tools},
                }
            )
        if "llm_judge" in metrics and judge_question:
            judge = LLMJudgeYesNo(judge_question, reason=True)
            verdict = judge.judge(dialog)
            results.append(
                {
                    "metric_name": "LLM Judge (Yes/No)",
                    "metric_type": "judge_yesno",
                    "score": 1.0 if getattr(verdict, "positive", False) else 0.0,
                    "passed": bool(getattr(verdict, "positive", False)),
                    "reason": getattr(verdict, "reason", "Evaluated by sdialog.evaluation.LLMJudgeYesNo"),
                    "source_mode": "sdialog",
                    "details": {"question": judge_question},
                }
            )
        return results
