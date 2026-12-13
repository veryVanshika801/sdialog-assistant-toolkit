"""
Orchestrator module for SDialog.

This module provides various orchestrator classes that can control
agent behavior during dialogue generation.
"""

from typing import Any, Callable, List, Optional
from sdialog.base import BaseModel
from sdialog.generators import Turn


class BaseOrchestrator(BaseModel):
    """Base class for all orchestrators."""
    
    def instruct(self, dialog: List[Turn], utterance: str) -> str:
        """
        Generate an instruction based on the current dialog and utterance.
        
        Args:
            dialog: The current dialogue history
            utterance: The last utterance
            
        Returns:
            An instruction string, or empty string if no instruction
        """
        raise NotImplementedError


class LengthOrchestrator(BaseOrchestrator):
    """Orchestrator that controls response length."""
    
    def __init__(self, min: int = 1, max: int = 10, **kwargs):
        super().__init__(**kwargs)
        self.min = min
        self.max = max
    
    def instruct(self, dialog: List[Turn], utterance: str) -> str:
        return f"Keep your response between {self.min} and {self.max} sentences."


class ChangeMindOrchestrator(BaseOrchestrator):
    """Orchestrator that randomly makes the agent change its mind."""
    
    def __init__(
        self, 
        probability: float = 0.1, 
        reasons: Optional[List[str]] = None, 
        max_times: int = 1,
        **kwargs
    ):
        super().__init__(**kwargs)
        self.probability = probability
        self.reasons = reasons or ["I changed my mind."]
        self.max_times = max_times
        self._times_used = 0
    
    def instruct(self, dialog: List[Turn], utterance: str) -> str:
        import random
        if self._times_used >= self.max_times:
            return ""
        if random.random() < self.probability:
            self._times_used += 1
            return f"Change your mind. Reason: {random.choice(self.reasons)}"
        return ""


class SimpleReflexOrchestrator(BaseOrchestrator):
    """Orchestrator that triggers on a condition."""
    
    def __init__(
        self, 
        condition: Callable[[str], bool], 
        instruction: str,
        **kwargs
    ):
        super().__init__(**kwargs)
        self.condition = condition
        self.instruction = instruction
    
    def instruct(self, dialog: List[Turn], utterance: str) -> str:
        if self.condition(utterance):
            return self.instruction
        return ""


class SimpleResponseOrchestrator(BaseOrchestrator):
    """Orchestrator that provides predefined responses."""
    
    def __init__(self, responses: List[str], **kwargs):
        super().__init__(**kwargs)
        self.responses = responses
        self._index = 0
    
    def instruct(self, dialog: List[Turn], utterance: str) -> str:
        if self._index < len(self.responses):
            resp = self.responses[self._index]
            self._index += 1
            return f"Respond with: {resp}"
        return ""


class InstructionListOrchestrator(BaseOrchestrator):
    """Orchestrator that cycles through a list of instructions."""
    
    def __init__(self, instructions: List[str], **kwargs):
        super().__init__(**kwargs)
        self.instructions = instructions
        self._index = 0
    
    def instruct(self, dialog: List[Turn], utterance: str) -> str:
        if self._index < len(self.instructions):
            instr = self.instructions[self._index]
            self._index += 1
            return instr
        return ""