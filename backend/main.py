from fastapi import FastAPI, HTTPException, Body, UploadFile, File, Form, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import List
import random
import string
import os
import uuid
from datetime import datetime
import re
from passlib.context import CryptContext
from bson import ObjectId

from database import patient_collection, user_collection
from database import appointments_collection, patients_seen_collection, doc_submissions_collection, visit_history_collection
from models import (
    NewPatient,
    PatientInDB,
    ReceptionistEncounter,
    Demographics,
    ContactInfo,
    EmergencyContact,
    History,
    InitialComplaint,
    NewUser,
    UserInDB,
    ALLOWED_ROLES,
    InvestigationsModel,
    DoctorEncounterModel,
    VisitRecordBase,
    VisitRecordInDB,
)

app = FastAPI()


@app.get("/health")
def health_check():
    return {"status": "ok"}

# --- CORS Middleware ---
# For local development allow all origins to avoid CORS blocking from various dev servers.
# Narrow this before deploying to production.
origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def generate_registration_id():
    """Generates a random registration ID."""
    prefix = "REG"
    year = "2025"
    random_part = ''.join(random.choices(string.digits, k=6))
    return f"{prefix}-{year}-{random_part}"

@app.get("/")
def read_root():
    return {"message": "Welcome to the EMR Dashboard API"}

# --- API Endpoints ---

@app.post("/patients/new", response_model=PatientInDB)
async def create_new_patient(patient_data: NewPatient = Body(...)):
    """
    Creates a new patient record. Used by receptionists.
    """
    details = patient_data.patientDetails

    # Validate required fields
    if not all([details.name, details.password, details.phone]):
        raise HTTPException(status_code=400, detail="Name, password, and phone are required fields.")

    # Separate emergency contact info
    emergency_parts = details.emergencyContact.split('-', 1)
    emergency_name = emergency_parts[0].strip() if emergency_parts else ""
    emergency_phone = emergency_parts[1].strip() if len(emergency_parts) > 1 else ""

    # --- Duplicate checks ---
    # If an email is provided, ensure it's not already registered (case-insensitive)
    email = (details.email or "").strip()
    if email:
        # Use a case-insensitive regex match on contactInfo.email
        escaped = re.escape(email)
        existing_by_email = patient_collection.find_one({"contactInfo.email": {"$regex": f"^{escaped}$", "$options": "i"}})
        if existing_by_email:
            raise HTTPException(status_code=409, detail="A patient with this email already exists.")

    # Construct the document to be saved in the database
    patient_dict = {
        "name": details.name,
        "demographics": Demographics(
            age=int(details.age) if details.age.isdigit() else 0,
            sex=details.sex,
            bloodType=details.bloodType
        ).model_dump(),
        "contactInfo": ContactInfo(
            phone=details.phone,
            email=details.email,
            address=details.address
        ).model_dump(),
        "emergencyContact": EmergencyContact(
            name=emergency_name,
            phone=emergency_phone
        ).model_dump(),
        "allergies": [s.strip() for s in details.allergies.split(',') if s.strip()],
        "history": History(
            **patient_data.presentingComplaints.history.model_dump(),
            medical=patient_data.medicalHistory.medical,
            surgical=patient_data.medicalHistory.surgical,
            family=patient_data.medicalHistory.familyHistory
        ).model_dump(),
        # Persist any drug/medication history supplied by the receptionist form.
        "drugHistory": patient_data.drugHistory if hasattr(patient_data, 'drugHistory') else {},
    }

    # Hash the password
    hashed_password = pwd_context.hash(details.password)
    patient_dict["hashed_password"] = hashed_password

    # Generate a unique registration ID
    patient_dict["registrationId"] = generate_registration_id()
    # Creation timestamp
    patient_dict["created_at"] = datetime.utcnow().isoformat()

    # Create the initial encounter from the receptionist's data
    # Include both complaints and complaint history in the encounter
    initial_encounter = {
        "date": datetime.utcnow().isoformat(),
        "doctor": "Reception",
        "type": "receptionist_initial",
        "presentingComplaints": [c.model_dump() if hasattr(c, 'model_dump') else c for c in patient_data.presentingComplaints.complaints],
        "complaintHistory": patient_data.presentingComplaints.history.model_dump() if hasattr(patient_data.presentingComplaints, 'history') else {}
    }
    patient_dict["encounters"] = [initial_encounter]

    # Insert into the database
    new_patient = patient_collection.insert_one(patient_dict)

    # Retrieve the newly created document to return it
    created_patient = patient_collection.find_one({"_id": new_patient.inserted_id})

    if created_patient:
        # Normalize history year fields so Pydantic validators that expect the
        # alias `year` will find the value. Some parts of the code/db store
        # the field as `diagnosedYear` or `procedureYear` which causes
        # validation errors when building `PatientInDB`.
        hist = created_patient.get("history") or {}
        # medical items: diagnosedYear -> year
        for m in hist.get("medical", []):
            if isinstance(m, dict) and "diagnosedYear" in m and "year" not in m:
                m["year"] = m.pop("diagnosedYear")
        # surgical items: procedureYear -> year
        for s in hist.get("surgical", []):
            if isinstance(s, dict) and "procedureYear" in s and "year" not in s:
                s["year"] = s.pop("procedureYear")

        created_patient["history"] = hist

        # Build a sanitized payload matching PatientInDB to avoid validation
        # errors caused by unexpected/missing keys in the raw DB document.
        sanitized = {
            "_id": created_patient.get("_id"),
            "registrationId": created_patient.get("registrationId"),
            "name": created_patient.get("name"),
            "hashed_password": created_patient.get("hashed_password") or created_patient.get("hashedPassword") or "",
            "demographics": created_patient.get("demographics") or {},
            "contactInfo": created_patient.get("contactInfo") or {},
            "emergencyContact": created_patient.get("emergencyContact") or {},
            "allergies": created_patient.get("allergies") or [],
            "documents_id": created_patient.get("documents_id") or [],
            "documents": created_patient.get("documents") or [],
            "drugHistory": created_patient.get("drugHistory"),
            "doctor": created_patient.get("doctor"),
            "history": created_patient.get("history") or {},
            "encounters": created_patient.get("encounters") or [],
        }

        return PatientInDB(**sanitized)
    
    raise HTTPException(status_code=500, detail="Failed to create patient.")


@app.patch("/patients/{registration_id}")
async def update_patient(registration_id: str, patient_data: dict = Body(...), updated_by: str | None = None):
    """
    Update an existing patient record. Used by receptionist after booking appointment or by roles to update cards.
    Transforms the frontend data structure to the backend database structure and merges with existing data.
    """
    # Find patient by registration_id
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient with registration ID {registration_id} not found.")
    
    # Transform frontend structure to database structure
    # The frontend sends: { patientDetails, presentingComplaints, medicalHistory, drugHistory }
    # The database stores: { name, demographics, contactInfo, emergencyContact, history, drugHistory, encounters }
    update_dict = {}
    
    # Handle patientDetails -> demographics, contactInfo, emergencyContact, name
    if "patientDetails" in patient_data and patient_data["patientDetails"]:
        details = patient_data["patientDetails"]
        if details.get("name"):
            update_dict["name"] = details["name"]
        if details.get("age") or details.get("sex") or details.get("bloodType"):
            update_dict["demographics"] = {
                "age": int(details["age"]) if str(details.get("age")).isdigit() else 0,
                "sex": details.get("sex", ""),
                "bloodType": details.get("bloodType", "")
            }
        if details.get("phone") or details.get("email") or details.get("address"):
            update_dict["contactInfo"] = {
                "phone": details.get("phone", ""),
                "email": details.get("email", ""),
                "address": details.get("address", "")
            }
        if details.get("emergencyContact"):
            emergency_parts = details["emergencyContact"].split('-', 1)
            emergency_name = emergency_parts[0].strip() if emergency_parts else ""
            emergency_phone = emergency_parts[1].strip() if len(emergency_parts) > 1 else ""
            update_dict["emergencyContact"] = {
                "name": emergency_name,
                "phone": emergency_phone
            }
        if details.get("allergies"):
            allergies_list = [s.strip() for s in details["allergies"].split(',') if s.strip()] if isinstance(details["allergies"], str) else details.get("allergies", [])
            update_dict["allergies"] = allergies_list
    
    # Handle presentingComplaints -> encounters
    if "presentingComplaints" in patient_data and patient_data["presentingComplaints"]:
        presenting = patient_data["presentingComplaints"]
        # Store in encounters array as a new encounter
        encounter_entry = {
            "date": datetime.utcnow().isoformat(),
            "doctor": updated_by or "Receptionist",
            "type": "receptionist_update",
            "presentingComplaints": presenting.get("complaints", []),
            "complaintHistory": presenting.get("history", {})
        }
        # We'll use $push below to add this to encounters
        # For now, store flag for later processing
        update_dict["_encounter_to_push"] = encounter_entry
    
    # Handle medicalHistory -> history
    if "medicalHistory" in patient_data and patient_data["medicalHistory"]:
        med_hist = patient_data["medicalHistory"]
        if med_hist.get("medical") or med_hist.get("surgical") or med_hist.get("familyHistory") or med_hist.get("socialHistory"):
            history_update = {
                "medical": med_hist.get("medical", []),
                "surgical": med_hist.get("surgical", []),
                "family": med_hist.get("familyHistory", ""),
                "socialHistory": med_hist.get("socialHistory", {})
            }
            # Merge with existing history
            existing_history = patient.get("history", {})
            existing_history.update(history_update)
            update_dict["history"] = existing_history
    
    # Handle drugHistory directly
    if "drugHistory" in patient_data and patient_data["drugHistory"]:
        update_dict["drugHistory"] = patient_data["drugHistory"]
    
    # Prepare MongoDB update operations
    set_updates = {k: v for k, v in update_dict.items() if k != "_encounter_to_push"}
    push_updates = {}
    
    if "_encounter_to_push" in update_dict:
        push_updates["encounters"] = update_dict["_encounter_to_push"]
    
    # Also push a general update encounter if any data changed
    if set_updates:
        if not push_updates:
            push_updates["encounters"] = {
                "date": datetime.utcnow(),
                "doctor": updated_by or "Receptionist",
                "type": "receptionist_update",
                "details": {"fieldsUpdated": list(set_updates.keys())}
            }
    
    if set_updates or push_updates:
        update_ops = {}
        if set_updates:
            update_ops["$set"] = set_updates
        if push_updates:
            update_ops["$push"] = push_updates
        
        if update_ops:
            patient_collection.update_one(
                {"registrationId": registration_id},
                update_ops
            )
    
    # Fetch updated document
    updated_patient = patient_collection.find_one({"registrationId": registration_id})
    
    if updated_patient:
        # Sanitize and return
        def sanitize(obj):
            if isinstance(obj, dict):
                out = {}
                for k, v in obj.items():
                    if isinstance(v, ObjectId):
                        out[k] = str(v)
                    elif isinstance(v, datetime):
                        out[k] = v.isoformat()
                    else:
                        out[k] = sanitize(v)
                return out
            elif isinstance(obj, list):
                return [sanitize(x) for x in obj]
            else:
                return obj
        
        return sanitize(updated_patient)
    
    raise HTTPException(status_code=500, detail="Failed to update patient.")


@app.post("/users/new")
async def create_new_user(user_data: NewUser = Body(...)):
    """
    Creates a new user account. Roles must be one of the ALLOWED_ROLES.
    """
    username = (user_data.username or "").strip()
    role = (user_data.role or "").strip().upper()

    if not username or not user_data.password:
        raise HTTPException(status_code=400, detail="username and password are required")

    if role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail=f"role must be one of: {', '.join(sorted(ALLOWED_ROLES))}")

    # Check uniqueness
    if user_collection.find_one({"username": username}):
        raise HTTPException(status_code=409, detail="username already exists")

    hashed = pwd_context.hash(user_data.password)

    user_doc = {
        "username": username,
        "full_name": user_data.full_name or "",
        "hashed_password": hashed,
        "role": role,
        "created_at": __import__('datetime').datetime.utcnow(),
    }

    res = user_collection.insert_one(user_doc)
    created = user_collection.find_one({"_id": res.inserted_id})
    if created:
        return UserInDB(**created)

    raise HTTPException(status_code=500, detail="Failed to create user")


@app.get("/users")
async def list_users(role: str | None = None):
    """Return users. If role is provided, filter by role (case-insensitive).
    Example: /users?role=DOCTOR
    """
    query = {}
    if role:
        query["role"] = {"$regex": f"^{role}$", "$options": "i"}

    cursor = user_collection.find(query, {"username": 1, "full_name": 1, "role": 1})
    out = []
    for u in cursor:
        out.append({
            "username": u.get("username"),
            "full_name": u.get("full_name") or u.get("username"),
            "role": u.get("role"),
        })
    return {"users": out}



@app.post("/auth/login")
async def login(credentials: dict = Body(...)):
    """Simple login endpoint: accepts { username, password, role? } and returns basic user info on success.
    If a role is provided, the endpoint ensures the stored user role matches the requested role.
    This is minimal and does not issue JWTs yet — it returns 200 with username and role.
    """
    username = (credentials.get("username") or "").strip()
    password = credentials.get("password") or ""
    requested_role = (credentials.get("role") or "").strip().upper()

    if not username or not password:
        raise HTTPException(status_code=400, detail="username and password required")

    user = user_collection.find_one({"username": username})
    if not user:
        raise HTTPException(status_code=401, detail="invalid credentials")

    # Verify password
    if not pwd_context.verify(password, user.get("hashed_password", "")):
        raise HTTPException(status_code=401, detail="invalid credentials")

    stored_role = (user.get("role") or "").strip().upper()
    if requested_role:
        # If user supplied a role during sign-in, ensure it matches the stored role
        if requested_role != stored_role:
            raise HTTPException(status_code=401, detail="role does not match credentials")

    # Return basic user info (no token yet)
    return {
        "username": user.get("username"),
        "full_name": user.get("full_name"),
        "role": stored_role
    }



@app.post("/patients/{registration_id}/documents")
async def upload_patient_documents(registration_id: str, files: list[UploadFile] = File(...), uploaded_by: str = Form(None)):
    """Upload one or more files and attach them to the patient document identified by registration_id.
    Files are saved under backend/uploads/{registration_id}/ and metadata is pushed into patient.documents.
    """
    # Find the patient
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    upload_root = os.path.join(os.getcwd(), 'backend', 'uploads', registration_id)
    os.makedirs(upload_root, exist_ok=True)

    saved_docs = []
    for f in files:
        # safe filename generation
        file_id = str(uuid.uuid4())
        filename = f.filename
        _, ext = os.path.splitext(filename)
        safe_name = f"{file_id}{ext}"
        path = os.path.join(upload_root, safe_name)

        # write file to disk
        with open(path, 'wb') as out_file:
            content = await f.read()
            out_file.write(content)

        # build metadata
        metadata = {
            "id": file_id,
            "name": filename,
            "stored_name": safe_name,
            "path": path,
            "size": len(content),
            "type": ext.lower().lstrip('.'),
            "uploadedDate": datetime.utcnow().isoformat(),
            "uploadedBy": uploaded_by or "Reception",
        }

        # push into DB
        patient_collection.update_one({"registrationId": registration_id}, {"$push": {"documents": metadata}})
        saved_docs.append(metadata)

    return {"saved": saved_docs}


@app.get("/patients/{registration_id}/documents")
async def get_patient_documents(registration_id: str):
    """Return stored document metadata for a given patient registration id."""
    patient = patient_collection.find_one({"registrationId": registration_id}, {"documents": 1})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    docs = patient.get("documents") or []
    # sanitize documents for JSON
    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if isinstance(v, ObjectId):
                    out[k] = str(v)
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        elif isinstance(obj, datetime):
            return obj.isoformat()
        else:
            return obj

    return {"documents": sanitize(docs)}


@app.get("/patients/recent")
async def get_most_recent_patient():
    """Return the most recently created patient record."""
    doc = patient_collection.find_one(sort=[('created_at', -1)])
    if not doc:
        raise HTTPException(status_code=404, detail="No patients found")

    def sanitize(obj):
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
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    return sanitize(doc)

# Search patients by name or email (case-insensitive). Returns a list of lightweight
# documents suitable for showing search results in the UI.
@app.get("/patients/search")
async def search_patients(q: str | None = None, limit: int = 20):
    """Search patients by name or contact email. If q is None or empty returns an empty list.
    Uses case-insensitive anchored regex to match exact or prefix queries.
    """
    if not q or not q.strip():
        return {"results": []}

    # Build a case-insensitive regex that matches anywhere in the name or exact email
    term = q.strip()
    # Escape user input for regex safety
    try:
        import re as _re
        escaped = _re.escape(term)
    except Exception:
        escaped = term

    # Search name (contains) OR contactInfo.email (case-insensitive exact/prefix)
    regex_name = {"$regex": escaped, "$options": "i"}
    regex_email = {"$regex": f"^{escaped}$", "$options": "i"}

    cursor = patient_collection.find(
        {"$or": [{"name": regex_name}, {"contactInfo.email": regex_email}]},
        {"name": 1, "registrationId": 1, "contactInfo.email": 1, "created_at": 1}
    ).limit(limit)

    results = []
    for doc in cursor:
        # extract phone and profilePic if present
        contact = doc.get("contactInfo") or {}
        phone = contact.get("phone")
        # Fallback: some records store phone under emergencyContact or other keys
        if not phone:
            ec = doc.get("emergencyContact") or {}
            phone = ec.get("phone") or ec.get("contact") or None
        profile_pic = doc.get("profilePic") or doc.get("profile_pic")

        # derive a last visit date from encounters if available
        last_visit = None
        encs = doc.get("encounters") or []
        if isinstance(encs, list) and len(encs) > 0:
            try:
                # Prefer the last encounter's date if present
                lv = encs[-1].get("date")
                if hasattr(lv, 'isoformat'):
                    last_visit = lv.isoformat()
                else:
                    last_visit = str(lv)
            except Exception:
                last_visit = None
        # If no last visit found, fall back to created_at if available
        if not last_visit:
            last_visit = doc.get("created_at")
        results.append({
            "_id": str(doc.get("_id")),  # patient ObjectId as string
            "patient_name": doc.get("name"),
            "name": doc.get("name"),
            "registrationId": doc.get("registrationId"),
            "registration_id": doc.get("registrationId"),
            "email": contact.get("email"),
            "phone": phone,
            "profilePic": profile_pic,
            "created_at": doc.get("created_at"),
            "lastVisit": last_visit,
        })

    return {"patients": results}


@app.put("/patients/{registration_id}/investigations")
async def upsert_patient_investigations(registration_id: str, investigations: InvestigationsModel = Body(...), updated_by: str | None = None):
    """Insert or update investigation sections (optometry, ophthalmicInvestigations,
    iop, systemic) for the patient identified by registration_id.
    The frontend can send one or more of these sections; the endpoint will set
    the provided fields under patient.investigations and push an encounter entry.
    """
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    set_updates = {}
    print(f"[OPD Save] Received investigations for {registration_id}: optometry={bool(investigations.optometry)}, iop={bool(investigations.iop)}, ophthalmic={bool(investigations.ophthalmicInvestigations)}, systemic={bool(investigations.systemic)}")
    
    if investigations.optometry is not None:
        set_updates["investigations.optometry"] = investigations.optometry
    if investigations.ophthalmicInvestigations is not None:
        set_updates["investigations.ophthalmicInvestigations"] = investigations.ophthalmicInvestigations
    if investigations.iop is not None:
        set_updates["investigations.iop"] = investigations.iop
    if investigations.systemic is not None:
        set_updates["investigations.systemic"] = investigations.systemic

    if not set_updates:
        print(f"[OPD Save] No investigation data provided for {registration_id}")
        raise HTTPException(status_code=400, detail="No investigation data provided")

    print(f"[OPD Save] Updating fields: {list(set_updates.keys())}")
    
    # Prepare an encounter log for audit/history
    encounter_entry = {
        "date": datetime.utcnow().isoformat(),
        "doctor": updated_by or "OPD",
        "type": "investigation_update",
        "details": {
            "fieldsUpdated": list(set_updates.keys())
        }
    }

    update_ops = {"$set": set_updates, "$push": {"encounters": encounter_entry}}
    result = patient_collection.update_one({"registrationId": registration_id}, update_ops)
    print(f"[OPD Save] Update result - matched: {result.matched_count}, modified: {result.modified_count}")

    # Return the updated fields
    updated = patient_collection.find_one({"registrationId": registration_id}, {"investigations": 1, "registrationId":1})

    # sanitize before returning
    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if isinstance(v, ObjectId):
                    out[k] = str(v)
                elif isinstance(v, datetime):
                    out[k] = v.isoformat()
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    return sanitize(updated)


@app.put("/patients/{registration_id}/doctor")
async def upsert_patient_doctor(
    registration_id: str,
    doctor_payload: DoctorEncounterModel = Body(...),
    updated_by: str | None = None,
    auto_save_visit: bool = True
):
    """Store doctor-entered examination/prescription data under patient.doctor and push an encounter.
    The payload is intentionally permissive (dicts) to match the investigations approach used for OPD.
    
    If auto_save_visit is True (default), this will also create a visit history record.
    """
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # Build a list of provided top-level doctor keys so we can both persist the
    # full doctor payload and record which subfields were updated for the encounter.
    provided_keys = []
    for key in ("examination", "prescription", "specialExamination", "investigationsSurgeries"):
        if getattr(doctor_payload, key, None) is not None:
            provided_keys.append(key)

    if not provided_keys:
        raise HTTPException(status_code=400, detail="No doctor data provided")

    # Persist the entire doctor payload under patient.doctor so the frontend's
    # permissive dictionary structure is kept intact. Use model_dump() to get
    # a plain dict that can be stored directly in MongoDB.
    set_updates = {"doctor": doctor_payload.model_dump()}

    encounter_entry = {
        "date": datetime.utcnow(),
        "doctor": updated_by or "Doctor",
        "type": "doctor_update",
        "details": {"fieldsUpdated": [f"doctor.{k}" for k in provided_keys]}
    }

    update_ops = {"$set": set_updates, "$push": {"encounters": encounter_entry}}
    patient_collection.update_one({"registrationId": registration_id}, update_ops)

    # Get updated patient data
    updated_patient = patient_collection.find_one({"registrationId": registration_id})
    
    # Auto-save visit if enabled
    visit_info = None
    if auto_save_visit:
        try:
            visit_number = get_next_visit_number(registration_id, visit_history_collection)
            visit_record = create_visit_record(
                registration_id=registration_id,
                patient_name=updated_patient.get("name", ""),
                patient_data=updated_patient,
                visit_number=visit_number,
                staff_info={"doctor": updated_by or "Doctor"}
            )
            result = visit_history_collection.insert_one(visit_record)
            visit_info = {
                "visit_id": str(result.inserted_id),
                "visit_number": visit_number,
                "saved": True
            }
        except Exception as e:
            print(f"Warning: Could not auto-save visit: {e}")
            visit_info = {"saved": False, "error": str(e)}

    updated = patient_collection.find_one({"registrationId": registration_id}, {"doctor": 1, "registrationId":1})

    def sanitize(obj):
        if isinstance(obj, dict):
            out = {}
            for k, v in obj.items():
                if isinstance(v, ObjectId):
                    out[k] = str(v)
                elif isinstance(v, datetime):
                    out[k] = v.isoformat()
                else:
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    response = sanitize(updated)
    if visit_info:
        response["visit_history"] = visit_info
    
    return response


@app.get("/patients/{registration_id}")
async def get_patient_by_registration(registration_id: str):
    """Return the full patient document for a given registration id (sanitized for JSON)."""
    doc = patient_collection.find_one({"registrationId": registration_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Patient not found")

    def sanitize(obj):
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
                    out[k] = sanitize(v)
            return out
        elif isinstance(obj, list):
            return [sanitize(x) for x in obj]
        else:
            return obj

    return sanitize(doc)


# --- Appointments endpoints ---
from models import AppointmentBase, AppointmentInDB
from zoneinfo import ZoneInfo


@app.post("/appointments", response_model=AppointmentInDB)
async def create_appointment(appointment: AppointmentBase = Body(...)):
    """Create a new appointment. If patient_id is not provided (new patient),
    automatically create a patient record in the patients collection.
    Incoming appointment_datetime is expected to be an ISO string in local/IST time.
    """
    patient_id = appointment.patient_id
    registration_id = appointment.registration_id
    
    # If this is a new patient (no patient_id provided), create patient record
    if not patient_id and appointment.patient_name.strip():
        try:
            # Generate registration ID
            from datetime import datetime as dt
            reg_id = f"REG-{dt.now().strftime('%Y')}-{int(dt.now().timestamp()) % 1000000}"
            
            # Create minimal patient record
            new_patient = {
                "name": appointment.patient_name,
                "registrationId": reg_id,
                "contactInfo": {
                    "phone": appointment.patient_phone or "",
                    "email": appointment.patient_email or "",
                    "address": ""
                },
                "demographics": {
                    "age": 0,
                    "sex": "",
                    "bloodType": ""
                },
                "created_at": datetime.utcnow().isoformat(),
                "encounters": [],
                "investigations": {},
                "medications": {},
                "allergies": [],
            }
            
            result = patient_collection.insert_one(new_patient)
            patient_id = str(result.inserted_id)
            registration_id = reg_id
        except Exception as e:
            print(f"Warning: Could not create patient record: {e}")
            # Continue without patient_id - appointment will still be created
            pass
    
    # parse incoming datetime
    try:
        dt = datetime.fromisoformat(appointment.appointment_datetime)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid datetime format; use ISO format")

    # If naive, assume IST
    if dt.tzinfo is None:
        ist = ZoneInfo("Asia/Kolkata")
        dt = dt.replace(tzinfo=ist)

    # store as UTC
    dt_utc = dt.astimezone(ZoneInfo("UTC"))

    doc = {
        "patient_name": appointment.patient_name,
        "problem": appointment.problem,
        "doctor_name": appointment.doctor_name,
        "receptionist_name": appointment.receptionist_name,
        "appointment_datetime": dt_utc.isoformat(),
        "appointment_datetime_local": appointment.appointment_datetime,
        "patient_id": patient_id,  # link to patient record (newly created or existing)
        "registration_id": registration_id,  # quick reference
        "created_at": datetime.utcnow().isoformat(),
    }

    res = appointments_collection.insert_one(doc)
    created = appointments_collection.find_one({"_id": res.inserted_id})
    if created:
        # convert ObjectId -> str for returning
        created["_id"] = str(created["_id"])
        return AppointmentInDB(**created)

    raise HTTPException(status_code=500, detail="Failed to create appointment")


@app.get("/appointments")
async def list_appointments():
    """Return all appointments. Frontend can filter by role as needed."""
    cursor = appointments_collection.find().sort("created_at", -1)
    out = []
    for a in cursor:
        # sanitize
        a["_id"] = str(a["_id"]) if isinstance(a.get("_id"), ObjectId) else a.get("_id")
        out.append(a)
    return {"appointments": out}


@app.patch("/appointments/{appointment_id}/seen")
async def mark_appointment_seen(appointment_id: str):
    """Mark an appointment as seen/served.
    Sets `seen: True` and `seen_at` timestamp.
    """
    try:
        oid = ObjectId(appointment_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid appointment id")

    res = appointments_collection.update_one({"_id": oid}, {"$set": {"seen": True, "seen_at": datetime.utcnow().isoformat()}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")

    updated = appointments_collection.find_one({"_id": oid})
    if updated:
        updated["_id"] = str(updated["_id"]) if isinstance(updated.get("_id"), ObjectId) else updated.get("_id")
        return {"appointment": updated}

    raise HTTPException(status_code=500, detail="Failed to update appointment")


@app.patch("/appointments/{appointment_id}/unseen")
async def mark_appointment_unseen(appointment_id: str):
    """Mark an appointment as not seen (revert seen status).
    Sets `seen: False` and clears `seen_at` timestamp.
    """
    try:
        oid = ObjectId(appointment_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid appointment id")

    res = appointments_collection.update_one({"_id": oid}, {"$set": {"seen": False, "seen_at": None}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")

    updated = appointments_collection.find_one({"_id": oid})
    if updated:
        updated["_id"] = str(updated["_id"]) if isinstance(updated.get("_id"), ObjectId) else updated.get("_id")
        return {"appointment": updated}

    raise HTTPException(status_code=500, detail="Failed to update appointment")


@app.delete("/appointments/{appointment_id}")
async def delete_appointment(appointment_id: str):
    """Delete an appointment completely from the database."""
    try:
        oid = ObjectId(appointment_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid appointment id")

    res = appointments_collection.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")

    return {"message": "Appointment deleted successfully"}


@app.post("/patients-seen")
async def save_patient_seen(appointment_id: str):
    """Save a seen appointment to the patients_seen collection.
    This is called when the receptionist clicks 'done' on an appointment.
    """
    try:
        oid = ObjectId(appointment_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid appointment id")

    # Get the appointment details
    appointment = appointments_collection.find_one({"_id": oid})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    # Create a record in patients_seen with the appointment data plus seen timestamp
    seen_record = {
        "appointment_id": str(appointment.get("_id")),
        "patient_name": appointment.get("patient_name"),
        "problem": appointment.get("problem"),
        "doctor_name": appointment.get("doctor_name"),
        "receptionist_name": appointment.get("receptionist_name"),
        "appointment_datetime": appointment.get("appointment_datetime"),
        "appointment_datetime_local": appointment.get("appointment_datetime_local"),
        "created_at": appointment.get("created_at"),
        "seen_at": datetime.utcnow().isoformat()
    }

    result = patients_seen_collection.insert_one(seen_record)
    seen_record["_id"] = str(result.inserted_id)

    return {"message": "Patient marked as seen and saved", "record": seen_record}


@app.get("/patients-seen")
async def list_patients_seen():
    """Return all seen patients, ordered by seen_at descending (latest first)."""
    cursor = patients_seen_collection.find().sort("seen_at", -1)
    out = []
    for record in cursor:
        record["_id"] = str(record["_id"]) if isinstance(record.get("_id"), ObjectId) else record.get("_id")
        out.append(record)
    return {"patients_seen": out}


@app.post("/doc-submissions")
async def upload_document_submission(
    registration_id: str = Form(...),
    doc_name: str = Form(...),
    file: UploadFile = File(...),
    image_data: str | None = Form(None),
    patient_name: str | None = Form(None),
    patient_age: str | None = Form(None),
    patient_phone: str | None = Form(None)
):
    """
    Handle document/image uploads for a patient.
    Stores file on disk and creates submission record in MongoDB with patient details.
    If image_data is provided (base64), it will be stored in the database.
    """
    print(f"Received doc submission: registration_id={registration_id}, doc_name={doc_name}, file={file.filename}")
    
    # Verify patient exists
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient with registration_id {registration_id} not found")
    
    try:
        # Create uploads directory if it doesn't exist
        upload_dir = f"backend/uploads/{registration_id}"
        os.makedirs(upload_dir, exist_ok=True)
        
        # Save file with unique name
        file_ext = os.path.splitext(file.filename)[1]
        timestamp_str = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        unique_filename = f"{doc_name}_{timestamp_str}{file_ext}"
        file_path = os.path.join(upload_dir, unique_filename)
        
        # Read and save file content
        contents = await file.read()
        with open(file_path, "wb") as f:
            f.write(contents)
        
        print(f"File saved to {file_path}")
        
        # Create submission record in MongoDB
        submission_record = {
            "registration_id": registration_id,
            "doc_name": doc_name,
            "file_name": file.filename,
            "file_path": file_path,
            "file_size_bytes": len(contents),
            "doctor_username": None,
            "submission_type": "document",
            "timestamp": datetime.utcnow().isoformat(),
            # Patient details
            "patient_details": {
                "name": patient_name or patient.get("name"),
                "age": patient_age,
                "phone": patient_phone
            }
        }
        
        # If image_data is provided (base64 string), store it
        if image_data:
            submission_record["image_data"] = image_data
            print(f"Image data (base64) stored in submission record")
        
        result = doc_submissions_collection.insert_one(submission_record)
        submission_record["_id"] = str(result.inserted_id)
        
        print(f"Document saved to MongoDB with ID: {result.inserted_id}")
        
        return {
            "message": "Document uploaded successfully",
            "submission_id": str(result.inserted_id),
            "file_path": file_path
        }
    
    except Exception as e:
        print(f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error uploading document: {str(e)}")


# --- Visit History Endpoints ---
from visit_utils import create_visit_record, get_next_visit_number, sanitize_for_json
from pdf_generator import generate_visit_pdf, get_visit_pdf_path


@app.post("/patients/{registration_id}/complete-visit")
async def complete_visit(
    registration_id: str,
    staff_info: dict = Body(default={})
):
    """
    Mark a visit as complete and save it to visit history.
    This creates a snapshot of the current patient data as a historical record.
    The main patient record can then be updated for the next visit.
    
    Body should contain:
    {
        "receptionist": "username",
        "opd_staff": "username", 
        "doctor": "username"
    }
    """
    # Get current patient data
    patient = patient_collection.find_one({"registrationId": registration_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Get next visit number
    visit_number = get_next_visit_number(registration_id, visit_history_collection)
    
    # Create visit record
    visit_record = create_visit_record(
        registration_id=registration_id,
        patient_name=patient.get("name", ""),
        patient_data=patient,
        visit_number=visit_number,
        staff_info=staff_info
    )
    
    # Save to visit history collection
    result = visit_history_collection.insert_one(visit_record)
    
    return {
        "message": "Visit completed and saved to history",
        "visit_id": str(result.inserted_id),
        "visit_number": visit_number,
        "registration_id": registration_id
    }


@app.get("/patients/{registration_id}/visit-history")
async def get_visit_history(registration_id: str):
    """
    Retrieve all past visits for a patient.
    Returns visits in reverse chronological order (most recent first).
    """
    visits = list(visit_history_collection.find(
        {"registration_id": registration_id}
    ).sort("visit_date", -1))
    
    if not visits:
        return {"visits": [], "total_visits": 0}
    
    # Sanitize all visits
    sanitized_visits = [sanitize_for_json(v) for v in visits]
    
    return {
        "visits": sanitized_visits,
        "total_visits": len(sanitized_visits),
        "registration_id": registration_id
    }


@app.get("/patients/{registration_id}/visits/{visit_number}")
async def get_specific_visit(registration_id: str, visit_number: int):
    """
    Retrieve a specific visit by visit number.
    """
    visit = visit_history_collection.find_one({
        "registration_id": registration_id,
        "visit_number": visit_number
    })
    
    if not visit:
        raise HTTPException(
            status_code=404,
            detail=f"Visit {visit_number} not found for patient {registration_id}"
        )
    
    return sanitize_for_json(visit)


@app.get("/patients/{registration_id}/visit-summary")
async def get_visit_summary(registration_id: str):
    """
    Get a summary of all visits for a patient (lightweight, for UI lists).
    Returns only essential info: visit number, date, doctor, and PDF status.
    """
    visits = list(visit_history_collection.find(
        {"registration_id": registration_id},
        {
            "visit_number": 1,
            "visit_date": 1,
            "doctor": 1,
            "pdf_generated": 1,
            "pdf_path": 1
        }
    ).sort("visit_date", -1))
    
    sanitized = [sanitize_for_json(v) for v in visits]
    
    return {
        "visits": sanitized,
        "total_visits": len(sanitized),
        "registration_id": registration_id
    }


@app.post("/patients/{registration_id}/visits/{visit_number}/generate-pdf")
async def generate_pdf_for_visit(registration_id: str, visit_number: int):
    """
    Generate a PDF document for a specific visit.
    Updates the visit record with PDF path and generation status.
    """
    # Get the visit data
    visit = visit_history_collection.find_one({
        "registration_id": registration_id,
        "visit_number": visit_number
    })
    
    if not visit:
        raise HTTPException(
            status_code=404,
            detail=f"Visit {visit_number} not found for patient {registration_id}"
        )
    
    # Check if PDF already exists
    if visit.get('pdf_generated') and visit.get('pdf_path'):
        pdf_path = visit['pdf_path']
        if os.path.exists(pdf_path):
            return {
                "message": "PDF already exists",
                "pdf_path": pdf_path,
                "visit_number": visit_number
            }
    
    # Generate PDF path
    pdf_path = get_visit_pdf_path(registration_id, visit_number)
    
    # Generate PDF
    success = generate_visit_pdf(visit, pdf_path)
    
    if not success:
        raise HTTPException(
            status_code=500,
            detail="Failed to generate PDF"
        )
    
    # Update visit record
    visit_history_collection.update_one(
        {"_id": visit["_id"]},
        {"$set": {
            "pdf_generated": True,
            "pdf_path": pdf_path
        }}
    )
    
    return {
        "message": "PDF generated successfully",
        "pdf_path": pdf_path,
        "visit_number": visit_number,
        "registration_id": registration_id
    }


@app.get("/patients/{registration_id}/visits/{visit_number}/download-pdf")
async def download_visit_pdf(registration_id: str, visit_number: int):
    """
    Download the PDF for a specific visit.
    Generates the PDF if it doesn't exist yet.
    """
    from fastapi.responses import FileResponse
    
    # Get the visit
    visit = visit_history_collection.find_one({
        "registration_id": registration_id,
        "visit_number": visit_number
    })
    
    if not visit:
        raise HTTPException(
            status_code=404,
            detail=f"Visit {visit_number} not found"
        )
    
    pdf_path = visit.get('pdf_path')
    
    # If PDF doesn't exist, generate it
    if not pdf_path or not os.path.exists(pdf_path):
        pdf_path = get_visit_pdf_path(registration_id, visit_number)
        success = generate_visit_pdf(visit, pdf_path)
        
        if not success or not os.path.exists(pdf_path):
            raise HTTPException(
                status_code=500,
                detail="Failed to generate PDF"
            )
        
        # Update visit record
        visit_history_collection.update_one(
            {"_id": visit["_id"]},
            {"$set": {
                "pdf_generated": True,
                "pdf_path": pdf_path
            }}
        )
    
    # Return the PDF file
    return FileResponse(
        path=pdf_path,
        media_type='application/pdf',
        filename=f"Visit_{visit_number}_{registration_id}.pdf"
    )