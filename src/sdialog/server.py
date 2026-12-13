"""
SDialog Server Module

Provides a FastAPI-based server with OpenAI and Ollama compatible endpoints
for serving SDialog agents.
"""

import json
import asyncio
from typing import Dict, List, Optional, Any, AsyncGenerator
from threading import Lock
from contextlib import asynccontextmanager

try:
    from fastapi import FastAPI, HTTPException, Request
    from fastapi.responses import StreamingResponse
    from pydantic import BaseModel, Field
    FASTAPI_AVAILABLE = True
except ImportError:
    FASTAPI_AVAILABLE = False
    FastAPI = None
    HTTPException = None
    StreamingResponse = None
    BaseModel = object
    Field = lambda *args, **kwargs: None
    Request = None

from sdialog import Event
from sdialog.agents import Agent
from sdialog.personas import Persona


class ChatMessage(BaseModel):
    """Chat message model compatible with OpenAI/Ollama format."""
    role: str
    content: str
    name: Optional[str] = None


class ChatCompletionRequest(BaseModel):
    """OpenAI-compatible chat completion request."""
    model: str
    messages: List[ChatMessage]
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    stream: bool = False
    top_p: Optional[float] = None
    frequency_penalty: Optional[float] = None
    presence_penalty: Optional[float] = None


class OllamaChatRequest(BaseModel):
    """Ollama-compatible chat request."""
    model: str
    messages: List[ChatMessage]
    stream: bool = True
    options: Optional[Dict[str, Any]] = None


class Server:
    """
    FastAPI server for SDialog agents with OpenAI and Ollama compatible endpoints.
    
    Class attributes:
        _agents: Dictionary mapping model names to Agent instances
        _agent_locks: Dictionary mapping model names to threading.Lock for concurrency
        _app: FastAPI application instance
        _debug: Debug mode flag
    """
    
    _agents: Dict[str, Agent] = {}
    _agent_locks: Dict[str, Lock] = {}
    _app: Optional[FastAPI] = None
    _debug: bool = False
    
    @classmethod
    def _create_app(cls) -> FastAPI:
        """Create and configure the FastAPI application."""
        if not FASTAPI_AVAILABLE:
            raise RuntimeError("FastAPI is not installed. Install with: pip install fastapi uvicorn")
        
        @asynccontextmanager
        async def lifespan(app: FastAPI):
            # Startup
            yield
            # Shutdown
            cls._agents.clear()
            cls._agent_locks.clear()
        
        app = FastAPI(
            title="SDialog Assistant Toolkit",
            description="OpenAI and Ollama compatible API for SDialog agents",
            version="0.1.0",
            lifespan=lifespan
        )
        
        @app.get("/health")
        async def health_check():
            """Health check endpoint."""
            return {
                "status": "healthy",
                "agents": list(cls._agents.keys())
            }
        
        @app.get("/v1/models")
        async def list_models_openai():
            """OpenAI-compatible models endpoint."""
            models = []
            for model_name in cls._agents.keys():
                models.append({
                    "id": model_name,
                    "object": "model",
                    "created": 0,
                    "owned_by": "sdialog"
                })
            return {
                "object": "list",
                "data": models
            }
        
        @app.get("/api/tags")
        async def list_models_ollama():
            """Ollama-compatible models endpoint."""
            models = []
            for model_name in cls._agents.keys():
                models.append({
                    "name": model_name,
                    "model": model_name,
                    "modified_at": "2024-01-01T00:00:00Z",
                    "size": 0,
                    "digest": "",
                    "details": {
                        "format": "sdialog",
                        "family": "sdialog",
                        "families": ["sdialog"],
                        "parameter_size": "0B",
                        "quantization_level": "none"
                    }
                })
            return {"models": models}
        
        @app.get("/api/version")
        async def ollama_version():
            """Ollama version endpoint."""
            return {"version": "sdialog-0.1.0"}
        
        @app.post("/api/show")
        async def ollama_show_model(request: Request):
            """Ollama show model endpoint."""
            body = await request.json()
            model_name = body.get("name", "")
            
            if model_name not in cls._agents:
                raise HTTPException(status_code=400, detail=f"Model '{model_name}' not found")
            
            return {
                "license": "MIT",
                "modelfile": f"FROM {model_name}\n# SDialog agent",
                "parameters": "",
                "template": "",
                "details": {
                    "format": "sdialog",
                    "family": "sdialog",
                    "families": ["sdialog"],
                    "parameter_size": "0B",
                    "quantization_level": "none"
                }
            }
        
        @app.post("/v1/chat/completions")
        async def chat_completions(request: ChatCompletionRequest):
            """OpenAI-compatible chat completions endpoint."""
            model_name = request.model
            
            if model_name not in cls._agents:
                raise HTTPException(status_code=404, detail=f"Model '{model_name}' not found")
            
            agent = cls._agents[model_name]
            lock = cls._agent_locks[model_name]
            
            # Extract user messages (ignore system messages for agent call)
            user_messages = [msg for msg in request.messages if msg.role == "user"]
            
            # Check if we should reset agent for new conversation
            cls._maybe_reset_agent_for_request(agent, request.messages)
            
            # Get the last user message
            if not user_messages:
                # No user messages, return empty response
                return {
                    "id": "chatcmpl-empty",
                    "object": "chat.completion",
                    "created": 0,
                    "model": model_name,
                    "choices": [{
                        "index": 0,
                        "message": {"role": "assistant", "content": ""},
                        "finish_reason": "stop"
                    }],
                    "usage": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0}
                }
            
            last_user_message = user_messages[-1].content
            
            # Check for Open WebUI task messages (should be ignored)
            if last_user_message.startswith("### Task:"):
                return {
                    "id": "chatcmpl-task",
                    "object": "chat.completion",
                    "created": 0,
                    "model": model_name,
                    "choices": [{
                        "index": 0,
                        "message": {"role": "assistant", "content": ""},
                        "finish_reason": "stop"
                    }],
                    "usage": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0}
                }
            
            if request.stream:
                return StreamingResponse(
                    cls._stream_response(request),
                    media_type="text/event-stream"
                )
            
            # Non-streaming response
            with lock:
                reply = agent(last_user_message, return_tool_errors=cls._debug)
            
            return {
                "id": "chatcmpl-sdialog",
                "object": "chat.completion",
                "created": 0,
                "model": model_name,
                "choices": [{
                    "index": 0,
                    "message": {"role": "assistant", "content": reply},
                    "finish_reason": "stop"
                }],
                "usage": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0}
            }
        
        @app.post("/api/chat")
        async def ollama_chat(request: OllamaChatRequest):
            """Ollama-compatible chat endpoint."""
            model_name = request.model
            
            if model_name not in cls._agents:
                raise HTTPException(status_code=404, detail=f"Model '{model_name}' not found")
            
            agent = cls._agents[model_name]
            lock = cls._agent_locks[model_name]
            
            # Extract user messages
            user_messages = [msg for msg in request.messages if msg.role == "user"]
            
            # Check if we should reset agent for new conversation
            cls._maybe_reset_agent_for_request(agent, request.messages)
            
            if not user_messages:
                if request.stream:
                    async def empty_stream():
                        yield json.dumps({
                            "model": model_name,
                            "created_at": "2024-01-01T00:00:00Z",
                            "message": {"role": "assistant", "content": ""},
                            "done": True
                        }) + "\n"
                    return StreamingResponse(empty_stream(), media_type="application/x-ndjson")
                else:
                    return {
                        "model": model_name,
                        "created_at": "2024-01-01T00:00:00Z",
                        "message": {"role": "assistant", "content": ""},
                        "done": True
                    }
            
            last_user_message = user_messages[-1].content
            
            # Check for Open WebUI task messages
            if last_user_message.startswith("### Task:"):
                if request.stream:
                    async def task_stream():
                        yield json.dumps({
                            "model": model_name,
                            "created_at": "2024-01-01T00:00:00Z",
                            "message": {"role": "assistant", "content": ""},
                            "done": True
                        }) + "\n"
                    return StreamingResponse(task_stream(), media_type="application/x-ndjson")
                else:
                    return {
                        "model": model_name,
                        "created_at": "2024-01-01T00:00:00Z",
                        "message": {"role": "assistant", "content": ""},
                        "done": True
                    }
            
            if request.stream:
                return StreamingResponse(
                    cls._stream_ollama_response(request),
                    media_type="application/x-ndjson"
                )
            
            # Non-streaming response
            with lock:
                reply = agent(last_user_message, return_tool_errors=cls._debug)
            
            return {
                "model": model_name,
                "created_at": "2024-01-01T00:00:00Z",
                "message": {"role": "assistant", "content": reply},
                "done": True
            }
        
        cls._app = app
        return app
    
    @classmethod
    def add_agent(cls, agent: Agent, model_name: str) -> None:
        """Add an agent to the server."""
        if not FASTAPI_AVAILABLE:
            raise RuntimeError("FastAPI is not installed")
        
        # Ensure model name has a tag
        if ":" not in model_name:
            model_name = f"{model_name}:latest"
        
        cls._agents[model_name] = agent
        cls._agent_locks[model_name] = Lock()
        
        # Create app if not exists
        if cls._app is None:
            cls._create_app()
    
    @classmethod
    def remove_agent(cls, model_name: str) -> None:
        """Remove an agent from the server."""
        if model_name in cls._agents:
            del cls._agents[model_name]
        if model_name in cls._agent_locks:
            del cls._agent_locks[model_name]
    
    @classmethod
    def list_agents(cls) -> List[str]:
        """List all registered agent model names."""
        return list(cls._agents.keys())
    
    @classmethod
    def reset_agent(cls, model_name: str) -> None:
        """Reset an agent's state."""
        if model_name not in cls._agents:
            raise ValueError(f"Agent '{model_name}' not found")
        
        agent = cls._agents[model_name]
        agent.reset()
    
    @classmethod
    def _setup_agents(cls, agent: Agent, debug: bool = False) -> None:
        """Setup agents for testing with debug mode."""
        cls._debug = debug
        cls.add_agent(agent, "test-agent:latest")
    
    @classmethod
    async def _stream_response(cls, request: ChatCompletionRequest) -> AsyncGenerator[str, None]:
        """Generate streaming response for OpenAI-compatible endpoint."""
        model_name = request.model
        
        if model_name not in cls._agents:
            error_chunk = {
                "error": f"Model '{model_name}' not found"
            }
            yield f"data: {json.dumps(error_chunk)}\n\n"
            return
        
        agent = cls._agents[model_name]
        lock = cls._agent_locks[model_name]
        
        # Extract user messages
        user_messages = [msg for msg in request.messages if msg.role == "user"]
        
        if not user_messages:
            # Empty response
            chunk = {
                "id": "chatcmpl-empty",
                "object": "chat.completion.chunk",
                "created": 0,
                "model": model_name,
                "choices": [{
                    "index": 0,
                    "delta": {},
                    "finish_reason": "stop"
                }]
            }
            yield f"data: {json.dumps(chunk)}\n\n"
            return
        
        last_user_message = user_messages[-1].content
        
        # Check for Open WebUI task messages
        if last_user_message.startswith("### Task:"):
            chunk = {
                "id": "chatcmpl-task",
                "object": "chat.completion.chunk",
                "created": 0,
                "model": model_name,
                "choices": [{
                    "index": 0,
                    "delta": {},
                    "finish_reason": "stop"
                }]
            }
            yield f"data: {json.dumps(chunk)}\n\n"
            return
        
        # Get response from agent
        with lock:
            reply = agent(last_user_message, return_tool_errors=cls._debug)
        
        # Stream the response in chunks
        chunk_size = 10  # characters per chunk
        for i in range(0, len(reply), chunk_size):
            chunk_text = reply[i:i+chunk_size]
            chunk = {
                "id": "chatcmpl-sdialog",
                "object": "chat.completion.chunk",
                "created": 0,
                "model": model_name,
                "choices": [{
                    "index": 0,
                    "delta": {"content": chunk_text},
                    "finish_reason": None
                }]
            }
            yield f"data: {json.dumps(chunk)}\n\n"
            await asyncio.sleep(0.01)  # Small delay to simulate streaming
        
        # Final chunk
        final_chunk = {
            "id": "chatcmpl-sdialog",
            "object": "chat.completion.chunk",
            "created": 0,
            "model": model_name,
            "choices": [{
                "index": 0,
                "delta": {},
                "finish_reason": "stop"
            }]
        }
        yield f"data: {json.dumps(final_chunk)}\n\n"
    
    @classmethod
    async def _stream_ollama_response(cls, request: OllamaChatRequest) -> AsyncGenerator[str, None]:
        """Generate streaming response for Ollama-compatible endpoint."""
        model_name = request.model
        
        if model_name not in cls._agents:
            error_chunk = {
                "error": f"Model '{model_name}' not found"
            }
            yield json.dumps(error_chunk) + "\n"
            return
        
        agent = cls._agents[model_name]
        lock = cls._agent_locks[model_name]
        
        # Extract user messages
        user_messages = [msg for msg in request.messages if msg.role == "user"]
        
        if not user_messages:
            yield json.dumps({
                "model": model_name,
                "created_at": "2024-01-01T00:00:00Z",
                "message": {"role": "assistant", "content": ""},
                "done": True
            }) + "\n"
            return
        
        last_user_message = user_messages[-1].content
        
        # Check for Open WebUI task messages
        if last_user_message.startswith("### Task:"):
            yield json.dumps({
                "model": model_name,
                "created_at": "2024-01-01T00:00:00Z",
                "message": {"role": "assistant", "content": ""},
                "done": True
            }) + "\n"
            return
        
        # Get response from agent
        with lock:
            reply = agent(last_user_message, return_tool_errors=cls._debug)
        
        # Stream the response in chunks
        chunk_size = 10
        for i in range(0, len(reply), chunk_size):
            chunk_text = reply[i:i+chunk_size]
            yield json.dumps({
                "model": model_name,
                "created_at": "2024-01-01T00:00:00Z",
                "message": {"role": "assistant", "content": chunk_text},
                "done": False
            }) + "\n"
            await asyncio.sleep(0.01)
        
        # Final chunk
        yield json.dumps({
            "model": model_name,
            "created_at": "2024-01-01T00:00:00Z",
            "message": {"role": "assistant", "content": ""},
            "done": True
        }) + "\n"
    
    @classmethod
    def _maybe_reset_agent_for_request(cls, agent: Agent, request_messages: List[ChatMessage]) -> None:
        """
        Check if agent should be reset for a new conversation.
        
        Resets if the conversation history doesn't match the agent's memory.
        """
        # Extract user/assistant messages from request
        request_conversation = []
        for msg in request_messages:
            if msg.role in ("user", "assistant"):
                request_conversation.append((msg.role, msg.content))
        
        # If agent has no memory, no need to reset
        if not agent.memory:
            return
        
        # Compare agent memory with request conversation
        # Agent memory stores tuples of (role, content) or similar
        agent_conversation = []
        for item in agent.memory:
            if hasattr(item, 'content') and hasattr(item, '__class__'):
                class_name = item.__class__.__name__
                if class_name == "HumanMessage":
                    agent_conversation.append(("user", item.content))
                elif class_name == "AIMessage":
                    agent_conversation.append(("assistant", item.content))
        
        # Check if request conversation is a continuation of agent memory
        if len(request_conversation) >= len(agent_conversation):
            # Check if the prefix matches
            matches = True
            for i, (req_role, req_content) in enumerate(request_conversation[:len(agent_conversation)]):
                agent_role, agent_content = agent_conversation[i]
                if req_role != agent_role or req_content != agent_content:
                    matches = False
                    break
            
            if not matches:
                # Conversation doesn't match, reset agent
                agent.reset()
        else:
            # Request is shorter than memory, reset agent
            agent.reset()
    
    @classmethod
    def get_app(cls) -> FastAPI:
        """Get the FastAPI application instance."""
        if cls._app is None:
            cls._create_app()
        return cls._app
    
    @classmethod
    def run(cls, host: str = "0.0.0.0", port: int = 8000, **kwargs) -> None:
        """Run the server with uvicorn."""
        if not FASTAPI_AVAILABLE:
            raise RuntimeError("FastAPI is not installed")
        
        import uvicorn
        app = cls.get_app()
        uvicorn.run(app, host=host, port=port, **kwargs)


# For backward compatibility and direct imports
if FASTAPI_AVAILABLE:
    __all__ = [
        "Server",
        "ChatMessage",
        "ChatCompletionRequest",
        "OllamaChatRequest"
    ]
else:
    __all__ = ["Server"]