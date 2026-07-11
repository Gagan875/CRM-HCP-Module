"""
LangGraph agent graph for the HCP CRM AI Assistant.

Flow:
  user_message → agent_node (LLM reasons + picks tools)
                    ↓
              tools_node (executes selected tools)
                    ↓
              agent_node (LLM produces final response)
                    ↓
              END
"""

import json
import os
from datetime import date
from typing import Annotated, TypedDict, List, Optional
from dotenv import load_dotenv

from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage, ToolMessage, BaseMessage
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

from app.agent.tools import ALL_TOOLS

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")

SYSTEM_PROMPT = """You are an AI assistant embedded in a Life Sciences CRM for field medical/sales representatives.
Your job is to help reps log and manage interactions with Healthcare Professionals (HCPs).

When a rep describes an interaction in natural language, you must:
1. Extract structured data: HCP name, interaction type, date, time, topics, sentiment, outcomes, follow-ups.
2. Call the appropriate tools to log, edit, or retrieve interaction data.
3. Suggest meaningful follow-up actions based on the interaction context.
4. Always respond in a concise, professional tone suitable for pharmaceutical sales operations.

CRITICAL FORMATTING RULES for the log_interaction tool:
- interaction_date: ALWAYS use YYYY-MM-DD format (e.g. 2026-07-10). If the user says "today", use today's date. If they say "yesterday", subtract one day. Never pass natural language dates.
- interaction_time: ALWAYS use HH:MM 24-hour format (e.g. 14:30). If no time is mentioned, use empty string "".
- Today's date is: {today}
- sentiment: must be exactly one of: positive, neutral, negative
- interaction_type: must be exactly one of: Meeting, Call, Email, Conference, Virtual

Available interaction types: Meeting, Call, Email, Conference, Virtual.
Sentiment options: positive, neutral, negative.

If the user provides partial information, extract what you can and ask for the rest.
If the user asks to edit a previous interaction, use the edit_interaction tool with the correct interaction ID.
"""


class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], add_messages]
    extracted_data: Optional[dict]
    suggested_followups: Optional[List[str]]
    ready_to_log: bool


def build_graph():
    load_dotenv()
    api_key = os.getenv("GROQ_API_KEY", "")
    llm = ChatGroq(
        api_key=api_key,
        model="llama-3.3-70b-versatile",
        temperature=0.2,
    )
    llm_with_tools = llm.bind_tools(ALL_TOOLS)

    tool_node = ToolNode(ALL_TOOLS)

    def agent_node(state: AgentState):
        messages = state["messages"]
        today_str = date.today().isoformat()
        system_content = SYSTEM_PROMPT.format(today=today_str)
        if not any(isinstance(m, SystemMessage) for m in messages):
            messages = [SystemMessage(content=system_content)] + messages

        response = llm_with_tools.invoke(messages)

        extracted_data = state.get("extracted_data", {})
        suggested_followups = state.get("suggested_followups", [])
        ready_to_log = state.get("ready_to_log", False)

        # Parse tool results from previous ToolMessages
        for msg in messages:
            if isinstance(msg, ToolMessage):
                try:
                    data = json.loads(msg.content)
                    if data.get("tool") == "log_interaction":
                        extracted_data = data.get("payload", {})
                        ready_to_log = True
                    elif data.get("tool") == "suggest_followups":
                        suggested_followups = data.get("suggestions", [])
                    elif data.get("tool") == "analyze_sentiment":
                        if extracted_data:
                            extracted_data["sentiment"] = data.get("sentiment", "neutral")
                except Exception:
                    pass

        return {
            "messages": [response],
            "extracted_data": extracted_data,
            "suggested_followups": suggested_followups,
            "ready_to_log": ready_to_log,
        }

    def should_continue(state: AgentState):
        last_message = state["messages"][-1]
        if hasattr(last_message, "tool_calls") and last_message.tool_calls:
            return "tools"
        return END

    graph = StateGraph(AgentState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", tool_node)
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")

    return graph.compile()


_hcp_agent = None


def get_agent():
    global _hcp_agent
    if _hcp_agent is None:
        _hcp_agent = build_graph()
    return _hcp_agent


# Keep hcp_agent as a callable proxy for backward compatibility
class _AgentProxy:
    async def ainvoke(self, *args, **kwargs):
        return await get_agent().ainvoke(*args, **kwargs)


hcp_agent = _AgentProxy()
