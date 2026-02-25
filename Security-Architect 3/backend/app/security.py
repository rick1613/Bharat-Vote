import os
import secrets
import hashlib
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from fastapi import HTTPException, status, Depends, Request, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from .db import get_db
from .models import Voter

JWT_SECRET = os.environ.get("JWT_SECRET", "dev-secret-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

ADMIN_KEY = os.environ.get("ADMIN_KEY", "admin-secret-key")
DEBUG = os.environ.get("DEBUG", "false").lower() == "true"
ELECTION_OPEN = os.environ.get("ELECTION_OPEN", "true").lower() == "true"

security = HTTPBearer()

# We use SHA-256 for OTPs and Tokens in this MVP to avoid bcrypt library 
# compatibility issues and the 72-byte limit.
def hash_value(value: str) -> str:
    # Adding a small salt for basic protection
    salt = JWT_SECRET[:16]
    return hashlib.sha256((value + salt).encode()).hexdigest()

def verify_hash(plain: str, hashed: str) -> bool:
    return hash_value(plain) == hashed

def hash_sha256(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()

def generate_otp() -> str:
    return f"{secrets.randbelow(1000000):06d}"

def generate_token() -> str:
    return secrets.token_urlsafe(32)

def generate_receipt_hash() -> str:
    return secrets.token_hex(32)

def create_jwt_token(voter_id: int) -> str:
    expire = datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode = {"sub": str(voter_id), "exp": expire}
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_jwt_token(token: str) -> Optional[int]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        voter_id = payload.get("sub")
        if voter_id is None:
            return None
        return int(voter_id)
    except JWTError:
        return None

async def get_current_voter(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> Voter:
    token = credentials.credentials
    voter_id = decode_jwt_token(token)
    if voter_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    voter = db.query(Voter).filter(Voter.id == voter_id).first()
    if voter is None:
        print(f"DEBUG: Voter with ID {voter_id} not found in database")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Voter not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return voter

def verify_admin_key(x_admin_key: str = Header(...)):
    if x_admin_key != ADMIN_KEY:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid admin key"
        )
    return True

def check_election_open():
    if not ELECTION_OPEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Election is currently closed. Voting operations are not available."
        )
