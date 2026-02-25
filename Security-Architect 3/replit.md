# Bharat Vote - Secure Electronic Voting System

## Project Overview
Bharat Vote is a full-stack electronic voting application with a FastAPI backend and React frontend. It implements secure voting with anonymous vote storage, one-time tokens, AI-powered ID verification, OCR-based voter card extraction, and automatic ward assignment.

**DISCLAIMER**: This is a DEMONSTRATION system using mock electoral data for academic/college demo purposes only.

## Architecture

### Backend (FastAPI + PostgreSQL)
- **Location**: `backend/`
- **Entry Point**: `backend/app/main.py`
- **Database**: PostgreSQL (via SQLAlchemy ORM)
- **Authentication**: JWT tokens
- **Rate Limiting**: SlowAPI
- **AI Integration**: OpenAI GPT-5 for ID verification and OCR extraction

### Frontend (React + Vite)
- **Location**: `frontend/`
- **Styling**: Tailwind CSS with government theme (saffron, white, green)
- **State Management**: React Context for auth
- **API Communication**: Axios with proxy to backend

## Key Files

### Backend
- `backend/app/main.py` - FastAPI app with routes and middleware
- `backend/app/models.py` - SQLAlchemy database models (includes electoral models)
- `backend/app/security.py` - JWT, OTP, and token utilities
- `backend/app/ocr_utils.py` - AI-powered OCR extraction for voter ID cards
- `backend/app/seed_demo_data.py` - Demo electoral data seeding
- `backend/app/routes/` - API route handlers

### Frontend
- `frontend/src/App.jsx` - Main app with routing
- `frontend/src/context/AuthContext.jsx` - Authentication context
- `frontend/src/pages/` - Page components
- `frontend/src/utils/api.js` - API client

## Database Models

### Electoral System (New)
- **Constituency** - State, district, assembly constituency info
- **Ward** - Ward number, area name, polling part ranges (for auto-assignment)
- **Politician** - Politician info with party and symbol
- **WardCandidate** - Links politicians to wards for specific elections
- **Election** - Election metadata with status

### Voting System
- **Voter** - Extended with OCR fields (epic_hash, extracted_fields, ocr_confidence, ward_id, constituency_id)
- **Vote** - Supports both legacy candidate_id and new ward_candidate_id
- **VoteToken** - One-time voting tokens
- **OTPRecord** - OTP for verification

## Environment Variables
- `DATABASE_URL` - PostgreSQL connection
- `JWT_SECRET` - JWT signing key
- `ADMIN_KEY` - Admin authentication (default: bharat-vote-admin-key-2024)
- `DEBUG` - Enable debug logging (shows OTP in response)
- `ELECTION_OPEN` - Control voting availability
- `DEMO_AUTO_APPROVE` - Auto-approve voters after OCR (default: true)
- `AI_INTEGRATIONS_OPENAI_API_KEY` - OpenAI API key (managed by Replit)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` - OpenAI base URL (managed by Replit)

## Security Features
- IDOR protection (all endpoints derive identity from JWT)
- Hashed OTPs with TTL and attempt limits
- One-time voting tokens
- Anonymous vote storage
- Rate limiting on sensitive endpoints
- CORS protection
- EPIC number stored as SHA-256 hash only

## OCR & AI Features
- AI-powered voter ID validation (detects if image is genuine EPIC card)
- Automatic extraction of voter details:
  - EPIC number (stored as hash, displayed masked)
  - Name, Father/Husband name
  - Gender, Date of Birth, Age
  - Assembly Constituency
  - Polling Part Number
  - Address
- Confidence score calculation
- Automatic ward assignment based on constituency and polling part

## Demo Data (West Bengal)
The system seeds realistic Indian electoral demo data:
- 3 Constituencies: Behala Paschim, Behala Purba, Barrackpore
- 14 Wards with polling part ranges
- 9 Politicians from TMC, BJP, CPI(M), INC
- Multiple candidates per ward
- Live municipal elections

## Voting Workflow
1. Login with email/phone
2. Upload Voter ID card (EPIC)
3. AI verifies card and extracts details via OCR
4. Ward automatically assigned based on constituency/part
5. Request OTP → Verify OTP
6. Issue one-time token
7. Cast vote with token (ward-specific candidates)
8. Receive anonymous receipt hash

## Running Locally
1. Backend runs on port 8000
2. Frontend runs on port 5000 with proxy to backend
3. Database is PostgreSQL

## Recent Changes (January 2026)
- Added electoral database schema (constituencies, wards, politicians, candidates, elections)
- Implemented OCR extraction using OpenAI Vision API
- Added automatic ward assignment based on extracted constituency and polling part
- Created demo data seeding for West Bengal constituencies
- Updated frontend to display extracted voter details
- Enhanced admin dashboard with OCR data view
- Added EPIC hash storage for secure ID deduplication
