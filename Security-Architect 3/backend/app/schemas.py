from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, Any
from datetime import datetime
from uuid import UUID
from .models import VerificationStatus
import re

class LoginRequest(BaseModel):
    identifier: str
    
    @field_validator('identifier')
    @classmethod
    def validate_identifier(cls, v):
        v = v.strip().lower()
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        phone_pattern = r'^[6-9]\d{9}$'
        if not (re.match(email_pattern, v) or re.match(phone_pattern, v)):
            # Use a simpler error message that won't be as easily mangled into a complex object
            raise ValueError('Invalid email or 10-digit phone number')
        return v

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class VoterResponse(BaseModel):
    id: int
    identifier: str
    identifier_type: str
    verification_status: VerificationStatus
    ward: Optional[str] = None
    ward_id: Optional[UUID] = None
    constituency_id: Optional[UUID] = None
    voted: bool
    token_issued: bool
    voted_at: Optional[datetime] = None
    receipt_hash: Optional[str] = None
    extracted_fields: Optional[dict] = None
    ocr_confidence: Optional[float] = None
    
    class Config:
        from_attributes = True

class MyVoteResponse(BaseModel):
    verification_status: VerificationStatus
    ward: Optional[str] = None
    voted: bool
    voted_at: Optional[datetime] = None
    receipt_hash: Optional[str] = None

class OTPRequest(BaseModel):
    pass

class OTPResponse(BaseModel):
    message: str
    otp: Optional[str] = None

class VerifyOTPRequest(BaseModel):
    otp: str

class VerifyOTPResponse(BaseModel):
    message: str
    verified: bool

class IssueTokenResponse(BaseModel):
    message: str
    token: str
    expires_in_minutes: int

class CandidateResponse(BaseModel):
    id: int
    name: str
    party: str
    symbol: Optional[str] = None
    
    class Config:
        from_attributes = True

class CastVoteRequest(BaseModel):
    token: str
    candidate_id: Optional[int] = None
    ward_candidate_id: Optional[str] = None

class CastVoteResponse(BaseModel):
    message: str
    receipt_hash: str
    voted_at: datetime
    ward: str

class NewsResponse(BaseModel):
    id: int
    title: str
    content: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class NewsCreateRequest(BaseModel):
    title: str
    content: str

class ResultResponse(BaseModel):
    ward: str
    candidate_name: str
    party: str
    votes: int

class AdminVoterResponse(BaseModel):
    id: int
    identifier: str
    identifier_type: str
    verification_status: VerificationStatus
    ward: Optional[str] = None
    voted: bool
    token_issued: bool
    id_document_path: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class VerifyVoterRequest(BaseModel):
    voter_id: int
    action: str
    ward: Optional[str] = None
    
    @field_validator('action')
    @classmethod
    def validate_action(cls, v):
        if v not in ['approve', 'reject']:
            raise ValueError('Action must be approve or reject')
        return v

class MessageResponse(BaseModel):
    message: str

class ExtractedVoterDetails(BaseModel):
    epic_masked: Optional[str] = None
    name: Optional[str] = None
    father_or_husband_name: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    age: Optional[int] = None
    address: Optional[str] = None
    assembly_constituency: Optional[str] = None
    part_number: Optional[int] = None
    confidence_score: Optional[float] = None

class UploadIDResponse(BaseModel):
    message: str
    extracted_details: Optional[ExtractedVoterDetails] = None
    assigned_ward: Optional[str] = None
    assigned_area: Optional[str] = None
    constituency_name: Optional[str] = None
    needs_admin_review: bool = False

class WardCandidateResponse(BaseModel):
    id: UUID
    politician_name: str
    party: str
    symbol: str
    manifesto: Optional[str] = None
    
    class Config:
        from_attributes = True

class CastVoteNewRequest(BaseModel):
    token: str
    ward_candidate_id: UUID

class ConstituencyResponse(BaseModel):
    id: UUID
    state: str
    district: str
    assembly_constituency_code: str
    assembly_constituency_name: str
    
    class Config:
        from_attributes = True

class WardResponse(BaseModel):
    id: UUID
    ward_no: int
    area_name: str
    constituency_name: str
    
    class Config:
        from_attributes = True

class AdminVoterDetailResponse(BaseModel):
    id: int
    identifier: str
    identifier_type: str
    verification_status: VerificationStatus
    ward: Optional[str] = None
    ward_id: Optional[UUID] = None
    constituency_id: Optional[UUID] = None
    voted: bool
    token_issued: bool
    id_document_path: Optional[str] = None
    extracted_fields: Optional[dict] = None
    ocr_confidence: Optional[float] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class VoterStatusResponse(BaseModel):
    eligible: bool
    constituency_code: Optional[str] = None
    constituency_name: Optional[str] = None
    ward_no: Optional[int] = None
    area_name: Optional[str] = None
    upload_status: str
    needs_part_no: bool = False
