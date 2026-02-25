"""
Seed script for Bharat Vote Demo Data
Creates realistic Kolkata electoral data for demonstration.
DISCLAIMER: This is DEMONSTRATION data using fictional candidate assignments.
"""

import uuid
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from .models import Constituency, Ward, Politician, WardCandidate, Election, Candidate, ElectionType, ElectionStatus

DEMO_DATA = {
    "constituencies": [
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111111"),
            "state": "West Bengal",
            "district": "Kolkata",
            "assembly_constituency_code": "WB-158",
            "assembly_constituency_name": "Behala Paschim",
        },
        {
            "id": uuid.UUID("22222222-2222-2222-2222-222222222222"),
            "state": "West Bengal",
            "district": "Kolkata",
            "assembly_constituency_code": "WB-159",
            "assembly_constituency_name": "Behala Purba",
        },
        {
            "id": uuid.UUID("33333333-3333-3333-3333-333333333333"),
            "state": "West Bengal",
            "district": "Kolkata",
            "assembly_constituency_code": "WB-161",
            "assembly_constituency_name": "Rashbehari",
        },
        {
            "id": uuid.UUID("44444444-4444-4444-4444-444444444444"),
            "state": "West Bengal",
            "district": "Kolkata",
            "assembly_constituency_code": "WB-163",
            "assembly_constituency_name": "Jadavpur",
        },
        {
            "id": uuid.UUID("55555555-5555-5555-5555-555555555555"),
            "state": "West Bengal",
            "district": "Kolkata",
            "assembly_constituency_code": "WB-168",
            "assembly_constituency_name": "Kashipur-Belgachhia",
        },
    ],
    "wards": [
        # Behala Paschim (WB-158)
        {"id": uuid.UUID("aaaa1111-1111-1111-1111-111111111111"), "constituency_code": "WB-158", "ward_no": 126, "area_name": "Behala Chowrasta", "polling_part_start": 1, "polling_part_end": 6},
        {"id": uuid.UUID("aaaa2222-2222-2222-2222-222222222222"), "constituency_code": "WB-158", "ward_no": 127, "area_name": "Sakherbazar", "polling_part_start": 7, "polling_part_end": 12},
        {"id": uuid.UUID("aaaa3333-3333-3333-3333-333333333333"), "constituency_code": "WB-158", "ward_no": 128, "area_name": "Thakurpukur", "polling_part_start": 13, "polling_part_end": 18},
        # Behala Purba (WB-159)
        {"id": uuid.UUID("bbbb1111-1111-1111-1111-111111111111"), "constituency_code": "WB-159", "ward_no": 129, "area_name": "Joka", "polling_part_start": 1, "polling_part_end": 5},
        {"id": uuid.UUID("bbbb2222-2222-2222-2222-222222222222"), "constituency_code": "WB-159", "ward_no": 130, "area_name": "Parnasree", "polling_part_start": 6, "polling_part_end": 11},
        {"id": uuid.UUID("bbbb3333-3333-3333-3333-333333333333"), "constituency_code": "WB-159", "ward_no": 131, "area_name": "Barisha", "polling_part_start": 12, "polling_part_end": 17},
        # Rashbehari (WB-161)
        {"id": uuid.UUID("cccc1111-1111-1111-1111-111111111111"), "constituency_code": "WB-161", "ward_no": 87, "area_name": "Rashbehari Avenue", "polling_part_start": 1, "polling_part_end": 6},
        {"id": uuid.UUID("cccc2222-2222-2222-2222-222222222222"), "constituency_code": "WB-161", "ward_no": 88, "area_name": "Gariahat", "polling_part_start": 7, "polling_part_end": 13},
        {"id": uuid.UUID("cccc3333-3333-3333-3333-333333333333"), "constituency_code": "WB-161", "ward_no": 89, "area_name": "Ballygunge", "polling_part_start": 14, "polling_part_end": 20},
        # Jadavpur (WB-163)
        {"id": uuid.UUID("dddd1111-1111-1111-1111-111111111111"), "constituency_code": "WB-163", "ward_no": 95, "area_name": "Jadavpur", "polling_part_start": 1, "polling_part_end": 7},
        {"id": uuid.UUID("dddd2222-2222-2222-2222-222222222222"), "constituency_code": "WB-163", "ward_no": 96, "area_name": "Bijoygarh", "polling_part_start": 8, "polling_part_end": 14},
        {"id": uuid.UUID("dddd3333-3333-3333-3333-333333333333"), "constituency_code": "WB-163", "ward_no": 97, "area_name": "Regent Estate", "polling_part_start": 15, "polling_part_end": 21},
        # Kashipur-Belgachhia (WB-168)
        {"id": uuid.UUID("eeee1111-1111-1111-1111-111111111111"), "constituency_code": "WB-168", "ward_no": 1, "area_name": "Cossipore", "polling_part_start": 1, "polling_part_end": 6},
        {"id": uuid.UUID("eeee2222-2222-2222-2222-222222222222"), "constituency_code": "WB-168", "ward_no": 2, "area_name": "Belgachhia", "polling_part_start": 7, "polling_part_end": 12},
        {"id": uuid.UUID("eeee3333-3333-3333-3333-333333333333"), "constituency_code": "WB-168", "ward_no": 3, "area_name": "Tala", "polling_part_start": 13, "polling_part_end": 18},
    ],
    "politicians": [
        {"id": uuid.UUID("a1111111-1111-1111-1111-111111111111"), "name": "Arindam Sen", "party": "TDP", "symbol": "Flower"},
        {"id": uuid.UUID("a2222222-2222-2222-2222-222222222222"), "name": "Suman Chatterjee", "party": "BJPD", "symbol": "Lotus"},
        {"id": uuid.UUID("a3333333-3333-3333-3333-333333333333"), "name": "Rina Mukherjee", "party": "LFD", "symbol": "Gear"},
        {"id": uuid.UUID("a4444444-4444-4444-4444-444444444444"), "name": "Debashis Roy", "party": "IND", "symbol": "Star"},
        {"id": uuid.UUID("a5555555-5555-5555-5555-555555555555"), "name": "Ananya Ghosh", "party": "TDP", "symbol": "Flower"},
        {"id": uuid.UUID("a6666666-6666-6666-6666-666666666666"), "name": "Pratik Banerjee", "party": "BJPD", "symbol": "Lotus"},
        {"id": uuid.UUID("a7777777-7777-7777-7777-777777777777"), "name": "Soumya Das", "party": "LFD", "symbol": "Gear"},
        {"id": uuid.UUID("a8888888-8888-8888-8888-888888888888"), "name": "Kunal Dutta", "party": "IND", "symbol": "Star"},
    ],
}

def get_constituency_id_by_code(constituencies, code):
    for c in constituencies:
        if c["assembly_constituency_code"] == code:
            return c["id"]
    return None

def seed_electoral_data(db: Session):
    """Seed the database with demo electoral data."""
    
    existing = db.query(Constituency).first()
    if existing:
        print("Electoral demo data already seeded")
        return False
    
    constituency_map = {}
    for c_data in DEMO_DATA["constituencies"]:
        c = Constituency(**c_data)
        db.add(c)
        constituency_map[c_data["assembly_constituency_code"]] = c_data["id"]
    
    ward_map = {}
    for w_data in DEMO_DATA["wards"]:
        constituency_id = constituency_map.get(w_data["constituency_code"])
        if constituency_id:
            ward = Ward(
                id=w_data["id"],
                constituency_id=constituency_id,
                ward_no=w_data["ward_no"],
                area_name=w_data["area_name"],
                polling_part_start=w_data["polling_part_start"],
                polling_part_end=w_data["polling_part_end"],
            )
            db.add(ward)
            ward_map[w_data["ward_no"]] = w_data["id"]
    
    politician_map = {}
    politician_list = []
    for p_data in DEMO_DATA["politicians"]:
        p = Politician(**p_data)
        db.add(p)
        politician_map[p_data["name"]] = p_data["id"]
        politician_list.append(p_data)
    
    ward_nos = sorted(list(ward_map.keys()))
    
    for idx, ward_no in enumerate(ward_nos):
        ward_id = ward_map[ward_no]
        
        picks = [
            politician_list[idx % len(politician_list)],
            politician_list[(idx + 1) % len(politician_list)],
            politician_list[(idx + 2) % len(politician_list)],
        ]
        
        for politician in picks:
            wc = WardCandidate(
                id=uuid.uuid4(),
                politician_id=politician["id"],
                ward_id=ward_id,
                election_type=ElectionType.MUNICIPAL,
                manifesto=f"Demo manifesto: Ward {ward_no} civic improvements (roads, water, sanitation).",
                active=True,
            )
            db.add(wc)
            
            legacy_candidate = Candidate(
                name=politician["name"],
                party=politician["party"],
                symbol=politician["symbol"],
                ward=f"Ward-{ward_no}"
            )
            db.add(legacy_candidate)
    
    for c_data in DEMO_DATA["constituencies"]:
        election = Election(
            id=uuid.uuid4(),
            election_name=f"Municipal Election 2026 - {c_data['assembly_constituency_name']}",
            election_type=ElectionType.MUNICIPAL,
            constituency_id=c_data["id"],
            start_time=datetime.utcnow(),
            end_time=datetime.utcnow() + timedelta(days=7),
            status=ElectionStatus.LIVE,
        )
        db.add(election)
    
    db.commit()
    print("Electoral demo data seeded successfully!")
    return True

def clear_electoral_data(db: Session):
    """Clear all electoral demo data (for testing)."""
    db.query(WardCandidate).delete()
    db.query(Election).delete()
    db.query(Politician).delete()
    db.query(Ward).delete()
    db.query(Constituency).delete()
    db.query(Candidate).filter(Candidate.ward.like("Ward-%")).delete(synchronize_session=False)
    db.commit()
    print("Electoral demo data cleared")
