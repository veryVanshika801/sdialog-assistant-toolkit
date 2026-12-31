"""Pydantic schemas for personas."""
from __future__ import annotations

from typing import Any, Dict, Optional

from pydantic import BaseModel, Field


class PersonaBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    role: str = Field(..., min_length=1, max_length=200)
    age: Optional[int] = Field(None, ge=0, le=130)
    gender: Optional[str] = None
    language: str = "English"
    communication_style: Optional[str] = None
    politeness: Optional[str] = None
    background: Optional[str] = None
    personality: Optional[str] = None
    circumstances: Optional[str] = None
    rules: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    is_demo: bool = False


class PersonaCreate(PersonaBase):
    pass


class PersonaUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    role: Optional[str] = Field(None, min_length=1, max_length=200)
    age: Optional[int] = Field(None, ge=0, le=130)
    gender: Optional[str] = None
    language: Optional[str] = None
    communication_style: Optional[str] = None
    politeness: Optional[str] = None
    background: Optional[str] = None
    personality: Optional[str] = None
    circumstances: Optional[str] = None
    rules: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


class PersonaResponse(PersonaBase):
    id: str
    created_at: str
    updated_at: str
