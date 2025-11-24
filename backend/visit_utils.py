"""
Utility functions for managing patient visit history and PDF generation
"""
from datetime import datetime
from typing import Dict, Any, Optional
from bson import ObjectId


def create_visit_record(
    registration_id: str,
    patient_name: str,
    patient_data: Dict[str, Any],
    visit_number: int,
    staff_info: Optional[Dict[str, str]] = None
) -> Dict[str, Any]:
    """
    Create a visit record from current patient data.
    This snapshots the patient's current state as a historical visit.
    
    Args:
        registration_id: Patient's registration ID
        patient_name: Patient's name
        patient_data: Complete patient data from database
        visit_number: Sequential visit number (1, 2, 3, etc.)
        staff_info: Dictionary with 'receptionist', 'opd_staff', 'doctor' keys
    
    Returns:
        Dictionary containing the visit record
    """
    staff = staff_info or {}
    
    visit_record = {
        "registration_id": registration_id,
        "patient_name": patient_name,
        "visit_date": datetime.utcnow(),
        "visit_number": visit_number,
        
        # Staff involved
        "receptionist": staff.get("receptionist"),
        "opd_staff": staff.get("opd_staff"),
        "doctor": staff.get("doctor"),
        
        # Snapshot of patient data at time of visit
        "patient_demographics": patient_data.get("demographics"),
        "presenting_complaints": patient_data.get("presentingComplaints"),
        "vital_signs": patient_data.get("vitalSigns"),
        
        # Investigation data
        "optometry": patient_data.get("investigations", {}).get("optometry"),
        "iop": patient_data.get("investigations", {}).get("iop"),
        "ophthalmic_investigations": patient_data.get("investigations", {}).get("ophthalmicInvestigations"),
        "systemic_investigations": patient_data.get("investigations", {}).get("systemic"),
        
        # Doctor examination data
        "ophthalmologist_examination": patient_data.get("doctor", {}).get("examination"),
        "special_examination": patient_data.get("doctor", {}).get("specialExamination"),
        "medications_prescribed": patient_data.get("doctor", {}).get("prescription"),
        "investigations_surgeries": patient_data.get("doctor", {}).get("investigationsSurgeries"),
        
        # Documents
        "documents_uploaded": patient_data.get("documents", []),
        
        # PDF status
        "pdf_generated": False,
        "pdf_path": None,
    }
    
    return visit_record


def get_next_visit_number(registration_id: str, visit_collection) -> int:
    """
    Get the next visit number for a patient.
    
    Args:
        registration_id: Patient's registration ID
        visit_collection: MongoDB collection for visit history
    
    Returns:
        Next visit number (1 if no previous visits)
    """
    latest_visit = visit_collection.find_one(
        {"registration_id": registration_id},
        sort=[("visit_number", -1)]
    )
    
    if latest_visit:
        return latest_visit.get("visit_number", 0) + 1
    return 1


def sanitize_for_json(obj):
    """Convert MongoDB objects to JSON-serializable format"""
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if k == '_id' and isinstance(v, ObjectId):
                out['id'] = str(v)
            elif isinstance(v, ObjectId):
                out[k] = str(v)
            elif isinstance(v, datetime):
                out[k] = v.isoformat()
            else:
                out[k] = sanitize_for_json(v)
        return out
    elif isinstance(obj, list):
        return [sanitize_for_json(x) for x in obj]
    else:
        return obj
