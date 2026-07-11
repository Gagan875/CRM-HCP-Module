from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from typing import List, Optional
from pydantic import BaseModel

from app.database import get_db
from app.models import HCP
from app.schemas import HCPOut

router = APIRouter(prefix="/hcps", tags=["hcps"])


class HCPCreate(BaseModel):
    name: str
    specialty: Optional[str] = None
    institution: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


@router.post("/", response_model=HCPOut)
async def create_hcp(payload: HCPCreate, db: AsyncSession = Depends(get_db)):
    hcp = HCP(**payload.model_dump())
    db.add(hcp)
    await db.commit()
    await db.refresh(hcp)
    return hcp


@router.get("/", response_model=List[HCPOut])
async def list_hcps(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(HCP).order_by(HCP.name).limit(100))
    return result.scalars().all()


@router.get("/search", response_model=List[HCPOut])
async def search_hcps(q: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(HCP).where(
            or_(HCP.name.ilike(f"%{q}%"), HCP.specialty.ilike(f"%{q}%"))
        ).limit(20)
    )
    return result.scalars().all()
