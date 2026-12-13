"""
Agent module for SDialog.

This module provides the Agent class for creating conversational agents
with personas, orchestrators, and tools.
"""

from typing import Any, Callable, List, Optional, Union
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langchain_core.tools import BaseTool

from sdialog.base import BaseModel
from sdialog.personas import Persona
from sdialog.orchestrators import BaseOrchestrator
from sdialog.generators import LLMDialogOutput, Turn
from .dialog import Dialog, Context, Event
from sdialog.util import get_llm


class Agent(BaseModel):
    """
    An agent that can participate in dialogues.
    
    An agent has a persona, a language model, and can be controlled by orchestrators.
    It maintains memory of the conversation and can use tools.
    """
    
    def __init__(
        self,
        persona: Optional[Persona] = None,
        name: str = "Agent",
        model: Optional[Any] = None,
        orchestrators: Optional[List[BaseOrchestrator]] = None,
        tools: Optional[List[BaseTool]] = None,
        postprocess_fn: Optional[Callable[[str], str]] = None,
        example_dialogs: Optional[List[Dialog]] = None,
        context: Optional[Context] = None,
        response_details: str = "",
        first_utterances: str = "",
        **kwargs
    ):
        super().__init__(**kwargs)
        self.persona = persona or Persona(name=name)
        self.name = name
        self._model = model
        self._orchestrators = orchestrators or []
        self._tools = {tool.name: tool for tool in (tools or [])}
        self.postprocess_fn = postprocess_fn
        self.example_dialogs = example_dialogs or []
        self._context = context
        self.response_details = response_details
        self._first_utterances = first_utterances
        self.memory: List[BaseMessage] = []
        if self.example_dialogs:
            examples = "\\n\\n".join(dialog.to_prompt_string() for dialog in self.example_dialogs)
            self.memory.append(SystemMessage(content=f"Example dialogues:\\n{examples}"))
        self.llm = None
        self._seed = None
        self._debug = False
        
        # Initialize LLM if model provided
        if self._model is not None:
            self.llm = get_llm(self._model) if isinstance(self._model, str) else self._model
    
    def get_name(self) -> str:
        """Get the agent's name."""
        return self.name
    
    def prompt(self) -> str:
        """Generate the system prompt for this agent."""
        prompt_parts = []
        
        # Add persona information
        if self.persona:
            prompt_parts.append(f"Role: {self.persona.get_role_description()}")
            prompt_parts.append(f"Persona details: {self.persona.to_prompt_string()}")
        
        # Add response details
        if self.response_details:
            prompt_parts.append(f"Response style: {self.response_details}")
        
        # Add context
        if self._context:
            prompt_parts.append(f"Context: {self._context.to_prompt_string()}")
        
        # Add example dialogs
        if self.example_dialogs:
            examples = "\n".join([d.to_prompt_string() for d in self.example_dialogs])
            prompt_parts.append(f"Example dialogues:\n{examples}")
        
        return "\n\n".join(prompt_parts)
    
    def set_first_utterances(self, utterances: str) -> None:
        """Set the first utterances for this agent."""
        self._first_utterances = utterances
    
    def clear_orchestrators(self) -> None:
        """Clear all orchestrators."""
        self._orchestrators = []
    
    def add_orchestrator(self, orchestrator: BaseOrchestrator) -> None:
        """Add an orchestrator."""
        self._orchestrators.append(orchestrator)
    
    def reset(self, seed: Optional[int] = None) -> None:
        """Reset the agent's memory and state."""
        self.memory = []
        self._seed = seed
        if self.llm and hasattr(self.llm, 'seed'):
            self.llm.seed = seed
    
    def _get_instructions(self, dialog: List[Turn], utterance: str) -> str:
        """Get instructions from all orchestrators."""
        instructions = []
        for orch in self._orchestrators:
            instr = orch.instruct(dialog, utterance)
            if instr:
                instructions.append(instr)
        return "\n".join(instructions)
    
    def _get_llm_response(
        self, 
        messages: List[BaseMessage], 
        return_tool_errors: bool = False
    ) -> tuple:
        """Get response from LLM, handling tool calls."""
        if not self.llm:
            raise ValueError("No LLM configured for this agent")
        
        events = []
        response = self.llm.invoke(messages)
        
        # Handle tool calls if present
        if hasattr(response, 'tool_calls') and response.tool_calls:
            tool_results = []
            for tool_call in response.tool_calls:
                tool_name = tool_call.get('name')
                tool_args = tool_call.get('args', {})
                tool_id = tool_call.get('id')
                
                if tool_name in self._tools:
                    try:
                        tool = self._tools[tool_name]
                        result = tool.invoke(tool_args)
                        tool_results.append({
                            "tool_call_id": tool_id,
                            "output": str(result)
                        })
                        events.append(Event(
                            agent=self.name,
                            action="tool",
                            actionLabel="output",
                            content=str(result)
                        ))
                    except Exception as e:
                        if return_tool_errors:
                            tool_results.append({
                                "tool_call_id": tool_id,
                                "output": f"{type(e).__name__}: {str(e)}"
                            })
                            events.append(Event(
                                agent=self.name,
                                action="tool",
                                actionLabel="error",
                                content=str(e)
                            ))
                        else:
                            raise
                else:
                    tool_results.append({
                        "tool_call_id": tool_id,
                        "output": f"Error: Tool {tool_name} not found"
                    })
            
            # Add tool results to messages and get final response
            from langchain_core.messages import ToolMessage
            for tr in tool_results:
                messages.append(ToolMessage(
                    content=tr["output"],
                    tool_call_id=tr["tool_call_id"]
                ))
            
            response = self.llm.invoke(messages)
        
        return response, events
    
    def __call__(
        self, 
        message: str, 
        return_events: bool = False,
        return_tool_errors: bool = False
    ) -> Union[str, List[Event]]:
        """Process a message and return a response."""
        # Add user message to memory
        self.memory.append(HumanMessage(content=message))
        
        # Prepare messages for LLM
        messages = [SystemMessage(content=self.prompt())] + self.memory
        
        # Get LLM response
        response, events = self._get_llm_response(messages, return_tool_errors)
        
        # Extract content
        content = response.content if hasattr(response, 'content') else str(response)
        
        # Apply postprocessing
        if self.postprocess_fn:
            content = self.postprocess_fn(content)
        
        # Add to memory
        self.memory.append(AIMessage(content=content))
        
        # Add utterance event
        events.append(Event(
            agent=self.name,
            action="utter",
            content=content
        ))
        
        if return_events:
            return events
        return content
    
    def talk_with(
        self,
        other: 'Agent',
        max_turns: int = 10,
        keep_bar: bool = True,
        context: Optional[Context] = None
    ) -> Dialog:
        """Run a two-agent conversation, alternating turns."""
        if max_turns < 1:
            raise ValueError("max_turns must be at least 1")

        active_context = context or self._context or other._context
        if active_context is not None:
            self._context = active_context
            other._context = active_context

        dialog = Dialog(
            context=active_context,
            personas={
                self.name: {"name": self.persona.name},
                other.name: {"name": other.persona.name},
            },
        )
        current = self
        previous_text = "Start the conversation naturally."
        for turn_index in range(max_turns):
            reply = current(previous_text)
            dialog.add_turn(current.name, str(reply))
            previous_text = str(reply)
            current = other if current is self else self
        return dialog

    def dialog_with(
        self, 
        other: 'Agent', 
        max_turns: int = 10, 
        keep_bar: bool = True,
        context: Optional[Context] = None
    ) -> Dialog:
        """Alias for talk_with."""
        return self.talk_with(other, max_turns, keep_bar, context)