# Bharat Vote

A secure, transparent, and accessible electronic voting system for India.

## Features

- **Secure Authentication**: JWT-based login with email/phone
- **ID Verification**: Upload Aadhaar/Voter ID for admin verification
- **OTP Verification**: Secure OTP system with rate limiting
- **One-Time Tokens**: Unique voting tokens that can only be used once
- **Anonymous Voting**: Votes are stored without linking to voter identity
- **Vote Receipts**: Unique receipt hash for vote confirmation
- **Live Results**: Real-time election results with auto-refresh
- **Admin Dashboard**: Voter verification, news management, results viewing

## Tech Stack

### Backend
- FastAPI (Python)
- PostgreSQL with SQLAlchemy ORM
- JWT Authentication
- Rate Limiting with SlowAPI

### Frontend
- React (Vite)
- Tailwind CSS
- React Router
- Axios

## Security Features

- IDOR Protection: All endpoints derive voter identity from JWT
- Hashed OTPs and Tokens
- Rate Limiting on sensitive endpoints
- CORS protection
- Atomic database transactions
- One-way locks (verified → token issued → voted)
- Anonymous vote storage

## Running the Application

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret key for JWT tokens
- `ADMIN_KEY`: Admin authentication key
- `DEBUG`: Enable debug mode (true/false)
- `ELECTION_OPEN`: Allow voting operations (true/false)
- `FRONTEND_URL`: Frontend URL for CORS

## Admin Access

Default admin key: `bharat-vote-admin-key-2024`

## Voting Flow

1. **Login**: Enter email or phone number
2. **Upload ID**: Submit Aadhaar or Voter ID image
3. **Admin Verification**: Wait for admin approval and ward assignment
4. **Request OTP**: Get one-time password for verification
5. **Get Token**: Receive unique voting token after OTP verification
6. **Cast Vote**: Select candidate and submit vote with token
7. **Receipt**: View anonymous vote receipt

## API Endpoints

### Public
- `GET /news` - Get news articles
- `GET /results` - Get election results

### Auth
- `POST /auth/login` - Login with email/phone

### Voter (JWT Required)
- `GET /voter/me` - Get voter details
- `POST /voter/upload-id` - Upload ID document
- `POST /voter/request-otp` - Request OTP
- `POST /voter/verify-otp` - Verify OTP
- `POST /voter/issue-token` - Get voting token
- `GET /voter/candidates` - Get candidates for ward
- `POST /voter/cast-vote` - Submit vote
- `GET /voter/my-vote` - Get vote details

### Admin (X-Admin-Key Required)
- `GET /admin/voters` - List all voters
- `POST /admin/verify-voter` - Approve/reject voter
- `GET /admin/results` - Get detailed results
- `POST /admin/news` - Create news article
