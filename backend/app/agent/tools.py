"""
LangGraph Tools for the HCP CRM Agent.

Tool 1: log_interaction       – Extracts & saves interaction data via LLM
Tool 2: edit_interaction      – Modifies a logged interaction record
Tool 3: get_hcp_history       – Retrieves prior interactions for an HCP
Tool 4: suggest_followups     – AI-driven next-best-action suggestions
Tool 5: analyze_sentiment     – Infers HCP sentiment from conversation text
Tool 6: search_hcp            – Looks up HCP by name / specialty
"""

import json
from langchain_core.tools import tool


# ── Tool 1: Log Interaction ────────────────────────────────────────────────────
@tool
def log_interaction(
    hcp_name: str,
    interaction_type: str,
    interaction_date: str,
    topics_discussed: str,
    interaction_time: str = "",
    sentiment: str = "neutral",
    outcomes: str = "",
    follow_up_actions: str = "",
    attendees: str = "",
    materials_shared: str = "[]",
    samples_distributed: str = "[]",
    raw_chat_input: str = "",
) -> dict:
    """
    Logs a new HCP interaction to the CRM database.
    The LLM uses this tool after extracting structured entities from free-form
    text (HCP name, date, time, topics, sentiment, outcomes, follow-ups).
    interaction_date must be YYYY-MM-DD. interaction_time must be HH:MM or empty.
    Returns the structured payload ready to persist.
    """
    try:
        mats = json.loads(materials_shared) if isinstance(materials_shared, str) else materials_shared
        samps = json.loads(samples_distributed) if isinstance(samples_distributed, str) else samples_distributed
    except Exception:
        mats, samps = [], []

    return {
        "tool": "log_interaction",
        "status": "ready_to_persist",
        "payload": {
            "hcp_name": hcp_name,
            "interaction_type": interaction_type,
            "interaction_date": interaction_date,
            "interaction_time": interaction_time,
            "attendees": attendees,
            "topics_discussed": topics_discussed,
            "materials_shared": mats,
            "samples_distributed": samps,
            "sentiment": sentiment,
            "outcomes": outcomes,
            "follow_up_actions": follow_up_actions,
            "raw_chat_input": raw_chat_input,
        },
    }


# ── Tool 2: Edit Interaction ───────────────────────────────────────────────────
@tool
def edit_interaction(
    interaction_id: int,
    field: str,
    new_value: str,
) -> dict:
    """
    Edits a specific field of an existing logged interaction by its ID.
    Supported fields: topics_discussed, outcomes, follow_up_actions,
    sentiment, interaction_type, attendees, interaction_date, interaction_time.
    Returns an update payload for the database layer.
    """
    allowed_fields = {
        "topics_discussed", "outcomes", "follow_up_actions",
        "sentiment", "interaction_type", "attendees",
        "materials_shared", "samples_distributed",
        "interaction_date", "interaction_time",
    }
    if field not in allowed_fields:
        return {
            "tool": "edit_interaction",
            "status": "error",
            "message": f"Field '{field}' cannot be edited.",
        }
    return {
        "tool": "edit_interaction",
        "status": "ready_to_persist",
        "interaction_id": interaction_id,
        "field": field,
        "new_value": new_value,
    }


# ── Tool 3: Get HCP Interaction History ───────────────────────────────────────
@tool
def get_hcp_history(hcp_name: str, limit: int = 5) -> dict:
    """
    Retrieves the last N interactions for a given HCP from the database.
    Used by the agent to provide context before logging a new interaction
    or to answer rep questions about prior engagements with that HCP.
    Returns a query intent; the chat router executes the actual DB call.
    """
    return {
        "tool": "get_hcp_history",
        "status": "query",
        "hcp_name": hcp_name,
        "limit": limit,
    }


# ── Tool 4: Suggest Follow-ups ────────────────────────────────────────────────
@tool
def suggest_followups(
    topics_discussed: str,
    sentiment: str,
    hcp_specialty: str = "",
    last_interaction_summary: str = "",
) -> dict:
    """
    Generates AI-driven next-best-action suggestions for a field rep
    based on topics discussed, HCP sentiment, specialty, and history.
    Returns a list of recommended follow-up actions.
    """
    suggestions = []
    t = topics_discussed.lower()

    if any(w in t for w in ["efficacy", "trial", "phase", "clinical"]):
        suggestions.append("Share Phase III clinical trial data PDF")
    if "sample" in t:
        suggestions.append("Follow up on sample utilization in 2 weeks")
    if any(w in t for w in ["side effect", "adverse", "safety"]):
        suggestions.append("Share updated safety & tolerability profile")
    if any(w in t for w in ["competitor", "alternative", "switch"]):
        suggestions.append("Prepare competitive comparison sheet")
    if "conference" in t or "congress" in t:
        suggestions.append("Send post-conference summary deck")
    if "guideline" in t or "protocol" in t:
        suggestions.append("Share latest treatment guideline highlights")

    if sentiment == "positive":
        suggestions.append("Invite HCP to upcoming KOL advisory board")
        suggestions.append("Discuss co-authorship on case study")
    if sentiment == "negative":
        suggestions.append("Schedule clarification call with medical affairs")
        suggestions.append("Send evidence dossier addressing HCP concerns")
    if sentiment == "neutral":
        suggestions.append("Schedule a follow-up meeting in 2 weeks")

    if hcp_specialty.lower() in ["oncology", "oncologist"]:
        suggestions.append("Share latest oncology indication approval data")
    elif hcp_specialty.lower() in ["cardiology", "cardiologist"]:
        suggestions.append("Provide cardiovascular outcomes trial summary")

    if not suggestions:
        suggestions.append("Schedule a follow-up meeting in 2 weeks")
        suggestions.append("Send relevant product literature")

    return {
        "tool": "suggest_followups",
        "status": "success",
        "suggestions": list(dict.fromkeys(suggestions))[:5],  # dedupe, max 5
    }


# ── Tool 5: Analyze Sentiment ─────────────────────────────────────────────────
@tool
def analyze_sentiment(text: str) -> dict:
    """
    Analyzes HCP sentiment from free-form interaction notes or chat input.
    Returns a sentiment label (positive / neutral / negative) and a
    brief rationale to help the field rep calibrate their next approach.
    """
    text_lower = text.lower()

    positive_signals = [
        "interested", "enthusiastic", "impressed", "positive", "great",
        "excellent", "happy", "agreed", "prescribed", "receptive",
        "willing", "supportive", "excited", "open to", "likes",
    ]
    negative_signals = [
        "concerned", "skeptical", "refused", "negative", "unhappy",
        "doubt", "hesitant", "competitor", "no interest", "not convinced",
        "disagree", "won't", "cannot", "busy", "no time",
    ]

    pos_count = sum(1 for s in positive_signals if s in text_lower)
    neg_count = sum(1 for s in negative_signals if s in text_lower)

    if pos_count > neg_count:
        sentiment = "positive"
        rationale = "HCP expressed interest or agreement with product claims."
    elif neg_count > pos_count:
        sentiment = "negative"
        rationale = "HCP showed skepticism or raised concerns."
    else:
        sentiment = "neutral"
        rationale = "No strong sentiment signals detected; standard engagement."

    return {
        "tool": "analyze_sentiment",
        "status": "success",
        "sentiment": sentiment,
        "rationale": rationale,
        "positive_signals_found": pos_count,
        "negative_signals_found": neg_count,
    }


# ── Tool 6: Search HCP ────────────────────────────────────────────────────────
@tool
def search_hcp(query: str) -> dict:
    """
    Searches for an HCP by name, specialty, or institution.
    Returns a query intent; the chat router executes the actual DB lookup
    to help the rep identify and link the correct HCP before logging.
    """
    return {
        "tool": "search_hcp",
        "status": "query",
        "query": query,
    }


ALL_TOOLS = [
    log_interaction,
    edit_interaction,
    get_hcp_history,
    suggest_followups,
    analyze_sentiment,
    search_hcp,
]
