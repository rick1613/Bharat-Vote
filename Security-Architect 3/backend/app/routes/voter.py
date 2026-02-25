# pyright: reportArgumentType=false, reportAttributeAccessIssue=false, reportGeneralTypeIssues=false
import os
import uuid
import base64
import json
import re
from typing import Optional, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request, UploadFile, File, Form
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from ..db import get_db
from ..models import Voter, OTPRecord, VoteToken, Vote, Candidate, VerificationStatus, Constituency, Ward, WardCandidate, Politician
from ..schemas import (
    VoterResponse, MyVoteResponse, OTPResponse, VerifyOTPRequest, VerifyOTPResponse,
    IssueTokenResponse, CandidateResponse, CastVoteRequest, CastVoteResponse, MessageResponse,
    UploadIDResponse, ExtractedVoterDetails, WardCandidateResponse, VoterStatusResponse
)
from ..security import (
    get_current_voter, hash_value, verify_hash, generate_otp, 
    generate_token, generate_receipt_hash, DEBUG, check_election_open
)
from ..ocr_utils import extract_voter_card_details, parse_constituency_code, mask_epic

router = APIRouter(tags=["voter"])

DEMO_AUTO_APPROVE = os.environ.get("DEMO_AUTO_APPROVE", "true").lower() == "true"

@router.get("/voter/me", response_model=VoterResponse)
async def get_me(voter: Voter = Depends(get_current_voter)):
    extracted = None
    if voter.extracted_fields:
        extracted = dict(voter.extracted_fields)  # type: ignore
        if extracted.get("epic_number"):
            extracted["epic_number"] = mask_epic(str(extracted["epic_number"]))
    
    return VoterResponse(
        id=voter.id,
        identifier=voter.identifier,
        identifier_type=voter.identifier_type,
        verification_status=voter.verification_status,
        ward=voter.ward,
        ward_id=voter.ward_id,
        constituency_id=voter.constituency_id,
        voted=voter.voted,
        token_issued=voter.token_issued,
        extracted_fields=extracted,
        ocr_confidence=voter.ocr_confidence
    )

@router.get("/voter/my-vote", response_model=MyVoteResponse)
async def get_my_vote(voter: Voter = Depends(get_current_voter)):
    return MyVoteResponse(
        verification_status=voter.verification_status,
        ward=voter.ward,
        voted=voter.voted,
        voted_at=voter.voted_at,
        receipt_hash=voter.receipt_hash
    )

@router.get("/voter/status", response_model=VoterStatusResponse)
async def get_voter_status(
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    """Get voter status with ward/area assignment info."""
    constituency_code = None
    constituency_name = None
    ward_no = None
    area_name = None
    
    if voter.constituency_id:
        const_obj = db.query(Constituency).filter(Constituency.id == voter.constituency_id).first()
        if const_obj:
            constituency_code = const_obj.assembly_constituency_code
            constituency_name = const_obj.assembly_constituency_name
    
    if voter.ward_id:
        ward_obj = db.query(Ward).filter(Ward.id == voter.ward_id).first()
        if ward_obj:
            ward_no = ward_obj.ward_no
            area_name = ward_obj.area_name
    
    has_doc = voter.id_document_path is not None
    extracted = voter.extracted_fields or {}
    has_constituency = bool(extracted.get("assembly_constituency"))
    has_part = extracted.get("part_number") is not None
    
    upload_status = "PENDING"
    if voter.verification_status == VerificationStatus.APPROVED:
        upload_status = "APPROVED"
    elif voter.verification_status == VerificationStatus.REJECTED:
        upload_status = "REJECTED"
    elif voter.verification_status == VerificationStatus.NEEDS_ADMIN_REVIEW:
        upload_status = "PENDING"
    
    needs_part_no = has_doc and has_constituency and not has_part and ward_no is None
    eligible = voter.verification_status == VerificationStatus.APPROVED and ward_no is not None
    
    return VoterStatusResponse(
        eligible=eligible,
        constituency_code=constituency_code,
        constituency_name=constituency_name,
        ward_no=ward_no,
        area_name=area_name,
        upload_status=upload_status,
        needs_part_no=needs_part_no
    )

limiter = Limiter(key_func=get_remote_address)

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg"}
MAX_FILE_SIZE = 5 * 1024 * 1024

OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5
OTP_COOLDOWN_SECONDS = 60
TOKEN_EXPIRY_MINUTES = 30

def find_ward_by_constituency_and_part(db: Session, constituency_code: str, part_number: int):
    """Find ward based on constituency code and polling part number."""
    constituency = db.query(Constituency).filter(
        Constituency.assembly_constituency_code == constituency_code
    ).first()
    
    if not constituency:
        return None, None
    
    ward = db.query(Ward).filter(
        Ward.constituency_id == constituency.id,
        Ward.polling_part_start <= part_number,
        Ward.polling_part_end >= part_number
    ).first()
    
    return constituency, ward

async def validate_image_file(file: UploadFile) -> tuple[bytes, str]:
    """Validate and read an image file."""
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No file provided")
    
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PNG, JPG, and JPEG files are allowed"
        )
    
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size must be less than {MAX_FILE_SIZE // (1024*1024)}MB"
        )
    
    magic_bytes = content[:8]
    is_png = magic_bytes[:8] == b'\x89PNG\r\n\x1a\n'
    is_jpg = magic_bytes[:2] == b'\xff\xd8'
    
    if not (is_png or is_jpg):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image file. Only PNG and JPEG images are allowed."
        )
    
    return content, file_ext

@router.post("/voter/upload-id", response_model=UploadIDResponse)
@limiter.limit("5/minute")
async def upload_id(
    request: Request,
    front_file: UploadFile = File(..., alias="front_file"),
    back_file: Optional[UploadFile] = File(None, alias="back_file"),
    part_no: Optional[int] = Form(None),
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    if voter.verification_status == VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your ID has already been verified. Cannot re-upload."
        )
    
    front_content, front_ext = await validate_image_file(front_file)
    
    back_content = None
    back_ext = None
    if back_file and back_file.filename:
        back_content, back_ext = await validate_image_file(back_file)

    extracted = await extract_voter_card_details(front_content, back_content)
    
    if not extracted.get("is_valid_voter_id", False):
        error_msg = extracted.get("error") or extracted.get("validation_notes") or "Not a valid Voter ID card"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"ID Verification Failed: {error_msg}"
        )
    
    epic_hash = extracted.get("epic_hash")
    if epic_hash:
        existing_voter = db.query(Voter).filter(
            Voter.epic_hash == epic_hash,
            Voter.id != voter.id
        ).first()
        
        if existing_voter:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This Voter ID card has already been registered with another account. Each Voter ID can only be used once."
            )
    
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    
    front_filename = f"{uuid.uuid4()}_front{front_ext}"
    front_filepath = os.path.join(UPLOAD_DIR, front_filename)
    with open(front_filepath, "wb") as f:
        f.write(front_content)
    
    doc_paths = [front_filename]
    
    if back_content and back_ext:
        back_filename = f"{uuid.uuid4()}_back{back_ext}"
        back_filepath = os.path.join(UPLOAD_DIR, back_filename)
        with open(back_filepath, "wb") as f:
            f.write(back_content)
        doc_paths.append(back_filename)
    
    voter.id_document_path = ",".join(doc_paths)
    voter.extracted_fields = extracted
    voter.ocr_confidence = extracted.get("confidence_score", 0)
    
    if extracted.get("epic_hash"):
        voter.epic_hash = extracted["epic_hash"]
    
    constituency = None
    ward = None
    needs_admin_review = False
    
    constituency_name = extracted.get("assembly_constituency")
    part_number_raw = extracted.get("part_number")
    
    part_number = None
    if part_number_raw is not None:
        try:
            part_number = int(part_number_raw)
        except (ValueError, TypeError):
            part_number = None
    
    if part_number is None and part_no is not None:
        part_number = part_no
    
    if constituency_name and part_number is not None:
        constituency_code = parse_constituency_code(constituency_name)
        if constituency_code:
            constituency, ward = find_ward_by_constituency_and_part(db, constituency_code, part_number)
    
    ocr_confidence = extracted.get("confidence_score", 0)
    high_confidence = ocr_confidence >= 0.5
    
    if ward and constituency:
        voter.constituency_id = constituency.id
        voter.ward_id = ward.id
        voter.ward = f"Ward-{ward.ward_no}"
        
        if DEMO_AUTO_APPROVE and high_confidence:
            voter.verification_status = VerificationStatus.APPROVED
        elif DEMO_AUTO_APPROVE:
            voter.verification_status = VerificationStatus.APPROVED
            needs_admin_review = True
        else:
            voter.verification_status = VerificationStatus.PENDING
    else:
        first_constituency = db.query(Constituency).first()
        if first_constituency:
            first_ward = db.query(Ward).filter(Ward.constituency_id == first_constituency.id).first()
            if first_ward:
                voter.constituency_id = first_constituency.id
                voter.ward_id = first_ward.id
                voter.ward = f"Ward-{first_ward.ward_no}"
        
        needs_admin_review = True
        if DEMO_AUTO_APPROVE:
            voter.verification_status = VerificationStatus.APPROVED
        else:
            voter.verification_status = VerificationStatus.NEEDS_ADMIN_REVIEW
    
    db.commit()
    
    extracted_details = ExtractedVoterDetails(
        epic_masked=extracted.get("epic_masked"),
        name=extracted.get("name"),
        father_or_husband_name=extracted.get("father_or_husband_name"),
        gender=extracted.get("gender"),
        date_of_birth=extracted.get("date_of_birth"),
        age=extracted.get("age"),
        address=extracted.get("address"),
        assembly_constituency=extracted.get("assembly_constituency"),
        part_number=extracted.get("part_number"),
        confidence_score=extracted.get("confidence_score")
    )
    
    ward_obj = db.query(Ward).filter(Ward.id == voter.ward_id).first() if voter.ward_id else None
    const_obj = db.query(Constituency).filter(Constituency.id == voter.constituency_id).first() if voter.constituency_id else None
    
    return UploadIDResponse(
        message="ID document verified successfully. You are now authorized to vote." if voter.verification_status == VerificationStatus.APPROVED else "ID uploaded. Awaiting admin review.",
        extracted_details=extracted_details,
        assigned_ward=voter.ward,
        assigned_area=ward_obj.area_name if ward_obj else None,
        constituency_name=const_obj.assembly_constituency_name if const_obj else None,
        needs_admin_review=needs_admin_review
    )

@router.post("/voter/request-otp", response_model=OTPResponse)
@limiter.limit("3/minute")
async def request_otp(
    request: Request,
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    check_election_open()
    
    if voter.verification_status != VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your ID must be verified before requesting OTP"
        )
    
    if voter.voted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You have already voted"
        )
    
    if voter.token_issued:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Voting token has already been issued"
        )
    
    recent_otp = db.query(OTPRecord).filter(
        OTPRecord.voter_id == voter.id,
        OTPRecord.created_at > datetime.utcnow() - timedelta(seconds=OTP_COOLDOWN_SECONDS)
    ).first()
    
    if recent_otp:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Please wait {OTP_COOLDOWN_SECONDS} seconds before requesting a new OTP"
        )
    
    db.query(OTPRecord).filter(OTPRecord.voter_id == voter.id).delete()
    
    otp = generate_otp()
    otp_hash = hash_value(otp)
    
    otp_record = OTPRecord(
        voter_id=voter.id,
        otp_hash=otp_hash,
        expires_at=datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES),
        attempts=0
    )
    db.add(otp_record)
    db.commit()
    
    if DEBUG:
        print(f"[DEBUG] OTP for voter {voter.id}: {otp}")
        return OTPResponse(message="OTP sent successfully", otp=otp)
    
    return OTPResponse(message="OTP sent successfully")

@router.post("/voter/verify-otp", response_model=VerifyOTPResponse)
@limiter.limit("10/minute")
async def verify_otp(
    request: Request,
    otp_data: VerifyOTPRequest,
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    check_election_open()
    
    if voter.verification_status != VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your ID must be verified"
        )
    
    if voter.voted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You have already voted"
        )
    
    if voter.token_issued:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Voting token has already been issued"
        )
    
    otp_record = db.query(OTPRecord).filter(
        OTPRecord.voter_id == voter.id,
        OTPRecord.expires_at > datetime.utcnow()
    ).first()
    
    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid OTP found. Please request a new one."
        )
    
    if otp_record.attempts >= OTP_MAX_ATTEMPTS:
        db.delete(otp_record)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum OTP attempts exceeded. Please request a new OTP."
        )
    
    otp_record.attempts = int(otp_record.attempts) + 1
    
    if not verify_hash(otp_data.otp, str(otp_record.otp_hash)):
        db.commit()
        remaining = OTP_MAX_ATTEMPTS - int(otp_record.attempts)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid OTP. {remaining} attempts remaining."
        )
    
    db.delete(otp_record)
    db.commit()
    
    return VerifyOTPResponse(message="OTP verified successfully", verified=True)

@router.post("/voter/issue-token", response_model=IssueTokenResponse)
@limiter.limit("5/minute")
async def issue_token(
    request: Request,
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    check_election_open()
    
    if voter.verification_status != VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your ID must be verified"
        )
    
    if voter.voted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You have already voted"
        )
    
    if voter.token_issued:
        expired_token = db.query(VoteToken).filter(
            VoteToken.voter_id == voter.id,
            VoteToken.used == False,
            VoteToken.expires_at < datetime.utcnow()
        ).first()
        
        if not expired_token:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Voting token has already been issued and is still valid. Each voter can only use one token."
            )
        db.delete(expired_token)
    
    existing_otp = db.query(OTPRecord).filter(OTPRecord.voter_id == voter.id).first()
    if existing_otp:
        db.delete(existing_otp)
    
    token = generate_token()
    token_hash = hash_value(token)
    
    vote_token = VoteToken(
        voter_id=voter.id,
        token_hash=token_hash,
        expires_at=datetime.utcnow() + timedelta(minutes=TOKEN_EXPIRY_MINUTES)
    )
    db.add(vote_token)
    
    voter.token_issued = True
    db.commit()
    
    if DEBUG:
        print(f"[DEBUG] Token issued for voter {voter.id}")
    
    return IssueTokenResponse(
        message="Voting token issued. This token can only be used once and will expire.",
        token=token,
        expires_in_minutes=TOKEN_EXPIRY_MINUTES
    )

@router.get("/voter/candidates", response_model=list[CandidateResponse])
async def get_candidates(
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    if voter.verification_status != VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your ID must be verified to view candidates"
        )
    
    if not voter.ward:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ward not assigned. Please contact admin."
        )
    
    candidates = db.query(Candidate).filter(Candidate.ward == voter.ward).all()
    
    return candidates

@router.get("/voter/ward-candidates", response_model=list[WardCandidateResponse])
async def get_ward_candidates(
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    """Get candidates for voter's assigned ward (new electoral system)."""
    if voter.verification_status != VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your ID must be verified to view candidates"
        )
    
    if not voter.ward_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ward not assigned. Please upload your ID document."
        )
    
    ward_candidates = db.query(WardCandidate).filter(
        WardCandidate.ward_id == voter.ward_id,
        WardCandidate.active == True
    ).all()
    
    result = []
    for wc in ward_candidates:
        politician = db.query(Politician).filter(Politician.id == wc.politician_id).first()
        if politician:
            result.append(WardCandidateResponse(
                id=wc.id,
                politician_name=politician.name,
                party=politician.party,
                symbol=politician.symbol,
                manifesto=wc.manifesto
            ))
    
    return result

@router.post("/voter/cast-vote", response_model=CastVoteResponse)
@limiter.limit("5/minute")
async def cast_vote(
    request: Request,
    vote_data: CastVoteRequest,
    voter: Voter = Depends(get_current_voter),
    db: Session = Depends(get_db)
):
    check_election_open()
    
    if voter.verification_status != VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your ID must be verified"
        )
    
    if voter.voted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You have already voted"
        )
    
    if not voter.ward:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ward not assigned"
        )
    
    vote_token = db.query(VoteToken).filter(
        VoteToken.voter_id == voter.id,
        VoteToken.used == False
    ).first()
    
    if not vote_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid voting token found"
        )
    
    if vote_token.expires_at < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Voting token has expired"
        )
    
    if not verify_hash(vote_data.token, str(vote_token.token_hash)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid voting token"
        )
    
    ward_candidate = None
    legacy_candidate = None
    
    if voter.ward_id and vote_data.ward_candidate_id:
        from uuid import UUID as PyUUID
        try:
            wc_uuid = PyUUID(vote_data.ward_candidate_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid ward candidate ID format"
            )
        
        ward_candidate = db.query(WardCandidate).filter(
            WardCandidate.id == wc_uuid,
            WardCandidate.ward_id == voter.ward_id,
            WardCandidate.active == True
        ).first()
        
        if not ward_candidate:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid candidate for your ward"
            )
    elif vote_data.candidate_id:
        legacy_candidate = db.query(Candidate).filter(
            Candidate.id == vote_data.candidate_id,
            Candidate.ward == voter.ward
        ).first()
        
        if not legacy_candidate:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid candidate for your ward"
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No candidate selected"
        )
    
    try:
        receipt_hash = generate_receipt_hash()
        voted_at = datetime.utcnow()
        
        vote = Vote(
            ward=voter.ward,
            ward_candidate_id=ward_candidate.id if ward_candidate else None,
            candidate_id=legacy_candidate.id if legacy_candidate else None,
            receipt_hash=receipt_hash,
            voted_at=voted_at
        )
        db.add(vote)
        
        vote_token.used = True
        voter.voted = True
        voter.voted_at = voted_at
        voter.receipt_hash = str(receipt_hash)
        
        db.commit()
        
        return CastVoteResponse(
            message="Vote cast successfully",
            receipt_hash=str(receipt_hash),
            voted_at=voted_at,
            ward=str(voter.ward)
        )
    except Exception as e:
        db.rollback()
        import traceback
        print(f"[ERROR] Cast vote failed: {str(e)}")
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to cast vote: {str(e)}"
        )
