# Visit History & Patient Record Management System

## Overview

This system preserves historical patient visit data instead of overwriting it when a returning patient comes in. Each visit creates a permanent record that can be exported as a PDF.

## Key Features

### 1. **Automatic Visit History Creation**
- When a doctor saves patient data, a visit record is automatically created
- Each visit is stored with a unique visit number (1st, 2nd, 3rd visit, etc.)
- Patient demographics are updated, but all previous visit data is preserved

### 2. **Complete Visit Snapshots**
Each visit record captures:
- Patient demographics at time of visit
- Presenting complaints
- Vital signs
- Optometry & IOP measurements
- All investigations (ophthalmic, systemic)
- Ophthalmologist examination details
- Medications prescribed
- Special examinations
- Investigations & surgeries planned
- All uploaded documents
- Staff involved (receptionist, OPD staff, doctor)

### 3. **PDF Generation**
- Generate professional PDF documents for any visit
- PDFs contain all examination findings and prescriptions
- Automatically generated with formatted layout using ReportLab
- Can be downloaded and stored locally

### 4. **Visit History Retrieval**
- View all previous visits for a patient
- See visit summaries with dates and doctor names
- Access detailed visit information
- Download PDF copies of past visits

## Database Schema

### New Collection: `visit_history`

```python
{
  "_id": ObjectId,
  "registration_id": str,           # Patient registration ID
  "patient_name": str,              # Patient name
  "visit_date": datetime,           # When visit occurred
  "visit_number": int,              # 1st, 2nd, 3rd visit, etc.
  
  # Staff involved
  "receptionist": str,              # Receptionist username
  "opd_staff": str,                 # OPD staff username
  "doctor": str,                    # Doctor username
  
  # Complete snapshot of all exam data
  "patient_demographics": dict,     # Age, sex, blood type
  "presenting_complaints": dict,    # Chief complaints
  "vital_signs": dict,              # BP, temperature, etc.
  
  # Investigation data
  "optometry": dict,                # Refraction, visual acuity
  "iop": dict,                      # Intraocular pressure OD/OS
  "ophthalmic_investigations": dict,# Scans, tests
  "systemic_investigations": dict,  # General health investigations
  
  # Examination data
  "ophthalmologist_examination": dict,   # Eye examination findings
  "special_examination": dict,           # Special tests
  "medications_prescribed": dict,        # Drug prescriptions
  "investigations_surgeries": dict,      # Planned procedures
  
  # Documents
  "documents_uploaded": [str],      # File paths to documents
  
  # PDF status
  "pdf_generated": bool,            # Whether PDF has been created
  "pdf_path": str                   # Path to generated PDF
}
```

## API Endpoints

### Save Visit to History
```
POST /patients/{registration_id}/complete-visit
Body: {
  "receptionist": "username",
  "opd_staff": "username",
  "doctor": "username"
}
Response: {
  "visit_id": "mongodb_id",
  "visit_number": 1,
  "registration_id": "REG-2025-123456"
}
```

### Get All Visits (Summary)
```
GET /patients/{registration_id}/visit-summary
Response: {
  "visits": [
    {
      "id": "mongodb_id",
      "visit_number": 1,
      "visit_date": "2025-01-15T10:30:00",
      "doctor": "Dr. Smith",
      "pdf_generated": true,
      "pdf_path": "backend/uploads/REG-2025-123456/visit_1_record.pdf"
    },
    ...
  ],
  "total_visits": 3
}
```

### Get Complete Visit Details
```
GET /patients/{registration_id}/visits/{visit_number}
Response: {
  Complete visit record with all examination data
}
```

### Generate PDF for Visit
```
POST /patients/{registration_id}/visits/{visit_number}/generate-pdf
Response: {
  "message": "PDF generated successfully",
  "pdf_path": "backend/uploads/REG-2025-123456/visit_1_record.pdf",
  "visit_number": 1
}
```

### Download Visit PDF
```
GET /patients/{registration_id}/visits/{visit_number}/download-pdf
Response: Binary PDF file
```

## Automatic Visit Creation

When a doctor saves examination data via `/patients/{registration_id}/doctor` endpoint:

1. The doctor data is saved to the main patient record (as before)
2. A new visit record is automatically created with all current data
3. The visit is numbered sequentially
4. Visit history is preserved while current patient record can be updated

```python
# Example: Doctor saves examination
PUT /patients/REG-2025-123456/doctor?updated_by=dr_smith
Body: {
  "examination": {...},
  "prescription": {...},
  ...
}

# This automatically triggers:
# 1. Save to patient.doctor
# 2. Create visit #1 in visit_history collection with snapshot
```

## Frontend Implementation

### New Component: VisitHistoryView

Located in `src/components/VisitHistoryView.tsx`

Features:
- Browse all visits in reverse chronological order
- See visit number, date, doctor name
- Generate PDF if not already created
- Download PDF files
- Responsive design matching app theme

### Sidebar Integration

Added History icon to sidebar navigation (in addition to existing views):
- Dashboard
- Analytics
- Billing
- Documents
- Queue
- Camera
- **Visit History** ← New
- Settings

## Workflow Example

### Scenario: Patient Returns for Follow-up

1. **Initial Visit (Day 1)**
   - Receptionist creates patient record
   - OPD staff enters optometry data
   - Doctor performs examination and saves
   - → Visit #1 automatically created and saved to history

2. **Patient Leaves**
   - Patient demographics updated for next visit
   - All visit data accessible in visit history

3. **Return Visit (Month Later)**
   - Same patient comes back
   - Receptionist looks up patient by name/ID
   - OPD staff enters new optometry data
   - Doctor performs new examination and saves
   - → Visit #2 automatically created (Visit #1 untouched)

4. **Accessing History**
   - Open Visit History tab
   - See both Visit #1 (date, doctor, PDF status)
   - See Visit #2 (date, doctor, PDF status)
   - Download PDFs of either visit
   - Compare findings between visits

## Installation

### Backend Dependencies

New packages required:
```
reportlab==4.0.7   # PDF generation
PyPDF2==3.0.1      # PDF utilities
```

Install via:
```bash
pip install -r requirements.txt
```

### File Structure

New files created:
- `backend/visit_utils.py` - Visit record creation utilities
- `backend/pdf_generator.py` - PDF generation logic
- `src/components/VisitHistoryView.tsx` - Frontend component

Modified files:
- `backend/database.py` - Added visit_history collection
- `backend/models.py` - Added VisitRecordBase and VisitRecordInDB
- `backend/main.py` - Added visit history endpoints and auto-save
- `src/components/Sidebar.tsx` - Added visit history navigation
- `src/App.tsx` - Integrated VisitHistoryView
- `backend/requirements.txt` - Added PDF libraries

## PDF Output

The generated PDFs include:

1. **Header Information**
   - Registration ID
   - Patient name
   - Visit number and date
   - Doctor name

2. **Patient Demographics**
   - Age, sex, blood type

3. **Ophthalmologist Examination**
   - Visual acuity (OD/OS)
   - Eye examination details (ocular movements, cornea, etc.)

4. **IOP Measurements**
   - Intraocular pressure OD/OS

5. **Medications**
   - List of prescribed medications with dosages

6. **Investigations**
   - Ordered investigations
   - Planned surgeries

7. **Footer**
   - Generation date/time
   - Confidentiality notice

## Benefits

✅ **Data Preservation**: No loss of historical patient information
✅ **Audit Trail**: Complete record of all visits with timestamps
✅ **PDF Reports**: Professional documents for patient records
✅ **Comparison**: Easy to see changes between visits
✅ **Compliance**: Meets medical records retention requirements
✅ **Accessibility**: Quick retrieval of past examination data
✅ **Patient Updates**: Demographic changes don't affect visit history

## Future Enhancements

- Email PDFs to patients
- Print visit summaries directly
- Export multiple visits as single PDF
- Comparison reports (before/after)
- Analytics on visit trends
- Backup & archive of old visits
- Digital signature on PDFs
