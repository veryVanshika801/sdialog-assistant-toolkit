"""Deterministic demonstration adapter for SDialog Studio.

Outputs from this adapter are explicitly labelled `mode="demo"` / `source_mode="demo"`
and must never be presented as real LLM-generated outputs.
"""
from __future__ import annotations

import time
import uuid
from typing import Any, Dict, List, Optional

DEMO_DISCLAIMER = (
    "DEMONSTRATION DATA: Generated deterministically by mock_adapter.py because "
    "Demo Mode is active or the live SDialog/LLM backend is unavailable."
)


class MockAdapter:
    """Separately identifiable deterministic demo implementation."""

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
        speaker_a = agent_a_data["name"]
        speaker_b = agent_b_data["name"]
        base_ts = int(time.time())
        call_id = f"demo_call_{uuid.uuid4().hex[:8]}"

        script = [
            (speaker_a, f"Hi! I'm reaching out regarding: {context_circumstances}. Can you help me?"),
            (speaker_b, f"Hello! I'm {persona_b.get('name') if persona_b else speaker_b}. I'd be glad to help you resolve that today. Could you share your account ID?"),
            (speaker_a, "Sure, my account ID is ACC-1042 and the duplicate charge was $29.99."),
            (speaker_b, "Thank you for confirming ACC-1042. I verified your account and processed a refund of $29.99. It will arrive in 3-5 business days."),
            (speaker_a, "That was clear and helpful. Thank you for taking care of it so quickly!"),
            (speaker_b, "You're welcome! Reach out anytime if you need anything else."),
        ]
        selected = script[: max(2, min(max_turns, len(script)))]
        turns = [{"speaker": s, "text": txt} for s, txt in selected]

        events: List[Dict[str, Any]] = []
        for idx, turn in enumerate(turns):
            ts = base_ts + idx * 3
            if idx == 3:
                events.append(
                    {
                        "agent": speaker_b,
                        "action": "instruct",
                        "actionLabel": "SimpleReflexOrchestrator",
                        "content": "Verify account before refunding (demo rule).",
                        "timestamp": ts - 1,
                    }
                )
                events.append(
                    {
                        "agent": speaker_b,
                        "action": "tool",
                        "actionLabel": "call",
                        "content": {"id": call_id, "name": "verify_account", "args": {"user_id": "ACC-1042"}},
                        "timestamp": ts - 1,
                    }
                )
                events.append(
                    {
                        "agent": speaker_b,
                        "action": "tool",
                        "actionLabel": "output",
                        "content": {"call_id": call_id, "name": "verify_account", "output": {"verified": True}},
                        "timestamp": ts - 1,
                    }
                )
            events.append(
                {
                    "agent": turn["speaker"],
                    "action": "utter",
                    "actionLabel": None,
                    "content": turn["text"],
                    "timestamp": ts,
                }
            )

        return {
            "mode": "demo",
            "turns": turns,
            "events": events,
            "personas": {
                speaker_a: persona_a or {"name": speaker_a, "role": "Simulated User"},
                speaker_b: persona_b or {"name": speaker_b, "role": "Assistant Agent"},
            },
            "context": {
                "location": context_location,
                "environment": context_environment,
                "circumstances": context_circumstances,
                "seed": seed,
            },
            "disclaimer": DEMO_DISCLAIMER,
        }

    def evaluate_conversation(
        self,
        conversation: Dict[str, Any],
        metrics: List[str],
        expected_tools: List[str],
        judge_question: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        turns = conversation.get("turns", [])
        events = conversation.get("events", [])
        total_words = sum(len(str(t.get("text", "")).split()) for t in turns)
        avg_words = round(total_words / len(turns), 2) if turns else 0.0
        tool_calls = [
            ev.get("content", {}).get("name")
            for ev in events
            if ev.get("action") == "tool" and ev.get("actionLabel") == "call" and isinstance(ev.get("content"), dict)
        ]

        results: List[Dict[str, Any]] = []
        if "lexical_stats" in metrics:
            results.append(
                {
                    "metric_name": "Average Words per Turn",
                    "metric_type": "lexical",
                    "score": avg_words,
                    "passed": avg_words >= 4.0,
                    "reason": f"Demo lexical calculation across {len(turns)} turns ({total_words} total words).",
                    "source_mode": "demo",
                    "details": {"total_words": total_words, "turn_count": len(turns)},
                }
            )
        if "turn_balance" in metrics:
            counts: Dict[str, int] = {}
            for t in turns:
                sp = t.get("speaker", "Unknown")
                counts[sp] = counts.get(sp, 0) + 1
            vals = list(counts.values())
            balance = round(min(vals) / max(vals), 2) if len(vals) >= 2 and max(vals) > 0 else 1.0
            results.append(
                {
                    "metric_name": "Speaker Turn Balance",
                    "metric_type": "lexical",
                    "score": balance,
                    "passed": balance >= 0.6,
                    "reason": f"Turn distribution across speakers: {counts} (demo metric).",
                    "source_mode": "demo",
                    "details": {"speaker_counts": counts},
                }
            )
        if "politeness_check" in metrics:
            polite_terms = ("please", "thank", "sorry", "glad", "appreciate", "welcome")
            hits = sum(
                1 for t in turns if any(w in str(t.get("text", "")).lower() for w in polite_terms)
            )
            ratio = round(hits / len(turns), 2) if turns else 0.0
            results.append(
                {
                    "metric_name": "Politeness Cue Ratio",
                    "metric_type": "judge_score",
                    "score": ratio,
                    "passed": ratio >= 0.3,
                    "reason": f"{hits}/{len(turns)} turns included polite phrasing (deterministic demo heuristic).",
                    "source_mode": "demo",
                    "details": {"polite_turns": hits},
                }
            )
        if "tool_sequence" in metrics:
            matched = all(tool in tool_calls for tool in expected_tools) if expected_tools else True
            results.append(
                {
                    "metric_name": "Tool Sequence Check",
                    "metric_type": "tool_sequence",
                    "score": 1.0 if matched else 0.0,
                    "passed": matched,
                    "reason": f"Observed tools {tool_calls} vs expected {expected_tools} (demo check).",
                    "source_mode": "demo",
                    "details": {"observed_tools": tool_calls, "expected_tools": expected_tools},
                }
            )
        return results
