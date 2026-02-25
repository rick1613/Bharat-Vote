from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..db import get_db
from ..models import Vote, Candidate, WardCandidate, Politician
from ..schemas import ResultResponse

router = APIRouter(tags=["results"])

@router.get("/results", response_model=list[ResultResponse])
async def get_results(db: Session = Depends(get_db)):
    legacy_results = db.query(
        Vote.ward,
        Candidate.name.label("candidate_name"),
        Candidate.party,
        func.count(Vote.id).label("votes")
    ).join(Candidate, Vote.candidate_id == Candidate.id
    ).filter(Vote.candidate_id.isnot(None)
    ).group_by(Vote.ward, Candidate.id, Candidate.name, Candidate.party
    ).all()
    
    ward_results = db.query(
        Vote.ward,
        Politician.name.label("candidate_name"),
        Politician.party,
        func.count(Vote.id).label("votes")
    ).join(WardCandidate, Vote.ward_candidate_id == WardCandidate.id
    ).join(Politician, WardCandidate.politician_id == Politician.id
    ).filter(Vote.ward_candidate_id.isnot(None)
    ).group_by(Vote.ward, Politician.id, Politician.name, Politician.party
    ).all()
    
    all_results = []
    for r in legacy_results:
        all_results.append(ResultResponse(
            ward=r.ward,
            candidate_name=r.candidate_name,
            party=r.party,
            votes=r.votes
        ))
    for r in ward_results:
        all_results.append(ResultResponse(
            ward=r.ward,
            candidate_name=r.candidate_name,
            party=r.party,
            votes=r.votes
        ))
    
    all_results.sort(key=lambda x: (x.ward, -x.votes))
    return all_results
