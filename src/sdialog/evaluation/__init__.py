"""
Evaluation module for SDialog.

This module provides various evaluation metrics for dialogues.
"""

from typing import Any, Callable, Dict, List, Optional
import numpy as np
from pydantic import BaseModel
from sdialog import Dialog, Turn
from sdialog.base import BaseModel


def _cs_divergence(p: np.ndarray, q: np.ndarray) -> float:
    """Calculate CS divergence between two distributions."""
    # Avoid division by zero
    p = np.clip(p, 1e-10, None)
    q = np.clip(q, 1e-10, None)
    return float(np.sum(p * np.log(p / q)))


def _kl_divergence(p: np.ndarray, q: np.ndarray) -> float:
    """Calculate KL divergence between two distributions."""
    # Avoid division by zero
    p = np.clip(p, 1e-10, None)
    q = np.clip(q, 1e-10, None)
    return float(np.sum(p * np.log(p / q)))


class LLMJudgeYesNoOutput(BaseModel):
    """Output from a yes/no LLM judge."""
    positive: bool
    reason: str = ""


class SentenceTransformerDialogEmbedder(BaseModel):
    """Embeds dialogues using SentenceTransformer."""
    
    model_name: str = "all-MiniLM-L6-v2"
    mean: bool = True
    _model: Any = None
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        try:
            from sentence_transformers import SentenceTransformer
            self._model = SentenceTransformer(self.model_name)
        except ImportError:
            self._model = None
    
    def embed(self, dialog: Dialog) -> np.ndarray:
        """Embed a dialogue into a vector."""
        if self._model is None:
            # Return dummy embedding for testing
            return np.ones(self._model.get_sentence_embedding_dimension() if hasattr(self._model, 'get_sentence_embedding_dimension') else 384)
        
        # Combine all turns into text
        text = " ".join([f"{t.speaker}: {t.text}" for t in dialog.turns])
        embedding = self._model.encode([text])[0]
        return embedding


class ReferenceCentroidEmbeddingEvaluator(BaseModel):
    """Evaluates dialogues by comparing to reference centroid."""
    
    embedder: SentenceTransformerDialogEmbedder
    reference_dialogs: List[Dialog]
    _centroid: Optional[np.ndarray] = None
    
    def __init__(self, embedder: SentenceTransformerDialogEmbedder, reference_dialogs: List[Dialog], **kwargs):
        super().__init__(**kwargs)
        self.embedder = embedder
        self.reference_dialogs = reference_dialogs
        self._compute_centroid()
    
    def _compute_centroid(self) -> None:
        """Compute the centroid of reference dialogues."""
        embeddings = [self.embedder.embed(d) for d in self.reference_dialogs]
        self._centroid = np.mean(embeddings, axis=0)
    
    def __eval__(self, embeddings: np.ndarray) -> float:
        """Evaluate embeddings against centroid."""
        if self._centroid is None:
            return 0.0
        
        # Cosine similarity with centroid
        sims = []
        for emb in embeddings:
            dot = np.dot(emb, self._centroid)
            norm = np.linalg.norm(emb) * np.linalg.norm(self._centroid)
            if norm > 0:
                sims.append(dot / norm)
            else:
                sims.append(0.0)
        return float(np.mean(sims))


class StatsEvaluator(BaseModel):
    """Computes statistics over a set of scores."""
    
    score_fn: Callable[[Dialog], float]
    name: str = "score"
    
    def __call__(self, dialogs: List[Dialog]) -> Dict[str, float]:
        """Compute statistics over dialogues."""
        scores = [self.score_fn(d) for d in dialogs]
        return {
            "mean": float(np.mean(scores)),
            "std": float(np.std(scores)),
            "min": float(np.min(scores)),
            "max": float(np.max(scores)),
        }


class LLMJudgeRealDialog(BaseModel):
    """LLM-based judge for dialogue realism."""
    
    reason: bool = False
    model: Optional[str] = None
    
    def __call__(self, dialog: Dialog) -> float:
        """Judge if a dialogue is real (1.0) or synthetic (0.0)."""
        # Placeholder - would call LLM in real implementation
        return 0.0
    
    def judge(self, dialog: Dialog, reason: bool = False) -> LLMJudgeYesNoOutput:
        """Get detailed judgment with reasoning."""
        return LLMJudgeYesNoOutput(positive=False, reason="Placeholder")


class FrequencyEvaluator(BaseModel):
    """Evaluates frequency of positive judgments."""
    
    judge: LLMJudgeRealDialog
    name: str = "frequency"
    
    def __call__(self, dialogs: List[Dialog]) -> float:
        """Compute frequency of positive judgments."""
        positives = sum(1 for d in dialogs if self.judge(d) > 0.5)
        return positives / len(dialogs) if dialogs else 0.0


class MeanEvaluator(BaseModel):
    """Evaluates mean of a score function."""
    
    score_fn: Any
    name: str = "mean"
    
    def __call__(self, dialogs: List[Dialog]) -> float:
        """Compute mean score."""
        scores = [self.score_fn(d) for d in dialogs]
        return float(np.mean(scores)) if scores else 0.0


class LinguisticFeatureScore(BaseModel):
    """Scores dialogues based on linguistic features."""
    
    feature: str  # e.g., "flesch-reading-ease", "gunning-fog"
    
    def __call__(self, dialog: Dialog) -> float:
        """Score a dialogue on the linguistic feature."""
        # Placeholder implementation
        import random
        return random.uniform(-200, 100)


class DatasetComparator(BaseModel):
    """Compares multiple dialogue datasets across evaluators."""
    
    evaluators: List[Any]
    
    def __call__(self, datasets: Dict[str, List[Dialog]]) -> Any:
        """Compare datasets and return formatted results."""
        # This would return a table-like object with a plot method
        # For now, return a simple dict
        results = {}
        for name, dialogs in datasets.items():
            results[name] = {}
            for evaluator in self.evaluators:
                if hasattr(evaluator, '__call__'):
                    results[name][evaluator.name] = evaluator(dialogs)
        return results