"""Evaluation tools for SDialog conversations.

This module contains small deterministic evaluators and optional embedding
helpers. Model-backed judging is deliberately kept explicit: a placeholder
must never be mistaken for a real LLM evaluation.
"""
from typing import Any, Callable, Dict, List, Optional
import numpy as np

from ..base import BaseModel
from ..dialog import Dialog
from .base import BaseDialogScore, BaseDialogFlowScore, BaseLLMJudge

try:
    from sentence_transformers import SentenceTransformer
except ImportError:
    SentenceTransformer = None


def _normalise(values: np.ndarray) -> np.ndarray:
    values = np.asarray(values, dtype=float).ravel()
    values = np.clip(values, 0.0, None)
    total = float(values.sum())
    if total == 0.0:
        return np.full(values.shape, 1.0 / max(len(values), 1))
    return values / total


def _cs_divergence(p: np.ndarray, q: np.ndarray) -> float:
    """Return the non-negative Cauchy-Schwarz divergence of two vectors."""
    p = np.asarray(p, dtype=float).ravel()
    q = np.asarray(q, dtype=float).ravel()
    eps = 1e-12
    pp = float(np.dot(p, p)) + eps
    qq = float(np.dot(q, q)) + eps
    pq = float(np.dot(p, q)) + eps
    return float(max(0.0, -np.log((pq * pq) / (pp * qq))))


def _kl_divergence(p: np.ndarray, q: np.ndarray) -> float:
    """Calculate KL divergence after treating inputs as distributions."""
    p = _normalise(p)
    q = _normalise(q)
    if p.shape != q.shape:
        raise ValueError("Both distributions must have the same shape.")
    mask = p > 0
    return float(np.sum(p[mask] * np.log(p[mask] / np.clip(q[mask], 1e-12, None))))


class LLMJudgeYesNoOutput(BaseModel):
    """Structured result returned by a yes/no judge."""
    positive: bool
    reason: str = ""


class LLMJudgeYesNo(BaseLLMJudge):
    """Base yes/no judge contract; subclasses provide the model call."""

    def judge(self, dialog: Dialog) -> LLMJudgeYesNoOutput:
        raise NotImplementedError("Configure a model-backed judge before using judge().")

    def __call__(self, dialog: Dialog) -> float:
        return 1.0 if self.judge(dialog).positive else 0.0


class SentenceTransformerDialogEmbedder(BaseModel):
    """Convert a dialogue into a sentence-transformer embedding."""

    model_name: str = "all-MiniLM-L6-v2"
    mean: bool = True
    model: Any = None

    def __init__(self, **kwargs: Any):
        super().__init__(**kwargs)
        if self.model is None:
            if SentenceTransformer is None:
                raise ImportError(
                    "sentence-transformers is required for embeddings. "
                    "Install the optional dependency or provide a compatible model."
                )
            self.model = SentenceTransformer(self.model_name)

    def embed(self, dialog: Dialog) -> np.ndarray:
        texts = [f"{turn.speaker}: {turn.text}" for turn in dialog.turns]
        if not texts:
            raise ValueError("Cannot embed an empty dialogue.")
        vectors = np.asarray(self.model.encode(texts, show_progress_bar=False), dtype=float)
        return vectors.mean(axis=0) if self.mean else vectors


class ReferenceCentroidEmbeddingEvaluator(BaseDialogScore):
    """Compare a dialogue embedding with the centroid of reference dialogues."""

    name: str = "reference_centroid_similarity"
    embedder: SentenceTransformerDialogEmbedder
    reference_dialogs: List[Dialog]
    centroid: Any = None

    def __init__(self, embedder: SentenceTransformerDialogEmbedder,
                 reference_dialogs: List[Dialog], **kwargs: Any):
        super().__init__(embedder=embedder, reference_dialogs=reference_dialogs, **kwargs)
        if not reference_dialogs:
            raise ValueError("At least one reference dialogue is required.")
        vectors = np.asarray([embedder.embed(item) for item in reference_dialogs])
        self.centroid = vectors.mean(axis=0)

    def __eval__(self, embeddings: np.ndarray) -> float:
        vectors = np.atleast_2d(np.asarray(embeddings, dtype=float))
        centroid = np.asarray(self.centroid, dtype=float)
        denom = np.linalg.norm(vectors, axis=1) * np.linalg.norm(centroid)
        scores = np.divide(vectors @ centroid, denom, out=np.zeros(len(vectors)), where=denom > 0)
        return float(scores.mean()) if len(scores) else 0.0

    def __call__(self, dialog: Dialog) -> float:
        return self.__eval__(np.atleast_2d(self.embedder.embed(dialog)))



class StatsEvaluator(BaseModel):
    """Calculate summary statistics for a dialogue-level score function."""

    score_fn: Any
    name: str = "stats"

    def __init__(self, score_fn: Any, **kwargs: Any):
        super().__init__(score_fn=score_fn, **kwargs)

    def __call__(self, dialogs: List[Dialog]) -> Dict[str, float]:
        if not dialogs:
            return {"mean": 0.0, "std": 0.0, "min": 0.0, "max": 0.0}

        scores = np.asarray(
            [self.score_fn(dialog) for dialog in dialogs],
            dtype=float
        )

        return {
            "mean": float(np.mean(scores)),
            "std": float(np.std(scores)),
            "min": float(np.min(scores)),
            "max": float(np.max(scores)),
        }



class LLMJudgeRealDialog(LLMJudgeYesNo):
    """Explicit placeholder for a real-vs-synthetic judge.

    This class does not call an LLM yet. Use a configured subclass for real
    judgments; the current default returns a negative result for transparency.
    """

    def judge(self, dialog: Dialog) -> LLMJudgeYesNoOutput:
        return LLMJudgeYesNoOutput(positive=False, reason="No model judge is configured.")


class FrequencyEvaluator(BaseModel):
    """Measure the fraction of dialogues receiving a positive judge result."""

    judge: Any
    name: str = "frequency"

    def __call__(self, dialogs: List[Dialog]) -> float:
        if not dialogs:
            return 0.0
        return float(sum(1 for dialog in dialogs if self.judge(dialog) > 0.5) / len(dialogs))


class MeanEvaluator(BaseModel):
    """Calculate the mean of a score function over dialogues."""

    score_fn: Any
    name: str = "mean"

    def __call__(self, dialogs: List[Dialog]) -> float:
        scores = [self.score_fn(dialog) for dialog in dialogs]
        return float(np.mean(scores)) if scores else 0.0


class DatasetComparator(BaseModel):
    """Run each configured evaluator over each named dialogue dataset."""

    evaluators: List[Any]

    def __call__(self, datasets: Dict[str, List[Dialog]]) -> Dict[str, Dict[str, Any]]:
        results: Dict[str, Dict[str, Any]] = {}
        for dataset_name, dialogs in datasets.items():
            results[dataset_name] = {}
            for evaluator in self.evaluators:
                results[dataset_name][getattr(evaluator, "name", evaluator.__class__.__name__)] = evaluator(dialogs)
        return results


__all__ = [
    "BaseDialogScore", "BaseDialogFlowScore", "BaseLLMJudge",
    "LLMJudgeYesNo", "LLMJudgeYesNoOutput", "LLMJudgeRealDialog",
    "SentenceTransformerDialogEmbedder", "ReferenceCentroidEmbeddingEvaluator",
    "StatsEvaluator", "FrequencyEvaluator", "MeanEvaluator", "DatasetComparator",
    "_cs_divergence", "_kl_divergence", "SentenceTransformer",
]
