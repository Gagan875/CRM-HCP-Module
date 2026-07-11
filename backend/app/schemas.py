from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime


class InteractionCreate(BaseModel):
    hcp_id: Optional[int] = None
    hcp_name: str
    interaction_type: str = "Meeting"
    interaction_date: str
    interaction_time: Optional[str] = None
    attendees: Optional[str] = None
    topics_discussed: Optional[str] = None
    materials_shared: Optional[List[Any]] = []
    samples_distributed: Optional[List[Any]] = []
    sentiment: Optional[str] = "neutral"
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None
    raw_chat_input: Optional[str] = None


class InteractionUpdate(BaseModel):
    hcp_name: Optional[str] = None
    interaction_type: Optional[str] = None
    interaction_date: Optional[str] = None
    interaction_time: Optional[str] = None
    attendees: Optional[str] = None
    topics_discussed: Optional[str] = None
    materials_shared: Optional[List[Any]] = None
    samples_distributed: Optional[List[Any]] = None
    sentiment: Optional[str] = None
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None


class InteractionOut(BaseModel):
    id: int
    hcp_id: Optional[int]
    hcp_name: str
    interaction_type: str
    interaction_date: str
    interaction_time: Optional[str]
    attendees: Optional[str]
    topics_discussed: Optional[str]
    materials_shared: Optional[List[Any]]
    samples_distributed: Optional[List[Any]]
    sentiment: Optional[str]
    outcomes: Optional[str]
    follow_up_actions: Optional[str]
    ai_summary: Optional[str]
    ai_suggested_followups: Optional[List[Any]]
    raw_chat_input: Optional[str]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = "default"


class ChatResponse(BaseModel):
    reply: str
    extracted_data: Optional[dict] = None
    suggested_followups: Optional[List[str]] = []
    ready_to_log: bool = False


class HCPOut(BaseModel):
    id: int
    name: str
    specialty: Optional[str]
    institution: Optional[str]
    email: Optional[str]

    class Config:
        from_attributes = True
