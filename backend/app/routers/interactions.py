from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.database import get_db
from app.models import Interaction
from app.schemas import InteractionCreate, InteractionUpdate, InteractionOut

router = APIRouter(prefix="/interactions", tags=["interactions"])


@router.post("/", response_model=InteractionOut)
async def create_interaction(payload: InteractionCreate, db: AsyncSession = Depends(get_db)):
    interaction = Interaction(**payload.model_dump())
    db.add(interaction)
    await db.commit()
    await db.refresh(interaction)
    return interaction


@router.get("/", response_model=List[InteractionOut])
async def list_interactions(skip: int = 0, limit: int = 50, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Interaction).offset(skip).limit(limit).order_by(Interaction.created_at.desc()))
    return result.scalars().all()


@router.get("/{interaction_id}", response_model=InteractionOut)
async def get_interaction(interaction_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Interaction).where(Interaction.id == interaction_id))
    interaction = result.scalar_one_or_none()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return interaction


@router.patch("/{interaction_id}", response_model=InteractionOut)
async def update_interaction(interaction_id: int, payload: InteractionUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Interaction).where(Interaction.id == interaction_id))
    interaction = result.scalar_one_or_none()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    update_data = payload.model_dump(exclude_none=True)
    for field, value in update_data.items():
        setattr(interaction, field, value)

    await db.commit()
    await db.refresh(interaction)
    return interaction


@router.delete("/{interaction_id}")
async def delete_interaction(interaction_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Interaction).where(Interaction.id == interaction_id))
    interaction = result.scalar_one_or_none()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    await db.delete(interaction)
    await db.commit()
    return {"status": "deleted"}


@router.get("/hcp/{hcp_name}", response_model=List[InteractionOut])
async def get_interactions_by_hcp(hcp_name: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Interaction)
        .where(Interaction.hcp_name.ilike(f"%{hcp_name}%"))
        .order_by(Interaction.created_at.desc())
        .limit(10)
    )
    return result.scalars().all()
