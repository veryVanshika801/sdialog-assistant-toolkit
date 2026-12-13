"""
Persona classes for SDialog.

Provides base persona classes and specialized personas for different roles.
"""

from typing import Any, Dict, List, Optional, Union
from pydantic import Field

from .base import BaseAttributeModel, Metadata


class Persona(BaseAttributeModel):
    """
    Base persona class with common attributes.
    
    Attributes:
        name: Person's name
        role: Role or occupation
        background: Background information
        personality: Personality traits
        goals: Goals or motivations
    """
    
    name: str = ""
    role: str = ""
    background: str = ""
    personality: str = ""
    goals: str = ""
    
    def get_role_description(self) -> str:
        return self.role or "general assistant"

    def to_prompt_string(self) -> str:
        return self.description()

    def description(self) -> str:
        """Generate a human-readable description."""
        parts = []
        if self.name:
            parts.append(f"Name: {self.name}")
        if self.role:
            parts.append(f"Role: {self.role}")
        if self.background:
            parts.append(f"Background: {self.background}")
        if self.personality:
            parts.append(f"Personality: {self.personality}")
        if self.goals:
            parts.append(f"Goals: {self.goals}")
        return "\n".join(parts)


class ExtendedPersona(Persona):
    """
    Extended persona with detailed demographic and psychological attributes.
    """
    
    age: Optional[int] = None
    race: str = ""
    gender: str = ""
    language: str = ""
    weight: str = ""
    height: Union[str, float] = ""
    occupation: str = ""
    education: str = ""
    socioeconomic_status: str = ""
    interests: str = ""
    hobbies: str = ""
    politeness: str = ""
    forgetfulness: str = ""
    attentiveness: str = ""
    communication_style: str = ""
    empathy_level: str = ""
    political_views: str = ""
    religious_beliefs: str = ""
    
    def description(self) -> str:
        """Generate a detailed description."""
        parts = super().description().split("\n")
        
        extra_fields = [
            ("Age", self.age),
            ("Race", self.race),
            ("Gender", self.gender),
            ("Language", self.language),
            ("Weight", self.weight),
            ("Height", self.height),
            ("Occupation", self.occupation),
            ("Education", self.education),
            ("Socioeconomic Status", self.socioeconomic_status),
            ("Interests", self.interests),
            ("Hobbies", self.hobbies),
            ("Politeness", self.politeness),
            ("Forgetfulness", self.forgetfulness),
            ("Attentiveness", self.attentiveness),
            ("Communication Style", self.communication_style),
            ("Empathy Level", self.empathy_level),
            ("Political Views", self.political_views),
            ("Religious Beliefs", self.religious_beliefs),
        ]
        
        for label, value in extra_fields:
            if value:
                parts.append(f"{label}: {value}")
        
        return "\n".join(parts)


class ExtendedDoctor(ExtendedPersona):
    """Extended persona for a doctor/medical professional."""
    
    specialty: str = ""
    years_of_experience: Optional[int] = None
    certifications: str = ""
    work_experience: str = ""
    
    def description(self) -> str:
        parts = super().description().split("\n")
        
        extra_fields = [
            ("Specialty", self.specialty),
            ("Years of Experience", self.years_of_experience),
            ("Certifications", self.certifications),
            ("Work Experience", self.work_experience),
        ]
        
        for label, value in extra_fields:
            if value:
                parts.append(f"{label}: {value}")
        
        return "\n".join(parts)


class ExtendedPatient(ExtendedPersona):
    """Extended persona for a patient."""
    
    symptoms: str = ""
    vital_signs: str = ""
    health_literacy: str = ""
    medical_conditions: str = ""
    medications: str = ""
    allergies: str = ""
    family_history: str = ""
    
    def description(self) -> str:
        parts = super().description().split("\n")
        
        extra_fields = [
            ("Symptoms", self.symptoms),
            ("Vital Signs", self.vital_signs),
            ("Health Literacy", self.health_literacy),
            ("Medical Conditions", self.medical_conditions),
            ("Medications", self.medications),
            ("Allergies", self.allergies),
            ("Family History", self.family_history),
        ]
        
        for label, value in extra_fields:
            if value:
                parts.append(f"{label}: {value}")
        
        return "\n".join(parts)


class Doctor(Persona):
    """Simple doctor persona."""
    
    specialty: str = ""
    years_of_experience: Optional[int] = None
    
    def description(self) -> str:
        parts = super().description().split("\n")
        
        if self.specialty:
            parts.append(f"Specialty: {self.specialty}")
        if self.years_of_experience is not None:
            parts.append(f"Years of Experience: {self.years_of_experience}")
        
        return "\n".join(parts)


class Patient(Persona):
    """Simple patient persona."""
    
    age: Optional[int] = None
    race: str = ""
    gender: str = ""
    language: str = ""
    forgetfulness: str = ""
    formality: str = ""
    hurriedness: str = ""
    openness: str = ""
    height: Union[str, float] = ""
    weight: Union[str, float] = ""
    occupation: str = ""
    reason_for_visit: str = ""
    medical_history: str = ""
    medical_conditions: str = ""
    medications: str = ""
    allergies: str = ""
    family_history: str = ""
    marital_status: str = ""
    insurance: str = ""
    
    def description(self) -> str:
        parts = super().description().split("\n")
        
        extra_fields = [
            ("Age", self.age),
            ("Race", self.race),
            ("Gender", self.gender),
            ("Language", self.language),
            ("Forgetfulness", self.forgetfulness),
            ("Formality", self.formality),
            ("Hurriedness", self.hurriedness),
            ("Openness", self.openness),
            ("Height", self.height),
            ("Weight", self.weight),
            ("Occupation", self.occupation),
            ("Reason for Visit", self.reason_for_visit),
            ("Medical History", self.medical_history),
            ("Medical Conditions", self.medical_conditions),
            ("Medications", self.medications),
            ("Allergies", self.allergies),
            ("Family History", self.family_history),
            ("Marital Status", self.marital_status),
            ("Insurance", self.insurance),
        ]
        
        for label, value in extra_fields:
            if value:
                parts.append(f"{label}: {value}")
        
        return "\n".join(parts)


class SupportAgent(Persona):
    """Customer support agent persona."""
    
    politeness: str = "high"
    communication_style: str = "friendly"
    department: str = "general"
    
    def description(self) -> str:
        parts = super().description().split("\n")
        
        if self.politeness:
            parts.append(f"Politeness: {self.politeness}")
        if self.communication_style:
            parts.append(f"Communication Style: {self.communication_style}")
        if self.department:
            parts.append(f"Department: {self.department}")
        
        return "\n".join(parts)


class Customer(Persona):
    """Customer persona."""
    
    issue: str = ""
    desired_outcome: str = ""
    mood: str = "neutral"
    
    def description(self) -> str:
        parts = super().description().split("\n")
        
        if self.issue:
            parts.append(f"Issue: {self.issue}")
        if self.desired_outcome:
            parts.append(f"Desired Outcome: {self.desired_outcome}")
        if self.mood:
            parts.append(f"Mood: {self.mood}")
        
        return "\n".join(parts)


# Context class
class Context(BaseAttributeModel):
    """
    Context for a dialogue.
    
    Attributes:
        location: Physical location
        environment: Environment description
        circumstances: Specific circumstances
        goals: Goals of the interaction
        topics: Topics to discuss
        constraints: Constraints on the dialogue
        objects: Objects present
        notes: Additional notes
    """
    
    location: str = ""
    environment: str = ""
    circumstances: str = ""
    goals: List[str] = Field(default_factory=list)
    topics: List[str] = Field(default_factory=list)
    constraints: str = ""
    objects: List[str] = Field(default_factory=list)
    notes: str = ""
    
    def description(self) -> str:
        parts = []
        if self.location:
            parts.append(f"Location: {self.location}")
        if self.environment:
            parts.append(f"Environment: {self.environment}")
        if self.circumstances:
            parts.append(f"Circumstances: {self.circumstances}")
        if self.goals:
            parts.append(f"Goals: {', '.join(self.goals)}")
        if self.topics:
            parts.append(f"Topics: {', '.join(self.topics)}")
        if self.constraints:
            parts.append(f"Constraints: {self.constraints}")
        if self.objects:
            parts.append(f"Objects: {', '.join(self.objects)}")
        if self.notes:
            parts.append(f"Notes: {self.notes}")
        return "\n".join(parts)
    
    def to_prompt_string(self) -> str:
        return self.description()

    def print(self) -> None:
        """Print the context description."""
        print(f"\n--- Context ---")
        print(self.description())
        print("--- End Context ---\n")


class ContextGenerator:
    """
    Generator for creating Context instances.
    """
    
    def __init__(
        self,
        context: Optional[Context] = None,
        model: Optional[str] = None,
    ) -> None:
        self.context = context or Context()
        self.model = model
        self._fixed_values: Dict[str, Any] = {}
        self._list_values: Dict[str, list] = {}
        self._callable_values: Dict[str, callable] = {}
    
    def set(self, **kwargs: Any) -> None:
        """Set generation specifications for context attributes."""
        for attr, spec in kwargs.items():
            if isinstance(spec, list):
                self._list_values[attr] = spec
            elif callable(spec):
                self._callable_values[attr] = spec
            elif spec == "*":
                # Delegate to LLM (placeholder)
                self._callable_values[attr] = lambda **kw: f"[LLM generated {attr}]"
            else:
                self._fixed_values[attr] = spec
    
    def generate(self, seed: Optional[int] = None) -> Context:
        """Generate a context instance."""
        import random
        if seed is not None:
            random.seed(seed)
        
        attrs = self.context.model_dump()
        attrs.update(self._fixed_values)
        
        for attr, values in self._list_values.items():
            attrs[attr] = random.choice(values)
        
        for attr, func in self._callable_values.items():
            attrs[attr] = func(**attrs)
        
        return Context(**attrs)
    
    def prompt(self) -> str:
        """Get the prompt that would be used for generation."""
        return f"Generate context with: {self._fixed_values}, {self._list_values}"


# Import here to avoid circular imports
from typing import Dict