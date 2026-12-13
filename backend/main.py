from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from uuid import uuid4
from dotenv import load_dotenv
import sdialog
from sdialog.agents import Agent
from sdialog.server import Server

load_dotenv()  # reads your .env file (API key)
sdialog.config.llm("google:YOUR_MODEL_NAME")  # copy a current model name from AI Studio

app = FastAPI(title="SDialog Assistant Toolkit")

# Temporary in-memory storage
agents = {}       # saved agent details (name + prompt)
live_agents = {}  # real SDialog Agent objects (they remember the chat)


class AgentCreate(BaseModel):
    name: str
    system_prompt: str


class ChatRequest(BaseModel):
    message: str


@app.get("/")
def home():
    return {"message": "SDialog Assistant Toolkit API is running!"}


@app.post("/agents")
def create_agent(data: AgentCreate):
    agent_id = str(uuid4())

    agent = {
        "id": agent_id,
        "name": data.name,
        "system_prompt": data.system_prompt
    }

    agents[agent_id] = agent

    return agent


@app.get("/agents")
def get_agents():
    return list(agents.values())


@app.get("/agents/{agent_id}")
def get_agent(agent_id: str):
    if agent_id not in agents:
        raise HTTPException(status_code=404, detail="Agent not found")

    return agents[agent_id]


@app.post("/agents/{agent_id}/chat")
def chat(agent_id: str, data: ChatRequest):
    if agent_id not in agents:
        raise HTTPException(status_code=404, detail="Agent not found")

    if agent_id not in live_agents:
        saved = agents[agent_id]
        live_agents[agent_id] = Agent(
            name=saved["name"],
            system_prompt=saved["system_prompt"],
        )

    reply = live_agents[agent_id](data.message)
    return {"reply": reply}


# Also expose the SDialog Server endpoints
# Mount the SDialog server app
sdialog_app = Server.get_app()
app.mount("/sdialog", sdialog_app)