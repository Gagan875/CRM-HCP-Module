# AI-First CRM – HCP Module

A Life Sciences CRM system focused on the Healthcare Professional (HCP) module, built for field medical/sales representatives. The core feature is the **Log Interaction Screen** — a dual-mode interface where reps can log HCP interactions via a structured form or a conversational AI chat.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| State Management | Redux Toolkit |
| Backend | Python + FastAPI |
| AI Agent Framework | LangGraph |
| LLM | Groq — `llama-3.3-70b-versatile` |
| Database | PostgreSQL (via SQLAlchemy async + asyncpg) |
| Font | Google Inter |

> **Note:** The task originally specified `gemma2-9b-it` but Groq decommissioned that model. `llama-3.3-70b-versatile` is used as the recommended alternative per Groq's own deprecation guide.

---

## Project Structure

```
crm-hcp/
├── backend/
│   ├── app/
│   │   ├── agent/
│   │   │   ├── graph.py        # LangGraph StateGraph — agent ↔ tools loop
│   │   │   └── tools.py        # 6 LangGraph tools
│   │   ├── routers/
│   │   │   ├── chat.py         # POST /chat/ — AI assistant endpoint
│   │   │   ├── interactions.py # CRUD for logged interactions
│   │   │   └── hcps.py         # HCP directory endpoints
│   │   ├── database.py         # SQLAlchemy async engine
│   │   ├── models.py           # ORM models (Interaction, HCP)
│   │   ├── schemas.py          # Pydantic request/response schemas
│   │   └── main.py             # FastAPI app entry point
│   ├── requirements.txt
│   └── .env
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── LogInteractionForm.tsx   # Structured form
    │   │   ├── AIAssistant.tsx          # Conversational chat panel
    │   │   ├── InteractionList.tsx      # Recent interactions sidebar
    │   │   ├── HCPDirectory.tsx         # HCP search + add
    │   │   └── Analytics.tsx            # KPI dashboard
    │   ├── store/
    │   │   ├── interactionSlice.ts      # Form state + save thunk
    │   │   └── chatSlice.ts             # Chat messages + send thunk
    │   └── api/client.ts                # Axios base client
    └── index.html
```

---

## LangGraph Agent — 5 Tools

The AI agent is built with LangGraph's `StateGraph`. When a rep describes an interaction in natural language, the LLM reasons over the message and selects the appropriate tool(s).

| # | Tool | What it does |
|---|---|---|
| 1 | `log_interaction` | Extracts structured entities (HCP name, date, time, topics, sentiment, outcomes, follow-ups) from free-form text and returns a persist-ready payload |
| 2 | `edit_interaction` | Modifies a specific field of an existing logged interaction by ID |
| 3 | `get_hcp_history` | Queries PostgreSQL for the last N interactions with a given HCP — gives the rep context before a visit |
| 4 | `analyze_sentiment` | Infers HCP sentiment (positive / neutral / negative) from free-form interaction notes |
| 5 | `search_hcp` | Looks up HCPs by name or specialty from the database |

### Agent Flow

```
User message
     ↓
agent_node  (LLM reasons, selects tool)
     ↓
tools_node  (tool executes)
     ↓
agent_node  (LLM produces final response)
     ↓
Response returned to frontend
```

---

## Features

- **Dual-mode logging** — structured form OR conversational chat, both update the same Redux state
- **AI chat auto-fills the form** — type a description, the agent extracts and populates all fields
- **AI suggested follow-ups** — clickable suggestions appear below the form after chat interaction
- **Sentiment capture** — positive / neutral / negative with AI inference
- **HCP Directory** — searchable list with Add HCP modal
- **Analytics dashboard** — KPI cards, interaction breakdown by type, top HCPs, recent interactions table
- **Edit interactions** — pencil icon on any logged interaction loads it back into the form

---

## Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL 14+ running locally

---

## Setup & Run

### 1. PostgreSQL — create the database

Open psql or pgAdmin and run:

```sql
CREATE DATABASE crm_hcp;
```

### 2. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows PowerShell)
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
copy .env.example .env
```

Edit `backend/.env` and fill in your values:

```env
GROQ_API_KEY=your_groq_api_key_here
DATABASE_URL=postgresql+asyncpg://postgres:YourPassword@localhost:5432/crm_hcp
```

Get a free Groq API key at: https://console.groq.com/keys

```bash
# Start the backend server
uvicorn app.main:app --reload --port 8000
```

Tables are created automatically on first startup.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/chat/` | Send message to AI agent |
| `GET` | `/interactions/` | List all interactions |
| `POST` | `/interactions/` | Create interaction |
| `PATCH` | `/interactions/{id}` | Update interaction |
| `DELETE` | `/interactions/{id}` | Delete interaction |
| `GET` | `/hcps/` | List all HCPs |
| `POST` | `/hcps/` | Add new HCP |
| `GET` | `/hcps/search?q=` | Search HCPs |
| `GET` | `/docs` | Swagger UI |

---

## Example Chat Prompts

```
Met Dr. Priya Sharma today at 2pm, discussed OncoBoost efficacy, she was positive, shared brochure
```
→ Fills HCP name, date, time, topics, sentiment, materials

```
Show me history for Dr. Sharma
```
→ Fetches last 5 interactions from DB

```
Search for oncologist
```
→ Returns matching HCPs from directory

```
Edit interaction 3, change sentiment to positive
```
→ Updates that record in PostgreSQL
