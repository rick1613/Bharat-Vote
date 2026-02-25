from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import News
from ..schemas import NewsResponse

router = APIRouter(tags=["news"])

@router.get("/news", response_model=list[NewsResponse])
async def get_news(db: Session = Depends(get_db)):
    news = db.query(News).filter(News.published == True).order_by(News.created_at.desc()).all()
    return news
