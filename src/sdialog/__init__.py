"""
SDialog: Synthetic Dialogue Generation and Analysis Toolkit.

A Python toolkit for building, simulating, and evaluating LLM-based conversational agents.
"""

from .config import config, llm, llm_params, cache, clear_cache
from .base import BaseAttributeModel, BaseAttributeModelGenerator, Metadata
from .personas import (
    Persona,
    ExtendedPersona,
    ExtendedDoctor,
    ExtendedPatient,
    Doctor,
    Patient,
    SupportAgent,
    Customer,
    Context,
    ContextGenerator,
)
from .agents import Agent
from .generators import (
    DialogGenerator,
    PersonaDialogGenerator,
    PersonaGenerator,
    LLMDialogOutput,
    Turn,
)
from .orchestrators import (
    BaseOrchestrator,
    LengthOrchestrator,
    ChangeMindOrchestrator,
    SimpleReflexOrchestrator,
    SimpleResponseOrchestrator,
    InstructionListOrchestrator,
)
from .evaluation import (
    BaseDialogScore,
    BaseDialogFlowScore,
    BaseLLMJudge,
    LLMJudgeYesNo,
    LLMJudgeYesNoOutput,
    FrequencyEvaluator,
    MeanEvaluator,
    DatasetComparator,
)
from .datasets import STAR
from .server import Server

from .dialog import Dialog, Turn, Event, Instruction
from .util import get_llm, dict_to_table, load_prompt_template, render_template, set_seed

__version__ = "0.1.0"

__all__ = [
    # Config
    "config",
    "llm",
    "llm_params",
    "cache",
    "clear_cache",
    # Base
    "BaseAttributeModel",
    "BaseAttributeModelGenerator",
    "Metadata",
    # Personas
    "Persona",
    "ExtendedPersona",
    "ExtendedDoctor",
    "ExtendedPatient",
    "Doctor",
    "Patient",
    "SupportAgent",
    "Customer",
    "Context",
    "ContextGenerator",
    # Agents
    "Agent",
    # Generators
    "DialogGenerator",
    "PersonaDialogGenerator",
    "PersonaGenerator",
    "LLMDialogOutput",
    "Turn",
    # Orchestrators
    "BaseOrchestrator",
    "LengthOrchestrator",
    "ChangeMindOrchestrator",
    "SimpleReflexOrchestrator",
    "SimpleResponseOrchestrator",
    "InstructionListOrchestrator",
    # Evaluation
    "BaseDialogScore",
    "BaseDialogFlowScore",
    "BaseLLMJudge",
    "LLMJudgeYesNo",
    "LLMJudgeYesNoOutput",
    "FrequencyEvaluator",
    "MeanEvaluator",
    "DatasetComparator",
    # Datasets
    "STAR",
    # Server
    "Server",
    # Dialog
    "Dialog",
    "Turn",
    "Event",
    "Instruction",
    # Util
    "get_llm",
    "dict_to_table",
    "load_prompt_template",
    "render_template",
    "set_seed",
]