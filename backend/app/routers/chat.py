from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from langchain_core.messages import HumanMessage, ToolMessage, SystemMessage
from langchain_groq import ChatGroq
from app.schemas import ChatMessage, ChatResponse
from app.agent.graph import hcp_agent, SYSTEM_PROMPT
from app.database import get_db
from app.models import Interaction, HCP
from datetime import date, timedelta, datetime
from dotenv import load_dotenv
import re
import json
import os

load_dotenv()
router = APIRouter(prefix="/chat", tags=["chat"])
sessions: dict = {}


def normalize_date(value: str) -> str:
    if not value:
        return date.today().isoformat()
    v = value.strip().lower()
    if v in ("today", ""):
        return date.today().isoformat()
    if v == "yesterday":
        return (date.today() - timedelta(days=1)).isoformat()
    # Already YYYY-MM-DD
    if len(value.strip()) == 10 and value.strip()[4] == "-" and value.strip()[7] == "-":
        return value.strip()
    for fmt in ("%m/%d/%Y", "%d-%m-%Y", "%B %d, %Y", "%b %d, %Y", "%d %B %Y", "%d/%m/%Y"):
        try:
            return datetime.strptime(value.strip(), fmt).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return date.today().isoformat()


def normalize_time(value: str) -> str:
    if not value:
        return ""
    v = value.strip()
    # HH:MM
    parts = v.split(":")
    if len(parts) >= 2 and parts[0].isdigit() and parts[1][:2].isdigit():
        h, m = int(parts[0]), int(parts[1][:2])
        if 0 <= h <= 23 and 0 <= m <= 59:
            return f"{h:02d}:{m:02d}"
    # 2pm / 2:30pm / 2:30 PM
    v_lower = v.lower().replace(" ", "")
    for suffix in ("pm", "am"):
        if v_lower.endswith(suffix):
            time_part = v_lower[:-2]
            sub = time_part.split(":")
            try:
                h = int(sub[0])
                m = int(sub[1]) if len(sub) > 1 else 0
                if suffix == "pm" and h != 12:
                    h += 12
                if suffix == "am" and h == 12:
                    h = 0
                return f"{h:02d}:{m:02d}"
            except Exception:
                pass
    return ""


async def execute_get_hcp_history(hcp_name: str, limit: int, db: AsyncSession) -> str:
    result = await db.execute(
        select(Interaction)
        .where(Interaction.hcp_name.ilike(f"%{hcp_name}%"))
        .order_by(Interaction.created_at.desc())
        .limit(limit)
    )
    rows = result.scalars().all()
    if not rows:
        return f"No previous interactions found for '{hcp_name}'."
    lines = [f"Last {len(rows)} interaction(s) with {hcp_name}:"]
    for r in rows:
        lines.append(
            f"  [{r.interaction_date}] {r.interaction_type} — Topics: {r.topics_discussed or 'N/A'} "
            f"| Sentiment: {r.sentiment} | Outcomes: {r.outcomes or 'None'}"
        )
    return "\n".join(lines)


async def execute_search_hcp(query: str, db: AsyncSession) -> str:
    result = await db.execute(select(HCP).where(HCP.name.ilike(f"%{query}%")).limit(5))
    rows = result.scalars().all()
    if not rows:
        result2 = await db.execute(select(HCP).where(HCP.specialty.ilike(f"%{query}%")).limit(5))
        rows = result2.scalars().all()
    if not rows:
        return f"No HCPs found matching '{query}'."
    return "Found HCPs: " + "; ".join(
        f"{r.name} ({r.specialty or 'Unknown specialty'}, {r.institution or 'Unknown institution'})"
        for r in rows
    )


async def execute_edit_interaction(interaction_id: int, field: str, new_value: str, db: AsyncSession) -> str:
    result = await db.execute(select(Interaction).where(Interaction.id == interaction_id))
    interaction = result.scalar_one_or_none()
    if not interaction:
        return f"Interaction ID {interaction_id} not found."
    setattr(interaction, field, new_value)
    await db.commit()
    return f"Interaction {interaction_id} updated: {field} set to '{new_value}'."


@router.post("/", response_model=ChatResponse)
async def chat(payload: ChatMessage, db: AsyncSession = Depends(get_db)):
    session_id = payload.session_id or "default"
    if session_id not in sessions:
        sessions[session_id] = {"messages": []}

    sessions[session_id]["messages"].append(HumanMessage(content=payload.message))

    try:
        state = {
            "messages": sessions[session_id]["messages"],
            "extracted_data": None,
            "suggested_followups": [],
            "ready_to_log": False,
        }

        result = await hcp_agent.ainvoke(state)
        # Only keep last 10 messages to prevent session bloat and double-tool-call loops
        all_msgs = result["messages"]
        sessions[session_id]["messages"] = all_msgs[-10:]

        # Get initial reply text from LLM
        reply_text = ""
        for m in reversed(result["messages"]):
            if hasattr(m, "content") and not isinstance(m, ToolMessage):
                if hasattr(m, "tool_calls") and m.tool_calls:
                    continue
                content = m.content
                if isinstance(content, str) and content.strip():
                    reply_text = content
                    break
                elif isinstance(content, list):
                    for part in content:
                        if isinstance(part, dict) and part.get("type") == "text":
                            reply_text += part["text"]
                    if reply_text.strip():
                        break

        extracted_data = result.get("extracted_data")
        suggested_followups = result.get("suggested_followups", [])
        ready_to_log = result.get("ready_to_log", False)

        # Process ToolMessages and execute DB-backed tools
        db_results = {}
        for msg in result["messages"]:
            if not isinstance(msg, ToolMessage):
                continue
            try:
                data = json.loads(msg.content)
            except Exception:
                continue

            tool_name = data.get("tool")

            if tool_name == "log_interaction" and data.get("status") == "ready_to_persist":
                extracted_data = data.get("payload", {})
                extracted_data["interaction_date"] = normalize_date(extracted_data.get("interaction_date", ""))
                extracted_data["interaction_time"] = normalize_time(extracted_data.get("interaction_time", ""))
                ready_to_log = True

            elif tool_name == "suggest_followups" and data.get("status") == "success":
                suggested_followups = data.get("suggestions", [])

            elif tool_name == "analyze_sentiment" and data.get("status") == "success":
                if extracted_data:
                    extracted_data["sentiment"] = data.get("sentiment", "neutral")

            elif tool_name == "get_hcp_history" and data.get("status") == "query":
                db_results[msg.tool_call_id] = await execute_get_hcp_history(
                    data.get("hcp_name", ""), data.get("limit", 5), db
                )

            elif tool_name == "search_hcp" and data.get("status") == "query":
                db_results[msg.tool_call_id] = await execute_search_hcp(data.get("query", ""), db)

            elif tool_name == "edit_interaction" and data.get("status") == "ready_to_persist":
                db_results[msg.tool_call_id] = await execute_edit_interaction(
                    data.get("interaction_id"), data.get("field"), data.get("new_value"), db
                )

        # If DB tools ran, use their results directly as the reply (deduplicated)
        if db_results:
            reply_parts = list(dict.fromkeys(db_results.values()))  # dedupe preserving order
            reply_text = "\n\n".join(reply_parts)

        return ChatResponse(
            reply=reply_text or "Done.",
            extracted_data=extracted_data,
            suggested_followups=suggested_followups,
            ready_to_log=ready_to_log,
        )

    except Exception as e:
        # Reset session on error to prevent corrupt state
        sessions.pop(session_id, None)
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/session/{session_id}")
async def clear_session(session_id: str):
    sessions.pop(session_id, None)
    return {"status": "cleared"}
