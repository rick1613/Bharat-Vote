from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, Enum as SQLEnum, JSON, Float, CheckConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from .db import Base
import enum
import uuid

class VerificationStatus(str, enum.Enum):
    NONE = "NONE"
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    NEEDS_ADMIN_REVIEW = "NEEDS_ADMIN_REVIEW"

class ElectionType(str, enum.Enum):
    MUNICIPAL = "MUNICIPAL"
    PANCHAYAT = "PANCHAYAT"

class ElectionStatus(str, enum.Enum):
    UPCOMING = "UPCOMING"
    LIVE = "LIVE"
    CLOSED = "CLOSED"

class Constituency(Base):
    __tablename__ = "constituencies"
    
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    state = Column(String(100), nullable=False)
    district = Column(String(100), nullable=False)
    assembly_constituency_code = Column(String(20), unique=True, nullable=False)
    assembly_constituency_name = Column(String(200), nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    wards = relationship("Ward", back_populates="constituency", cascade="all, delete-orphan")
    elections = relationship("Election", back_populates="constituency", cascade="all, delete-orphan")

class Ward(Base):
    __tablename__ = "wards"
    
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    constituency_id = Column(PG_UUID(as_uuid=True), ForeignKey("constituencies.id", ondelete="CASCADE"), nullable=False)
    ward_no = Column(Integer, nullable=False)
    area_name = Column(String(200), nullable=False)
    polling_part_start = Column(Integer, nullable=False)
    polling_part_end = Column(Integer, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    
    __table_args__ = (
        CheckConstraint('polling_part_start <= polling_part_end', name='check_polling_parts'),
    )
    
    constituency = relationship("Constituency", back_populates="wards")
    candidates = relationship("WardCandidate", back_populates="ward", cascade="all, delete-orphan")

class Politician(Base):
    __tablename__ = "politicians"
    
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    party = Column(String(100), nullable=False)
    symbol = Column(String(100), nullable=False)
    profile_image = Column(String(500), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    
    candidacies = relationship("WardCandidate", back_populates="politician")

class WardCandidate(Base):
    __tablename__ = "ward_candidates"
    
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    politician_id = Column(PG_UUID(as_uuid=True), ForeignKey("politicians.id", ondelete="RESTRICT"), nullable=False)
    ward_id = Column(PG_UUID(as_uuid=True), ForeignKey("wards.id", ondelete="CASCADE"), nullable=False)
    election_type = Column(SQLEnum(ElectionType), nullable=False)
    manifesto = Column(Text, nullable=True)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    
    politician = relationship("Politician", back_populates="candidacies")
    ward = relationship("Ward", back_populates="candidates")

class Election(Base):
    __tablename__ = "elections"
    
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    election_name = Column(String(255), nullable=False)
    election_type = Column(SQLEnum(ElectionType), nullable=False)
    constituency_id = Column(PG_UUID(as_uuid=True), ForeignKey("constituencies.id", ondelete="CASCADE"), nullable=False)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    status = Column(SQLEnum(ElectionStatus), default=ElectionStatus.UPCOMING)
    created_at = Column(DateTime, server_default=func.now())
    
    constituency = relationship("Constituency", back_populates="elections")

class Voter(Base):
    __tablename__ = "voters"
    
    id = Column(Integer, primary_key=True, index=True)
    identifier = Column(String(255), unique=True, nullable=False, index=True)
    identifier_type = Column(String(20), nullable=False)
    verification_status = Column(SQLEnum(VerificationStatus), default=VerificationStatus.NONE)
    id_document_path = Column(String(500), nullable=True)
    
    epic_hash = Column(String(64), nullable=True, index=True)
    extracted_fields = Column(JSON, nullable=True)
    ocr_confidence = Column(Float, nullable=True)
    
    constituency_id = Column(PG_UUID(as_uuid=True), ForeignKey("constituencies.id"), nullable=True)
    ward_id = Column(PG_UUID(as_uuid=True), ForeignKey("wards.id"), nullable=True)
    ward = Column(String(100), nullable=True)
    
    voted = Column(Boolean, default=False)
    token_issued = Column(Boolean, default=False)
    voted_at = Column(DateTime, nullable=True)
    receipt_hash = Column(String(64), nullable=True, unique=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

class OTPRecord(Base):
    __tablename__ = "otp_records"
    
    id = Column(Integer, primary_key=True, index=True)
    voter_id = Column(Integer, ForeignKey("voters.id"), nullable=False)
    otp_hash = Column(String(128), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    attempts = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())

class VoteToken(Base):
    __tablename__ = "vote_tokens"
    
    id = Column(Integer, primary_key=True, index=True)
    voter_id = Column(Integer, ForeignKey("voters.id"), unique=True, nullable=False)
    token_hash = Column(String(128), unique=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())

class Vote(Base):
    __tablename__ = "votes"
    
    id = Column(Integer, primary_key=True, index=True)
    ward = Column(String(100), nullable=False)
    ward_candidate_id = Column(PG_UUID(as_uuid=True), ForeignKey("ward_candidates.id"), nullable=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=True)
    receipt_hash = Column(String(64), unique=True, nullable=False)
    voted_at = Column(DateTime, server_default=func.now())

class Candidate(Base):
    __tablename__ = "candidates"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    party = Column(String(255), nullable=False)
    ward = Column(String(100), nullable=False, index=True)
    symbol = Column(String(100), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

class News(Base):
    __tablename__ = "news"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    content = Column(Text, nullable=False)
    published = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

class AdminAuditLog(Base):
    __tablename__ = "admin_audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    action = Column(String(100), nullable=False)
    target_voter_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
