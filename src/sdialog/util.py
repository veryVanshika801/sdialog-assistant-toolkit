"""
Utility functions for SDialog.

Provides common utilities for LLM interaction, text processing, and other helpers.
"""

__version__ = "0.1.0"

import os
import json
import random
import hashlib
from typing import Any, Dict, List, Optional, Union
from pathlib import Path

# Global LLM cache
_llm_cache: Dict[str, Any] = {}


def get_llm(model: Optional[str] = None, **kwargs: Any) -> Any:
    """
    Get or create an LLM instance based on the model string.
    
    Args:
        model: Model string in format "provider:model_name"
        **kwargs: Additional parameters
        
    Returns:
        LLM instance
    """
    from .config import config
    
    model = model or config["llm"]["model"]
    cache_key = f"{model}_{hashlib.md5(str(sorted(kwargs.items())).encode()).hexdigest()[:8]}"
    
    if cache_key in _llm_cache:
        return _llm_cache[cache_key]
    
    # Parse provider and model name
    if ":" in model:
        provider, model_name = model.split(":", 1)
    else:
        provider, model_name = "ollama", model
    
    # Merge with default config
    llm_config = config["llm"].copy()
    llm_config.update(kwargs)
    
    # Create LLM based on provider
    llm_instance = _create_llm(provider, model_name, llm_config)
    _llm_cache[cache_key] = llm_instance
    return llm_instance


def _create_llm(provider: str, model_name: str, config: Dict[str, Any]) -> Any:
    """Create an LLM instance for the given provider."""
    
    if provider == "openai":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model=model_name,
            temperature=config.get("temperature", 0.7),
            max_tokens=config.get("max_tokens", 512),
            openai_api_key=config.get("api_key") or os.getenv("OPENAI_API_KEY"),
        )
    
    elif provider == "ollama":
        from langchain_ollama import ChatOllama
        return ChatOllama(
            model=model_name,
            temperature=config.get("temperature", 0.7),
            num_predict=config.get("max_tokens", 512),
        )
    
    elif provider == "huggingface":
        from langchain_huggingface import ChatHuggingFace
        from langchain_huggingface import HuggingFaceEndpoint
        endpoint = HuggingFaceEndpoint(
            repo_id=model_name,
            temperature=config.get("temperature", 0.7),
            max_new_tokens=config.get("max_tokens", 512),
        )
        return ChatHuggingFace(llm=endpoint)
    
    elif provider == "anthropic":
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(
            model=model_name,
            temperature=config.get("temperature", 0.7),
            max_tokens=config.get("max_tokens", 512),
            api_key=config.get("api_key") or os.getenv("ANTHROPIC_API_KEY"),
        )
    
    elif provider == "google":
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(
            model=model_name,
            temperature=config.get("temperature", 0.7),
            max_output_tokens=config.get("max_tokens", 512),
            google_api_key=config.get("api_key") or os.getenv("GOOGLE_API_KEY"),
        )
    
    elif provider == "aws" or provider == "bedrock":
        from langchain_aws import ChatBedrock
        return ChatBedrock(
            model_id=model_name,
            model_kwargs={
                "temperature": config.get("temperature", 0.7),
                "max_tokens": config.get("max_tokens", 512),
            },
        )
    
    else:
        raise ValueError(f"Unknown provider: {provider}")


def dict_to_table(data: List[Dict[str, Any]], markdown: bool = False) -> str:
    """
    Convert a list of dictionaries to a formatted table.
    
    Args:
        data: List of dictionaries
        markdown: If True, output as markdown table
        
    Returns:
        Formatted table string
    """
    if not data:
        return ""
    
    # Get all unique keys
    keys = set()
    for row in data:
        keys.update(row.keys())
    keys = sorted(keys)
    
    # Prepare rows
    rows = [[str(row.get(k, "")) for k in keys] for row in data]
    header = [k.replace("_", " ").title() for k in keys]
    
    # Calculate column widths
    col_widths = [len(h) for h in header]
    for row in rows:
        for i, cell in enumerate(row):
            col_widths[i] = max(col_widths[i], len(cell))
    
    if markdown:
        # Markdown table
        lines = []
        lines.append("| " + " | ".join(h.ljust(w) for h, w in zip(header, col_widths)) + " |")
        lines.append("| " + " | ".join("-" * w for w in col_widths) + " |")
        for row in rows:
            lines.append("| " + " | ".join(c.ljust(w) for c, w in zip(row, col_widths)) + " |")
        return "\n".join(lines)
    else:
        # Simple text table
        lines = []
        lines.append(" | ".join(h.ljust(w) for h, w in zip(header, col_widths)))
        lines.append("-" * (sum(col_widths) + 3 * (len(keys) - 1)))
        for row in rows:
            lines.append(" | ".join(c.ljust(w) for c, w in zip(row, col_widths)))
        return "\n".join(lines)


def load_prompt_template(name: str) -> str:
    """
    Load a prompt template from the prompts directory.
    
    Args:
        name: Template name (without extension)
        
    Returns:
        Template string
    """
    from .config import config
    
    # Try to find the template
    template_path = config["prompts"].get(name)
    if template_path:
        # Resolve relative to package
        pkg_dir = Path(__file__).parent
        full_path = pkg_dir / template_path
        if full_path.exists():
            return full_path.read_text()
    
    # Fallback to default templates
    default_templates = {
        "persona_dialog_generator": """Generate a dialogue between {{persona_a.name}} and {{persona_b.name}}.
{{persona_a.description()}}
{{persona_b.description()}}
{% if context %}Context: {{context.description()}}{% endif %}
Generate a natural dialogue.""",
        "persona_generator": """Generate a detailed persona for {{class_name}}.
{% for attr, value in base_attributes.items() %}{{attr}}: {{value}}
{% endfor %}
Fill in the missing attributes naturally.""",
        "dialog_generator": """Generate a dialogue: {{dialogue_details}}
Generate a natural dialogue.""",
        "persona_agent": """You are {{persona.name}}, {{persona.role}}.
{{persona.description()}}
{% if context %}Context: {{context.description()}}{% endif %}
Respond naturally as this persona.""",
    }
    
    return default_templates.get(name, "")


def render_template(template: str, **kwargs: Any) -> str:
    """
    Render a Jinja2 template with the given variables.
    
    Args:
        template: Template string
        **kwargs: Variables to render
        
    Returns:
        Rendered string
    """
    from jinja2 import Template
    return Template(template).render(**kwargs)


def set_seed(seed: int) -> None:
    """Set random seeds for reproducibility."""
    random.seed(seed)
    import numpy as np
    np.random.seed(seed)
    try:
        import torch
        torch.manual_seed(seed)
        if torch.cuda.is_available():
            torch.cuda.manual_seed_all(seed)
    except ImportError:
        pass


def get_version() -> str:
    """Get the SDialog version."""
    return "0.1.0"


def hash_dict(data: Dict[str, Any]) -> str:
    """Create a hash of a dictionary for caching."""
    return hashlib.md5(json.dumps(data, sort_keys=True).encode()).hexdigest()


def truncate_text(text: str, max_length: int = 100, suffix: str = "...") -> str:
    """Truncate text to a maximum length."""
    if len(text) <= max_length:
        return text
    return text[:max_length - len(suffix)] + suffix


def format_dialog_for_llm(dialog: "Dialog", max_turns: Optional[int] = None) -> str:
    """
    Format a dialog for LLM consumption.
    
    Args:
        dialog: Dialog object
        max_turns: Maximum number of turns to include
        
    Returns:
        Formatted string
    """
    turns = dialog.turns
    if max_turns:
        turns = turns[-max_turns:]
    
    lines = []
    for turn in turns:
        lines.append(f"{turn.speaker}: {turn.text}")
    return "\n".join(lines)