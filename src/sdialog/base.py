"""
Base classes for SDialog.

Provides base classes for personas, metadata, and other core components.
"""

import uuid
from datetime import datetime
from typing import Any, Dict, Optional, Type, TypeVar, Union
from pydantic import BaseModel as PydanticBaseModel, Field, field_validator
from .config import config


class BaseModel(PydanticBaseModel):
    """Pydantic base that also permits runtime attributes used by toolkit objects."""
    model_config = {"extra": "allow", "arbitrary_types_allowed": True}

T = TypeVar("T", bound="BaseAttributeModel")


class Metadata(BaseModel):
    """Metadata for tracking object lineage and versioning."""
    
    version: str = "0.1.0"
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat() + "Z")
    model: Dict[str, Any] = Field(default_factory=dict)
    seed: Optional[int] = None
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    parentId: Optional[str] = None
    className: str = ""
    notes: Optional[str] = None


class BaseAttributeModel(BaseModel):
    """
    Base class for all attribute-based models (personas, contexts, etc.).
    
    Provides common functionality for serialization, cloning, and metadata tracking.
    """
    
    _metadata: Optional[Metadata] = None
    
    def __init__(self, **data: Any) -> None:
        super().__init__(**data)
        self._metadata = Metadata(className=self.__class__.__name__)
    
    @property
    def metadata(self) -> Optional[Metadata]:
        """Get the metadata object."""
        return self._metadata
    
    @metadata.setter
    def metadata(self, value: Optional[Metadata]) -> None:
        self._metadata = value
    
    def description(self) -> str:
        """
        Generate a human-readable description of the object.
        
        Returns:
            String description
        """
        fields = []
        for field_name, field_value in self.model_dump().items():
            if field_value is not None and field_name != "_metadata":
                fields.append(f"{field_name.replace('_', ' ').title()}: {field_value}")
        return "\n".join(fields)
    
    def print(self) -> None:
        """Print the description to stdout."""
        print(self.description())
    
    def json(self, string: bool = False) -> Union[Dict[str, Any], str]:
        """
        Serialize to JSON.
        
        Args:
            string: If True, return JSON string; otherwise return dict
            
        Returns:
            JSON representation
        """
        data = self.model_dump()
        if self._metadata:
            data["_metadata"] = self._metadata.model_dump()
        
        if string:
            import json
            return json.dumps(data, indent=2)
        return data
    
    def to_file(self, path: str) -> None:
        """
        Save to a JSON file.
        
        Args:
            path: File path to save to
        """
        import json
        with open(path, "w") as f:
            json.dump(self.json(), f, indent=2)
    
    @classmethod
    def from_file(cls: Type[T], path: str) -> T:
        """
        Load from a JSON file.
        
        Args:
            path: File path to load from
            
        Returns:
            New instance of the class
        """
        import json
        with open(path, "r") as f:
            data = json.load(f)
        return cls.from_dict(data)
    
    @classmethod
    def from_dict(cls: Type[T], data: Dict[str, Any], model_class: Optional[Type[T]] = None) -> T:
        """
        Create instance from dictionary.
        
        Args:
            data: Dictionary with field values
            model_class: Optional model class (defaults to cls)
            
        Returns:
            New instance
        """
        target_class = model_class or cls
        metadata = data.pop("_metadata", None)
        instance = target_class(**data)
        if metadata:
            instance._metadata = Metadata(**metadata)
        return instance
    
    def clone(self: T, **changes: Any) -> T:
        """
        Create a deep copy with optional modifications.
        
        Args:
            **changes: Fields to modify in the clone
            
        Returns:
            Cloned instance
        """
        data = self.model_dump()
        data.update(changes)
        clone = self.__class__(**data)
        if self._metadata:
            clone._metadata = Metadata(
                version=self._metadata.version,
                timestamp=datetime.utcnow().isoformat() + "Z",
                model=self._metadata.model,
                seed=self._metadata.seed,
                id=str(uuid.uuid4()),
                parentId=self._metadata.id,
                className=self._metadata.className,
                notes=self._metadata.notes,
            )
        return clone
    
    @classmethod
    def attributes(cls) -> Dict[str, Any]:
        """
        Get the attributes/fields of the model.
        
        Returns:
            Dictionary of field names and their default values
        """
        return {name: field.default for name, field in cls.model_fields.items()}


class BaseAttributeModelGenerator:
    """
    Base generator for creating instances of BaseAttributeModel subclasses.
    
    Supports generating diverse instances by specifying attribute values,
    ranges, lists, or callable functions.
    """
    
    def __init__(
        self,
        model_class: Type[BaseAttributeModel],
        generated_attributes: Optional[Dict[str, Any]] = None,
        model: Optional[str] = None,
    ) -> None:
        """
        Initialize the generator.
        
        Args:
            model_class: The class to generate instances of
            generated_attributes: Dict of attribute names to generation specs
            model: Optional LLM model string
        """
        self.model_class = model_class
        self.generated_attributes = generated_attributes or {}
        self.model = model or config["llm"]["model"]
        self._fixed_values: Dict[str, Any] = {}
        self._list_values: Dict[str, list] = {}
        self._callable_values: Dict[str, callable] = {}
        self._range_values: Dict[str, tuple] = {}
        self._template_values: Dict[str, str] = {}
        
        # Process generated_attributes
        for attr, spec in self.generated_attributes.items():
            self.set(**{attr: spec})
    
    def set(self, **kwargs: Any) -> None:
        """
        Set generation specifications for attributes.
        
        Args:
            **kwargs: Attribute names mapped to generation specs.
                     Specs can be:
                     - Fixed value: directly assigned
                     - List: randomly chosen from list
                     - Callable: function called with current attributes
                     - Range string: "{{min-max}}" for integers
                     - Template string: "{{txt:path}}" or "{{csv:col:path}}"
        """
        for attr, spec in kwargs.items():
            if isinstance(spec, str):
                if spec.startswith("{{") and spec.endswith("}}"):
                    # Template or range
                    inner = spec[2:-2]
                    if "-" in inner and inner.replace("-", "").isdigit():
                        # Range like "{{18-99}}"
                        parts = inner.split("-")
                        self._range_values[attr] = (int(parts[0]), int(parts[1]))
                    elif inner.startswith("txt:"):
                        # Text file template
                        self._template_values[attr] = spec
                    elif inner.startswith("csv:") or inner.startswith("tsv:"):
                        # CSV/TSV template
                        self._template_values[attr] = spec
                    else:
                        self._fixed_values[attr] = spec
                else:
                    self._fixed_values[attr] = spec
            elif isinstance(spec, list):
                self._list_values[attr] = spec
            elif callable(spec):
                self._callable_values[attr] = spec
            else:
                self._fixed_values[attr] = spec
    
    def generate(self, n: int = 1, seed: Optional[int] = None) -> Union[BaseAttributeModel, list]:
        """
        Generate one or more instances.
        
        Args:
            n: Number of instances to generate
            seed: Random seed for reproducibility
            
        Returns:
            Single instance or list of instances
        """
        import random
        if seed is not None:
            random.seed(seed)
        
        results = []
        for _ in range(n):
            attrs = {}
            
            # Fixed values
            attrs.update(self._fixed_values)
            
            # List values
            for attr, values in self._list_values.items():
                attrs[attr] = random.choice(values)
            
            # Range values
            for attr, (min_val, max_val) in self._range_values.items():
                attrs[attr] = random.randint(min_val, max_val)
            
            # Callable values (may depend on other attributes)
            for attr, func in self._callable_values.items():
                attrs[attr] = func(**attrs)
            
            # Template values (simplified - would need file loading in real impl)
            for attr, template in self._template_values.items():
                attrs[attr] = f"[template: {template}]"
            
            instance = self.model_class(**attrs)
            if seed is not None:
                if instance._metadata:
                    instance._metadata.seed = seed
            results.append(instance)
        
        return results[0] if n == 1 else results
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any], model_class: Type[BaseAttributeModel]) -> "BaseAttributeModelGenerator":
        """Create generator from dictionary (placeholder)."""
        return cls(model_class)


# Import config here to avoid circular imports
from .config import config