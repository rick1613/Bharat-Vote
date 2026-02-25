"""
OCR Extraction Utilities for Voter ID Cards
Uses OpenAI Vision API to extract voter card details.
"""

import os
import re
import json
import base64
import hashlib
from openai import OpenAI

AI_INTEGRATIONS_OPENAI_API_KEY = os.environ.get("AI_INTEGRATIONS_OPENAI_API_KEY")
AI_INTEGRATIONS_OPENAI_BASE_URL = os.environ.get("AI_INTEGRATIONS_OPENAI_BASE_URL")

openai_client = OpenAI(
    api_key=AI_INTEGRATIONS_OPENAI_API_KEY,
    base_url=AI_INTEGRATIONS_OPENAI_BASE_URL
)

EXTRACTION_PROMPT = """Analyze this Indian Voter ID card (EPIC) image and extract the following information.
Return a JSON object with these fields:
{
    "is_valid_voter_id": boolean (true if this appears to be a genuine Indian Voter ID card),
    "epic_number": string or null (the EPIC/Voter ID number, format like ABC1234567),
    "name": string or null (voter's name),
    "father_or_husband_name": string or null (father's/husband's name),
    "gender": string or null ("Male", "Female", or "Other"),
    "date_of_birth": string or null (in YYYY-MM-DD format if visible),
    "age": integer or null,
    "address": string or null (full address as shown),
    "assembly_constituency": string or null (AC name or number),
    "part_number": integer or null (polling booth part number),
    "confidence_score": float (0-1, how confident you are in the extraction),
    "validation_notes": string (any issues or notes about the card)
}

Be precise with the EPIC number - it's usually a 10-character alphanumeric code.
Look for assembly constituency (विधानसभा निर्वाचन क्षेत्र) and part number (भाग संख्या).
If a field is not visible or unclear, set it to null."""

def hash_epic(epic_number: str) -> str:
    """Create SHA-256 hash of EPIC number for secure storage."""
    return hashlib.sha256(epic_number.upper().strip().encode()).hexdigest()

def mask_epic(epic_number: str) -> str:
    """Mask EPIC number for display (show first 4 and last 3 characters)."""
    if not epic_number or len(epic_number) < 7:
        return epic_number or ""
    return f"{epic_number[:4]}{'*' * (len(epic_number) - 7)}{epic_number[-3:]}"

async def extract_voter_card_details(front_image_bytes: bytes, back_image_bytes: bytes | None = None) -> dict:
    """
    Extract voter card details using OpenAI Vision API.
    Accepts front image (required) and back image (optional).
    
    Returns a dictionary with extracted fields, confidence score, and validation status.
    """
    try:
        base64_front = base64.b64encode(front_image_bytes).decode('utf-8')
        
        image_content = [
            {"type": "text", "text": EXTRACTION_PROMPT},
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:image/jpeg;base64,{base64_front}",
                },
            },
        ]
        
        if back_image_bytes:
            base64_back = base64.b64encode(back_image_bytes).decode('utf-8')
            image_content.append({
                "type": "image_url",
                "image_url": {
                    "url": f"data:image/jpeg;base64,{base64_back}",
                },
            })
            image_content[0] = {"type": "text", "text": EXTRACTION_PROMPT + "\n\nNote: Two images are provided - front and back of the voter ID card. Extract information from both images."}
        
        response = openai_client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "user",
                    "content": image_content,
                }
            ],
            response_format={"type": "json_object"},
            max_tokens=1000
        )
        
        content_str = response.choices[0].message.content
        if not content_str:
            return {
                "is_valid_voter_id": False,
                "error": "Empty response from AI",
                "confidence_score": 0
            }
        
        content_str = content_str.strip()
        if content_str.startswith("```"):
            content_str = re.sub(r'^```(?:json)?\s*', '', content_str)
            content_str = re.sub(r'\s*```$', '', content_str)
        
        result = json.loads(content_str)
        
        if result.get("epic_number"):
            result["epic_hash"] = hash_epic(result["epic_number"])
            result["epic_masked"] = mask_epic(result["epic_number"])
        
        return result
        
    except json.JSONDecodeError as e:
        return {
            "is_valid_voter_id": False,
            "error": f"Failed to parse AI response: {str(e)}",
            "confidence_score": 0
        }
    except Exception as e:
        return {
            "is_valid_voter_id": False,
            "error": f"Extraction failed: {str(e)}",
            "confidence_score": 0
        }

def calculate_confidence(extracted: dict) -> float:
    """
    Calculate confidence score based on how many required fields were extracted.
    """
    required_fields = ["epic_number", "name", "assembly_constituency", "part_number"]
    optional_fields = ["father_or_husband_name", "gender", "date_of_birth", "address"]
    
    required_score = sum(1 for f in required_fields if extracted.get(f)) / len(required_fields)
    optional_score = sum(1 for f in optional_fields if extracted.get(f)) / len(optional_fields)
    
    return round(0.7 * required_score + 0.3 * optional_score, 2)

def parse_constituency_code(constituency_name: str) -> str | None:
    """
    Try to extract constituency code from name.
    Example: "158 - Behala Paschim" -> "WB-158"
    """
    if not constituency_name:
        return None
    
    match = re.search(r'(\d+)', constituency_name)
    if match:
        return f"WB-{match.group(1)}"
    return None
