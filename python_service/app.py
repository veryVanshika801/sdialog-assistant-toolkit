"""FastAPI integration service exposing SDialog Studio operations over HTTP."""
from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from adapters.sdialog_adapter import SDialogAdapter, SDialogUnavailableError, probe_sdialog
from config import settings
from schemas.agent import AgentCreate, AgentUpdate
from schemas.evaluation import EvaluationRequest
from schemas.persona import PersonaCreate, PersonaUpdate
from schemas.simulation import SimulationRequest
from services.agent_service import AgentService
from services.dialogue_service import DialogueService
from services.evaluation_service import EvaluationService
from services.persona_service import PersonaService
from services.simulation_service import SimulationService
from storage.conversation_store import ConversationStore
from storage.database import init_database
from storage.evaluation_store import EvaluationStore

init_database()

persona_service = PersonaService()
agent_service = AgentService()
conversation_store = ConversationStore()
evaluation_store = EvaluationStore()
dialogue_service = DialogueService(conversation_store)
sdialog_adapter = SDialogAdapter()
simulation_service = SimulationService(
    agent_service=agent_service,
    persona_service=persona_service,
    conversation_store=conversation_store,
    sdialog_adapter=sdialog_adapter,
)
evaluation_service = EvaluationService(
    conversation_store=conversation_store,
    evaluation_store=evaluation_store,
    sdialog_adapter=sdialog_adapter,
)

app = FastAPI(title="SDialog Studio Python Service", version="0.8.3")
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "sdialog-studio-python",
        "demo_mode": settings.demo_mode,
        "sdialog": probe_sdialog(),
    }


@app.get("/personas")
def list_personas():
    return persona_service.list_all()


@app.post("/personas", status_code=201)
def create_persona(payload: PersonaCreate):
    return persona_service.create(payload.model_dump())


@app.put("/personas/{persona_id}")
def update_persona(persona_id: str, payload: PersonaUpdate):
    updated = persona_service.update(persona_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Persona not found")
    return updated


@app.delete("/personas/{persona_id}")
def delete_persona(persona_id: str):
    if not persona_service.delete(persona_id):
        raise HTTPException(status_code=404, detail="Persona not found")
    return {"deleted": True, "id": persona_id}


@app.get("/agents")
def list_agents():
    return agent_service.list_all()


@app.post("/agents", status_code=201)
def create_agent(payload: AgentCreate):
    return agent_service.create(payload.model_dump())


@app.put("/agents/{agent_id}")
def update_agent(agent_id: str, payload: AgentUpdate):
    updated = agent_service.update(agent_id, payload.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Agent not found")
    return updated


@app.delete("/agents/{agent_id}")
def delete_agent(agent_id: str):
    if not agent_service.delete(agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"deleted": True, "id": agent_id}


@app.get("/simulations")
def list_simulations():
    return simulation_service.list_simulations()


@app.post("/simulations", status_code=201)
def run_simulation(payload: SimulationRequest):
    try:
        return simulation_service.run(payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except SDialogUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.get("/conversations")
def list_conversations():
    return dialogue_service.list_conversations()


@app.get("/conversations/{conv_id}")
def get_conversation(conv_id: str):
    conv = dialogue_service.get_conversation(conv_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@app.delete("/conversations/{conv_id}")
def delete_conversation(conv_id: str):
    if not dialogue_service.delete_conversation(conv_id):
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"deleted": True, "id": conv_id}


@app.get("/conversations/{conv_id}/export")
def export_conversation(conv_id: str, format: str = "json"):
    if format == "txt":
        data = dialogue_service.export_text(conv_id)
        if data is None:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return PlainTextResponse(data, media_type="text/plain")
    data = dialogue_service.export_json(conv_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return PlainTextResponse(data, media_type="application/json")


@app.get("/evaluations")
def list_evaluations(conversation_id: str | None = None):
    return evaluation_service.list_results(conversation_id=conversation_id)


@app.post("/evaluations", status_code=201)
def run_evaluation(payload: EvaluationRequest):
    try:
        return evaluation_service.evaluate(
            conversation_id=payload.conversation_id,
            metrics=payload.metrics,
            expected_tools=payload.expected_tools,
            judge_question=payload.judge_question,
            mode=payload.mode,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except SDialogUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
