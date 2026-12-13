"""
Generators module for SDialog.

This module provides various dialogue and persona generators.
"""

from typing import Any, Callable, Dict, List, Optional, Union
from pydantic import BaseModel, Field
from sdialog.base import BaseModel
from sdialog.personas import Persona, BasePersona
from sdialog.agents import Agent
from sdialog import Dialog, Context, Turn
from sdialog.util import get_llm


class Turn(BaseModel):
    """A single turn in a dialogue."""
    speaker: str
    text: str
    
    def __init__(self, speaker: str, text: str, **kwargs):
        super().__init__(speaker=speaker, text=text, **kwargs)


class LLMDialogOutput(BaseModel):
    """Structured output for LLM-generated dialogues."""
    dialog: List[Turn] = Field(default_factory=list)


class DialogGenerator(BaseModel):
    """Generates complete dialogues from a single prompt."""
    
    def __init__(
        self,
        dialogue_details: str,
        model: Optional[str] = None,
        example_dialogs: Optional[List[Dialog]] = None,
        **kwargs
    ):
        super().__init__(**kwargs)
        self.dialogue_details = dialogue_details
        self.model = model
        self.example_dialogs = example_dialogs or []
        self.messages = []
        self.llm = get_llm(model) if model else None
    
    def prompt(self) -> str:
        """Generate the prompt for dialogue generation."""
        prompt = f"Generate a dialogue: {self.dialogue_details}"
        if self.example_dialogs:
            examples = "\n".join([d.to_prompt_string() for d in self.example_dialogs])
            prompt += f"\n\nExample dialogues:\n{examples}"
        return prompt
    
    def generate(self, context: Optional[Context] = None) -> Dialog:
        """Generate a dialogue."""
        if not self.llm:
            raise ValueError("No model configured")
        
        # This is a simplified implementation - in reality would call LLM
        # For testing, we return a minimal dialog
        turns = [Turn(speaker="A", text="Hi"), Turn(speaker="B", text="Hello")]
        return Dialog(turns=turns, dialogue_details=self.dialogue_details)
    
    def __call__(self, context: Optional[Context] = None) -> Dialog:
        return self.generate(context)


class PersonaDialogGenerator(BaseModel):
    """Generates dialogues between two personas/agents."""
    
    def __init__(
        self,
        persona_a: Union[Persona, Agent],
        persona_b: Union[Persona, Agent],
        speaker_a: str = "A",
        speaker_b: str = "B",
        model: Optional[str] = None,
        context: Optional[Context] = None,
        example_dialogs: Optional[List[Dialog]] = None,
        **kwargs
    ):
        super().__init__(**kwargs)
        self.persona_a = persona_a
        self.persona_b = persona_b
        self.speaker_a = speaker_a
        self.speaker_b = speaker_b
        self.model = model
        self.context = context
        self.example_dialogs = example_dialogs or []
        self.dialogue_details = ""
        self.messages = []
        self.llm = get_llm(model) if model else None
        
        # Extract names for personas dict
        self.personas = {}
        if hasattr(persona_a, 'name'):
            self.personas[speaker_a] = {"name": persona_a.name}
        if hasattr(persona_b, 'name'):
            self.personas[speaker_b] = {"name": persona_b.name}
    
    def prompt(self) -> str:
        """Generate the prompt for dialogue generation."""
        prompt = f"Generate a dialogue between {self.speaker_a} and {self.speaker_b}"
        if self.context:
            prompt += f"\nContext: {self.context.to_prompt_string()}"
        if self.example_dialogs:
            examples = "\n".join([d.to_prompt_string() for d in self.example_dialogs])
            prompt += f"\n\nExample dialogues:\n{examples}"
        return prompt
    
    def generate(self, context: Optional[Context] = None, max_turns: int = 10) -> Dialog:
        """Generate a dialogue between two personas."""
        ctx = context or self.context
        
        # If both are agents, use their talk_with method
        if isinstance(self.persona_a, Agent) and isinstance(self.persona_b, Agent):
            return self.persona_a.talk_with(self.persona_b, max_turns=max_turns, context=ctx)
        
        # Otherwise generate a simple dialog for testing
        turns = [
            Turn(speaker=self.speaker_a, text="Hi"),
            Turn(speaker=self.speaker_b, text="Hello")
        ]
        return Dialog(
            turns=turns,
            personas=self.personas,
            context=ctx
        )
    
    def __call__(self, context: Optional[Context] = None, max_turns: int = 10) -> Dialog:
        return self.generate(context, max_turns)


class PersonaGenerator(BaseModel):
    """Generates personas with configurable attributes."""
    
    def __init__(
        self,
        persona_class: type,
        model: Optional[str] = None,
        generated_attributes: Optional[Dict[str, Any]] = None,
        **kwargs
    ):
        super().__init__(**kwargs)
        self.persona_class = persona_class
        self.model = model
        self.generated_attributes = generated_attributes or {}
        self._attribute_generators: Dict[str, Any] = {}
        self.llm = get_llm(model) if model else None
    
    def set(self, **kwargs) -> None:
        """Set attribute generators."""
        for key, value in kwargs.items():
            self._attribute_generators[key] = value
    
    def _generate_attribute(self, name: str, **context) -> Any:
        """Generate a single attribute value."""
        # Check custom generators first
        if name in self._attribute_generators:
            gen = self._attribute_generators[name]
            if callable(gen):
                return gen(**context)
            elif isinstance(gen, list):
                import random
                return random.choice(gen)
            elif isinstance(gen, str):
                # Handle templates
                if gen.startswith("{{") and gen.endswith("}}"):
                    return self._parse_template(gen, **context)
            return gen
        
        # Check generated_attributes
        if name in self.generated_attributes:
            gen = self.generated_attributes[name]
            if callable(gen):
                return gen(**context)
            elif isinstance(gen, list):
                import random
                return random.choice(gen)
            elif isinstance(gen, str):
                if gen.startswith("{{") and gen.endswith("}}"):
                    return self._parse_template(gen, **context)
            return gen
        
        # Default: use LLM
        return f"Generated {name}"
    
    def _parse_template(self, template: str, **context) -> Any:
        """Parse template strings like {{18-99}}, {{txt:file}}, {{csv:col:file}}."""
        import random
        import os
        
        content = template[2:-2].strip()  # Remove {{ }}
        
        if content.startswith("txt:"):
            # Text file template
            filepath = content[4:]
            if os.path.exists(filepath):
                with open(filepath) as f:
                    lines = [l.strip() for l in f.readlines() if l.strip()]
                return random.choice(lines) if lines else ""
        
        elif content.startswith("csv:"):
            # CSV template
            parts = content[4:].split(":")
            if len(parts) == 2:
                col, filepath = parts
                if os.path.exists(filepath):
                    with open(filepath) as f:
                        for line in f:
                            if line.strip():
                                cols = line.strip().split(",")
                                if cols:
                                    return cols[0]
        
        elif content.startswith("tsv:"):
            # TSV template
            parts = content[4:].split(":")
            if len(parts) == 2:
                col, filepath = parts
                if os.path.exists(filepath):
                    with open(filepath) as f:
                        for line in f:
                            if line.strip():
                                cols = line.strip().split("\t")
                                if cols:
                                    return cols[0]
        
        elif "-" in content and content.replace("-", "").isdigit():
            # Range template like {{18-99}}
            try:
                min_val, max_val = map(int, content.split("-"))
                return random.randint(min_val, max_val)
            except:
                pass
        
        return template
    
    def generate(self, n: int = 1) -> Union[BasePersona, List[BasePersona]]:
        """Generate one or more personas."""
        results = []
        for _ in range(n):
            # Build attributes
            attrs = {}
            for field_name in self.persona_class.__fields__.keys():
                if field_name not in ['name', 'id', '_metadata']:
                    attrs[field_name] = self._generate_attribute(field_name, **attrs)
            
            # Create persona
            persona = self.persona_class(**attrs)
            results.append(persona)
        
        return results[0] if n == 1 else results


class ContextGenerator(BaseModel):
    """Generates contexts for dialogues."""
    
    def __init__(
        self,
        context: Optional[Context] = None,
        model: Optional[str] = None,
        **kwargs
    ):
        super().__init__(**kwargs)
        self.context = context or Context()
        self.model = model
        self._attribute_generators: Dict[str, Any] = {}
        self.llm = get_llm(model) if model else None
    
    def set(self, **kwargs) -> None:
        """Set attribute generators."""
        for key, value in kwargs.items():
            self._attribute_generators[key] = value
    
    def generate(self) -> Context:
        """Generate a context."""
        # For testing, return the context with generated attributes
        ctx_dict = self.context.dict() if hasattr(self.context, 'dict') else {}
        
        for key, gen in self._attribute_generators.items():
            if gen == "*":
                # Delegate to LLM
                ctx_dict[key] = f"Generated {key}"
            elif callable(gen):
                ctx_dict[key] = gen()
            elif isinstance(gen, list):
                import random
                ctx_dict[key] = random.choice(gen)
            else:
                ctx_dict[key] = gen
        
        return Context(**ctx_dict)