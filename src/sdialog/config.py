"""
Configuration module for SDialog.

Provides global configuration for LLM backends, prompts, caching, and other settings.
"""

import os
from pathlib import Path
from typing import Any, Dict, Optional, Union

# Global configuration dictionary
config: Dict[str, Any] = {
    "llm": {
        "model": "ollama:llama3.2",
        "temperature": 0.7,
        "top_p": 0.9,
        "max_tokens": 512,
        "seed": None,
    },
    "prompts": {
        "persona_dialog_generator": "prompts/persona_dialog_generator.j2",
        "persona_generator": "prompts/persona_generator.j2",
        "dialog_generator": "prompts/dialog_generator.j2",
        "persona_agent": "prompts/persona_agent.j2",
    },
    "cache": {
        "enabled": False,
        "path": str(Path.home() / ".sdialog" / "cache"),
    },
}


def llm(model: str, **kwargs: Any) -> None:
    """
    Set the default LLM model and parameters.
    
    Args:
        model: Model string in format "provider:model_name" (e.g., "openai:gpt-4", "ollama:llama3.2")
        **kwargs: Additional parameters like temperature, top_p, max_tokens, seed, api_key, etc.
    """
    config["llm"]["model"] = model
    for key, value in kwargs.items():
        if key in config["llm"]:
            config["llm"][key] = value


def llm_params(**kwargs: Any) -> None:
    """
    Set default LLM parameters.
    
    Args:
        **kwargs: Parameters like temperature, top_p, max_tokens, seed, etc.
    """
    for key, value in kwargs.items():
        if key in config["llm"]:
            config["llm"][key] = value


def cache(enabled: bool = True, path: Optional[str] = None) -> None:
    """
    Enable or disable caching.
    
    Args:
        enabled: Whether to enable caching
        path: Optional cache directory path
    """
    config["cache"]["enabled"] = enabled
    if path:
        config["cache"]["path"] = path
    
    if enabled:
        cache_dir = Path(config["cache"]["path"])
        cache_dir.mkdir(parents=True, exist_ok=True)
        print(f"[INFO] Caching enabled. Cache path: {cache_dir}")


def clear_cache() -> None:
    """Clear the cache directory."""
    import shutil
    cache_dir = Path(config["cache"]["path"])
    if cache_dir.exists():
        shutil.rmtree(cache_dir)
        cache_dir.mkdir(parents=True, exist_ok=True)
        print(f"[INFO] Cache cleared at {cache_dir}")


def set_persona_dialog_generator_prompt(path: str) -> None:
    """Set the prompt template for persona dialog generator."""
    config["prompts"]["persona_dialog_generator"] = path


def set_persona_generator_prompt(path: str) -> None:
    """Set the prompt template for persona generator."""
    config["prompts"]["persona_generator"] = path


def set_dialog_generator_prompt(path: str) -> None:
    """Set the prompt template for dialog generator."""
    config["prompts"]["dialog_generator"] = path


def set_persona_agent_prompt(path: str) -> None:
    """Set the prompt template for persona agent."""
    config["prompts"]["persona_agent"] = path


def get_llm_config() -> Dict[str, Any]:
    """Get the current LLM configuration."""
    return config["llm"].copy()


def get_prompt_config() -> Dict[str, str]:
    """Get the current prompt configuration."""
    return config["prompts"].copy()