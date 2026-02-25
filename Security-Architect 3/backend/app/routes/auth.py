import re
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from ..db import get_db
from ..models import Voter
from ..schemas import LoginRequest, LoginResponse
from ..security import create_jwt_token

router = APIRouter(tags=["auth"])
limiter = Limiter(key_func=get_remote_address)

@router.post("/auth/login", response_model=LoginResponse)
@limiter.limit("10/minute")
async def login(request: Request, login_data: LoginRequest, db: Session = Depends(get_db)):
    identifier = login_data.identifier.strip().lower()
    
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    phone_pattern = r'^[6-9]\d{9}$'
    
    if re.match(email_pattern, identifier):
        identifier_type = "email"
    elif re.match(phone_pattern, identifier):
        identifier_type = "phone"
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid identifier. Must be a valid email or 10-digit Indian phone number."
        )
    
    voter = db.query(Voter).filter(Voter.identifier == identifier).first()
    
    if not voter:
        voter = Voter(
            identifier=identifier,
            identifier_type=identifier_type
        )
        db.add(voter)
        db.commit()
        db.refresh(voter)
    
    access_token = create_jwt_token(int(voter.id))
    
    return LoginResponse(access_token=access_token)
