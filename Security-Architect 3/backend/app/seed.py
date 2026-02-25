from sqlalchemy.orm import Session
from .models import Candidate, News
from .db import SessionLocal

def seed_database():
    db = SessionLocal()
    try:
        existing_candidates = db.query(Candidate).first()
        if existing_candidates:
            print("Database already seeded")
            return
        
        wards = ["Ward-1", "Ward-2", "Ward-3", "Ward-4", "Ward-5"]
        parties = [
            ("Bharatiya Janata Party", "BJP", "Lotus"),
            ("Indian National Congress", "INC", "Hand"),
            ("Aam Aadmi Party", "AAP", "Broom"),
            ("All India Trinamool Congress", "AITC", "Flowers"),
        ]
        
        candidates = []
        for ward in wards:
            for party_name, short_name, symbol in parties:
                candidate = Candidate(
                    name=f"{short_name} Candidate - {ward}",
                    party=party_name,
                    ward=ward,
                    symbol=symbol
                )
                candidates.append(candidate)
        
        db.add_all(candidates)
        
        news_items = [
            News(
                title="Bharat Vote System Launched",
                content="The new Bharat Vote electronic voting system has been launched to ensure fair and transparent elections across all wards. This system implements multiple layers of security to protect voter privacy and election integrity."
            ),
            News(
                title="Voter Registration Now Open",
                content="Citizens can now register to vote by uploading their Aadhaar or Voter ID. After verification by election officials, you will be assigned to your ward and can participate in the upcoming elections."
            ),
            News(
                title="Election Security Measures",
                content="Our voting system uses end-to-end encryption, one-time tokens, and anonymous vote storage to ensure your vote remains secret while being accurately counted."
            ),
        ]
        
        db.add_all(news_items)
        db.commit()
        
        print(f"Seeded {len(candidates)} candidates and {len(news_items)} news items")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
