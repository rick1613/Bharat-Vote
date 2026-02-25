import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from dotenv import load_dotenv

load_dotenv()

from .db import engine, Base, get_db
from .models import Voter, OTPRecord, VoteToken, Vote, Candidate, News, AdminAuditLog, Constituency, Ward, Politician, WardCandidate, Election
from .routes import auth, voter, admin, news, results
from .seed import seed_database
from .seed_demo_data import seed_electoral_data

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Bharat Vote API",
    description="Secure Electronic Voting System for India",
    version="1.0.0"
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173")
DEBUG = os.environ.get("DEBUG", "false").lower() == "true"
REPLIT_DOMAIN = os.environ.get("REPLIT_DEV_DOMAIN", "")

origins = [FRONTEND_URL]
if REPLIT_DOMAIN:
    origins.append(f"https://{REPLIT_DOMAIN}")
if DEBUG:
    origins.extend(["http://localhost:5173", "http://localhost:5000", "http://127.0.0.1:5173", "http://127.0.0.1:5000"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Admin-Key"],
    expose_headers=["*"]
)

@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

app.include_router(auth.router)
app.include_router(voter.router)
app.include_router(admin.router)
app.include_router(news.router)
app.include_router(results.router)

@app.on_event("startup")
async def startup_event():
    Base.metadata.create_all(bind=engine)
    seed_database()
    from .db import SessionLocal
    db = SessionLocal()
    try:
        seed_electoral_data(db)
    finally:
        db.close()

@app.get("/")
async def root():
    return {"message": "Bharat Vote API", "version": "1.0.0"}

@app.get("/health")
async def health():
    return {"status": "healthy"}
