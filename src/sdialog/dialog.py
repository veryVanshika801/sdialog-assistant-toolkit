"""
SDialog Core Data Structures

Provides the fundamental data structures for dialogues, turns, events, instructions, and contexts.
"""

import json
import csv
import os
from typing import List, Optional, Union, Any, Dict
from pathlib import Path
from dataclasses import dataclass, field, asdict
from datetime import datetime


@dataclass
class Turn:
    """Represents a single turn in a dialogue."""
    speaker: str
    text: str
    metadata: Dict[str, Any] = field(default_factory=dict)
    
    def __str__(self) -> str:
        return f"{self.speaker}: {self.text}"
    
    def __repr__(self) -> str:
        return f"Turn(speaker={self.speaker!r}, text={self.text!r})"


@dataclass
class Event:
    """Represents an event in a dialogue (utterance, action, etc.)."""
    agent: str
    action: str
    content: str
    timestamp: Union[int, float] = field(default_factory=lambda: datetime.now().timestamp())
    actionLabel: str = ""
    metadata: Dict[str, Any] = field(default_factory=dict)
    
    def __str__(self) -> str:
        return f"[{self.timestamp}] {self.agent} {self.action}: {self.content}"
    
    def __repr__(self) -> str:
        return f"Event(agent={self.agent!r}, action={self.action!r}, content={self.content!r}, timestamp={self.timestamp})"


@dataclass
class Instruction:
    """Represents an instruction with associated events."""
    text: str
    events: Union[Event, List[Event], None] = None
    
    def __post_init__(self):
        if self.events is None:
            self.events = []
        elif isinstance(self.events, Event):
            self.events = [self.events]
    
    def __str__(self) -> str:
        return f"Instruction: {self.text}"
    
    def __repr__(self) -> str:
        return f"Instruction(text={self.text!r}, events={self.events!r})"


@dataclass
class Context:
    """Represents the context for a dialogue."""
    location: str = ""
    goals: List[str] = field(default_factory=list)
    constraints: str = ""
    topics: List[str] = field(default_factory=list)
    notes: str = ""
    metadata: Dict[str, Any] = field(default_factory=dict)
    
    def description(self) -> str:
        """Generate a text description of the context."""
        parts = []
        if self.location:
            parts.append(f"Location: {self.location}")
        if self.goals:
            parts.append(f"Goals: {', '.join(self.goals)}")
        if self.constraints:
            parts.append(f"Constraints: {self.constraints}")
        if self.topics:
            parts.append(f"Topics: {', '.join(self.topics)}")
        if self.notes:
            parts.append(f"Notes: {self.notes}")
        return "\n".join(parts)
    
    def __str__(self) -> str:
        return self.description()
    
    def print(self) -> None:
        """Print the context description."""
        print(self.description())


def _get_dynamic_version() -> str:
    """Get the dynamic version string."""
    from .util import get_version
    return get_version()


class Dialog:
    """
    Represents a complete dialogue with turns, events, and metadata.
    
    Supports serialization to/from JSON, CSV, and text formats.
    """
    
    def __init__(
        self,
        turns: Optional[List[Turn]] = None,
        events: Optional[List[Event]] = None,
        instructions: Optional[List[Instruction]] = None,
        context: Optional[Context] = None,
        metadata: Optional[Dict[str, Any]] = None,
        version: Optional[str] = None,
        personas: Optional[Dict[str, Any]] = None,
        dialogue_details: str = ""
    ):
        self.turns = turns or []
        self.events = events or []
        self.instructions = instructions or []
        self.context = context or Context()
        self.metadata = metadata or {}
        self.version = version or _get_dynamic_version()
        self.personas = personas or {}
        self.dialogue_details = dialogue_details
    
    def __len__(self) -> int:
        return len(self.turns)
    
    def __getitem__(self, index: int) -> Turn:
        return self.turns[index]
    
    def __iter__(self):
        return iter(self.turns)
    
    def __str__(self) -> str:
        return self.description()
    
    def __repr__(self) -> str:
        return f"Dialog(turns={len(self.turns)}, events={len(self.events)}, version={self.version!r})"
    
    def add_turn(self, speaker: str, text: str, metadata: Optional[Dict[str, Any]] = None) -> Turn:
        """Add a turn to the dialogue."""
        turn = Turn(speaker=speaker, text=text, metadata=metadata or {})
        self.turns.append(turn)
        return turn
    
    def add_event(self, agent: str, action: str, content: str, timestamp: Union[int, float], metadata: Optional[Dict[str, Any]] = None) -> Event:
        """Add an event to the dialogue."""
        event = Event(agent=agent, action=action, content=content, timestamp=timestamp, metadata=metadata or {})
        self.events.append(event)
        return event
    
    def add_instruction(self, text: str, events: Optional[Union[Event, List[Event]]] = None) -> Instruction:
        """Add an instruction to the dialogue."""
        instruction = Instruction(text=text, events=events)
        self.instructions.append(instruction)
        return instruction
    
    def to_prompt_string(self) -> str:
        return self.description()

    def description(self, max_turns: Optional[int] = None) -> str:
        """Generate a text description of the dialogue."""
        turns = self.turns[-max_turns:] if max_turns else self.turns
        return "\n".join(f"{turn.speaker}: {turn.text}" for turn in turns)
    
    def print(self) -> None:
        """Print the dialogue in a formatted way."""
        print("=" * 50)
        print("Dialogue Begins")
        print("=" * 50)
        for turn in self.turns:
            print(f"{turn.speaker}: {turn.text}")
        print("=" * 50)
        print("Dialogue Ends")
        print("=" * 50)
    
    def length(self, unit: str = "turns") -> int:
        """
        Get the length of the dialogue in various units.
        
        Args:
            unit: One of "turns", "words", "minutes"
            
        Returns:
            Length in the specified unit
        """
        if unit == "turns":
            return len(self.turns)
        elif unit == "words":
            return sum(len(turn.text.split()) for turn in self.turns)
        elif unit == "minutes":
            words = self.length("words")
            # Assume 150 words per minute speaking rate
            minutes = words / 150
            return max(1, round(minutes))
        else:
            raise ValueError(f"Unknown unit: {unit}. Use 'turns', 'words', or 'minutes'")
    
    def json(self) -> Dict[str, Any]:
        """Convert the dialogue to a JSON-serializable dictionary."""
        return {
            "version": self.version,
            "turns": [asdict(turn) for turn in self.turns],
            "events": [asdict(event) for event in self.events],
            "instructions": [
                {"text": instr.text, "events": [asdict(e) for e in instr.events]} 
                for instr in self.instructions
            ],
            "context": asdict(self.context),
            "metadata": self.metadata,
            "personas": self.personas,
            "dialogue_details": self.dialogue_details
        }
    
    def to_json(self, indent: int = 2) -> str:
        """Convert the dialogue to a JSON string."""
        return json.dumps(self.json(), indent=indent)
    
    def to_file(self, path: Union[str, Path], **kwargs) -> None:
        """
        Save the dialogue to a file.
        
        Supports .json, .txt, and .csv formats based on file extension.
        """
        path = Path(path)
        suffix = path.suffix.lower()
        
        if suffix == ".json":
            self._to_json_file(path, **kwargs)
        elif suffix == ".txt":
            self._to_text_file(path, **kwargs)
        elif suffix == ".csv":
            self._to_csv_file(path, **kwargs)
        else:
            # Default to JSON
            self._to_json_file(path, **kwargs)
    
    def _to_json_file(self, path: Path, **kwargs) -> None:
        """Save as JSON file."""
        indent = kwargs.get("indent", 2)
        path.write_text(self.to_json(indent=indent))
    
    def _to_text_file(self, path: Path, **kwargs) -> None:
        """Save as text file."""
        max_turns = kwargs.get("max_turns")
        path.write_text(self.description(max_turns=max_turns))
    
    def _to_csv_file(self, path: Path, **kwargs) -> None:
        """Save as CSV file."""
        speaker_col = kwargs.get("csv_speaker_col", "speaker")
        text_col = kwargs.get("csv_text_col", "text")
        
        with open(path, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow([speaker_col, text_col])
            for turn in self.turns:
                writer.writerow([turn.speaker, turn.text])
    
    # Aliases for save/load
    save = to_file
    
    @classmethod
    def from_file(cls, path: Union[str, Path], **kwargs) -> Union["Dialog", List["Dialog"]]:
        """
        Load a dialogue from a file.
        
        Supports .json, .txt, and .csv formats.
        If path is a directory, loads all matching files.
        """
        path = Path(path)
        
        if path.is_dir():
            return cls.load_folder(path, **kwargs)
        
        suffix = path.suffix.lower()
        
        if suffix == ".json":
            return cls._from_json_file(path, **kwargs)
        elif suffix == ".csv":
            return cls._from_csv_file(path, **kwargs)
        elif suffix == ".txt":
            return cls._from_text_file(path, **kwargs)
        else:
            # Try JSON first, then CSV, then text
            try:
                return cls._from_json_file(path, **kwargs)
            except (json.JSONDecodeError, ValueError):
                try:
                    return cls._from_csv_file(path, **kwargs)
                except Exception:
                    return cls._from_text_file(path, **kwargs)
    
    @classmethod
    def _from_json_file(cls, path: Path, **kwargs) -> "Dialog":
        """Load from JSON file."""
        data = json.loads(path.read_text())
        return cls._from_dict(data)
    
    @classmethod
    def _from_dict(cls, data: Dict[str, Any]) -> "Dialog":
        """Create Dialog from dictionary."""
        turns = [Turn(**t) for t in data.get("turns", [])]
        events = [Event(**e) for e in data.get("events", [])]
        instructions = []
        for instr_data in data.get("instructions", []):
            events = [Event(**e) for e in instr_data.get("events", [])]
            instructions.append(Instruction(text=instr_data["text"], events=events))
        context = Context(**data.get("context", {}))
        metadata = data.get("metadata", {})
        version = data.get("version")
        
        return cls(
            turns=turns,
            events=events,
            instructions=instructions,
            context=context,
            metadata=metadata,
            version=version
        )
    
    @classmethod
    def _from_csv_file(cls, path: Path, **kwargs) -> "Dialog":
        """Load from CSV file."""
        csv_speaker_col = kwargs.get("csv_speaker_col", "speaker")
        csv_text_col = kwargs.get("csv_text_col", "text")
        
        turns = []
        with open(path, "r", encoding="utf-8") as f:
            reader = csv.reader(f)
            rows = list(reader)
        
        if not rows:
            return cls()
        
        # Check if first row is header
        has_header = isinstance(csv_speaker_col, str) and isinstance(csv_text_col, str)
        
        if has_header:
            header = rows[0]
            try:
                speaker_idx = header.index(csv_speaker_col)
                text_idx = header.index(csv_text_col)
            except ValueError:
                # Fallback to first two columns
                speaker_idx, text_idx = 0, 1
            data_rows = rows[1:]
        else:
            # Use column indices directly
            speaker_idx = csv_speaker_col if isinstance(csv_speaker_col, int) else 0
            text_idx = csv_text_col if isinstance(csv_text_col, int) else 1
            data_rows = rows
        
        for row in data_rows:
            if len(row) > max(speaker_idx, text_idx):
                turns.append(Turn(speaker=row[speaker_idx], text=row[text_idx]))
        
        return cls(turns=turns)
    
    @classmethod
    def _from_text_file(cls, path: Path, **kwargs) -> "Dialog":
        """Load from text file (simple format: Speaker: Text)."""
        turns = []
        content = path.read_text()
        
        for line in content.strip().split("\n"):
            line = line.strip()
            if not line:
                continue
            # Try to parse as "Speaker: Text"
            if ": " in line:
                speaker, text = line.split(": ", 1)
                turns.append(Turn(speaker=speaker, text=text))
            else:
                # Just treat as a turn with unknown speaker
                turns.append(Turn(speaker="Unknown", text=line))
        
        return cls(turns=turns)
    
    @classmethod
    def load_folder(cls, path: Union[str, Path], type: str = "json", **kwargs) -> List["Dialog"]:
        """Load all dialogues from a folder."""
        path = Path(path)
        dialogs = []
        
        if type == "json":
            pattern = "*.json"
        elif type == "csv":
            pattern = "*.csv"
        elif type == "txt":
            pattern = "*.txt"
        else:
            pattern = f"*.{type}"
        
        for file_path in sorted(path.glob(pattern)):
            try:
                dialog = cls.from_file(file_path, **kwargs)
                dialogs.append(dialog)
            except Exception as e:
                print(f"Warning: Failed to load {file_path}: {e}")
        
        return dialogs
    
    load_folder = classmethod(load_folder)
    
    @classmethod
    def open(cls, path: Union[str, Path], **kwargs) -> Union["Dialog", List["Dialog"]]:
        """Alias for from_file."""
        return cls.from_file(path, **kwargs)
    
    @classmethod
    def load(cls, path: Union[str, Path], **kwargs) -> Union["Dialog", List["Dialog"]]:
        """Alias for from_file."""
        return cls.from_file(path, **kwargs)
    
    def clone(self) -> "Dialog":
        """Create a deep copy of the dialogue."""
        return Dialog(
            turns=[Turn(**asdict(t)) for t in self.turns],
            events=[Event(**asdict(e)) for e in self.events],
            instructions=[
                Instruction(text=i.text, events=[Event(**asdict(e)) for e in i.events])
                for i in self.instructions
            ],
            context=Context(**asdict(self.context)),
            metadata=dict(self.metadata),
            version=self.version
        )
    
    def rename_speaker(self, old_name: str, new_name: str, case_sensitive: bool = False) -> None:
        """
        Rename a speaker throughout the dialogue.
        
        Args:
            old_name: Current speaker name
            new_name: New speaker name
            case_sensitive: Whether to match case-sensitively
        """
        if case_sensitive:
            # Case-sensitive replacement
            for turn in self.turns:
                if turn.speaker == old_name:
                    turn.speaker = new_name
            for event in self.events:
                if event.agent == old_name:
                    event.agent = new_name
            for instr in self.instructions:
                for event in instr.events:
                    if event.agent == old_name:
                        event.agent = new_name
        else:
            # Case-insensitive replacement
            old_lower = old_name.lower()
            for turn in self.turns:
                if turn.speaker.lower() == old_lower:
                    turn.speaker = new_name
            for event in self.events:
                if event.agent.lower() == old_lower:
                    event.agent = new_name
            for instr in self.instructions:
                for event in instr.events:
                    if event.agent.lower() == old_lower:
                        event.agent = new_name


# For backward compatibility
__all__ = ["Dialog", "Turn", "Event", "Instruction", "Context", "_get_dynamic_version"]