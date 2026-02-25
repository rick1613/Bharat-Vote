from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional

from ..db import get_db
from ..models import Voter, Vote, Candidate, News, AdminAuditLog, VerificationStatus, Ward, Constituency
from ..schemas import (
    AdminVoterResponse, AdminVoterDetailResponse, VerifyVoterRequest, MessageResponse,
    NewsCreateRequest, NewsResponse, ResultResponse
)
from ..security import verify_admin_key
import re

router = APIRouter(tags=["admin"])

def log_admin_action(db: Session, action: str, target_voter_id: Optional[int], details: str, ip: str):
    log = AdminAuditLog(
        action=str(action),
        target_voter_id=target_voter_id,
        details=str(details),
        ip_address=str(ip)
    )
    db.add(log)
    db.commit()

@router.get("/admin/voters", response_model=list[AdminVoterDetailResponse])
async def get_voters(
    request: Request,
    admin: bool = Depends(verify_admin_key),
    db: Session = Depends(get_db)
):
    voters = db.query(Voter).order_by(Voter.created_at.desc()).all()
    return voters

@router.post("/admin/verify-voter", response_model=MessageResponse)
async def verify_voter(
    request: Request,
    data: VerifyVoterRequest,
    admin: bool = Depends(verify_admin_key),
    db: Session = Depends(get_db)
):
    voter = db.query(Voter).filter(Voter.id == int(data.voter_id)).first()
    
    if not voter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Voter not found"
        )
    
    if voter.verification_status == VerificationStatus.APPROVED or str(voter.verification_status) == "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Voter has already been approved. Cannot change status."
        )
    
    client_ip = request.client.host if request.client else "unknown"
    
    if data.action == "approve":
        if not data.ward:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ward is required when approving a voter"
            )
        
        ward_no_match = re.search(r'Ward-(\d+)', str(data.ward))
        if ward_no_match:
            ward_no = int(ward_no_match.group(1))
            ward_record = db.query(Ward).filter(Ward.ward_no == ward_no).first()
            if ward_record:
                voter.ward_id = ward_record.id
                voter.constituency_id = ward_record.constituency_id
        
        voter.verification_status = VerificationStatus.APPROVED
        voter.ward = str(data.ward)
        log_admin_action(db, "APPROVE_VOTER", int(voter.id), f"Assigned ward: {data.ward}", client_ip)
        message = f"Voter approved and assigned to {data.ward}"
    else:
        voter.verification_status = VerificationStatus.REJECTED
        log_admin_action(db, "REJECT_VOTER", int(voter.id), "Voter rejected", client_ip)
        message = "Voter rejected"
    
    db.commit()
    
    return MessageResponse(message=message)

@router.get("/admin/results", response_model=list[ResultResponse])
async def get_admin_results(
    request: Request,
    admin: bool = Depends(verify_admin_key),
    db: Session = Depends(get_db)
):
    results = db.query(
        Vote.ward,
        Candidate.name.label("candidate_name"),
        Candidate.party,
        func.count(Vote.id).label("votes")
    ).join(Candidate, Vote.candidate_id == Candidate.id
    ).group_by(Vote.ward, Candidate.id, Candidate.name, Candidate.party
    ).order_by(Vote.ward, func.count(Vote.id).desc()
    ).all()
    
    return [
        ResultResponse(
            ward=str(r.ward),
            candidate_name=str(r.candidate_name),
            party=str(r.party),
            votes=int(r.votes)
        )
        for r in results
    ]

@router.post("/admin/news", response_model=NewsResponse)
async def create_news(
    request: Request,
    data: NewsCreateRequest,
    admin: bool = Depends(verify_admin_key),
    db: Session = Depends(get_db)
):
    client_ip = request.client.host if request.client else "unknown"
    
    news = News(
        title=str(data.title),
        content=str(data.content)
    )
    db.add(news)
    db.commit()
    db.refresh(news)
    
    log_admin_action(db, "CREATE_NEWS", None, f"Created news: {data.title}", client_ip)
    
    return news
