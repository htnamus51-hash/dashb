# Quick Setup Guide - Visit History System

## What Was Implemented

A complete visit history system that:
- ✅ Preserves all past visit data (not overwritten)
- ✅ Automatically creates visit records when doctor saves data
- ✅ Generates PDF documents for each visit
- ✅ Allows viewing and downloading past visits
- ✅ Maintains updated patient demographics

## Setup Steps

### 1. Install New Dependencies

Navigate to backend folder:
```bash
cd backend
pip install -r requirements.txt
```

This installs:
- `reportlab==4.0.7` - PDF generation
- `PyPDF2==3.0.1` - PDF utilities

### 2. Restart Backend Server

```bash
# Stop current server (Ctrl+C)
# Then restart:
uvicorn main:app --reload --port 8008
```

### 3. Use the System

#### For Doctors/Examiners:
1. Open patient dashboard
2. Enter examination data as usual
3. Click **SAVE** button
4. → Visit is automatically saved to history

#### For Viewing Visit History:
1. Select a patient from the dashboard
2. Click **Visit History** icon in sidebar (clock/history icon)
3. See all past visits
4. Click **Generate PDF** to create visit document
5. Click **Download PDF** to save it

### 4. Database Structure

The system automatically:
- Creates `visit_history` collection in MongoDB
- Stores complete snapshot of each visit
- Tracks visit numbers (1st, 2nd, 3rd, etc.)

## API Summary

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/patients/{id}/complete-visit` | POST | Save visit to history |
| `/patients/{id}/visit-summary` | GET | List all visits |
| `/patients/{id}/visits/{num}` | GET | Get specific visit details |
| `/patients/{id}/visits/{num}/generate-pdf` | POST | Create PDF |
| `/patients/{id}/visits/{num}/download-pdf` | GET | Download PDF |

## Patient Workflow

```
Patient comes in
    ↓
[Receptionist] - Updates/creates patient record
    ↓
[OPD Staff] - Takes measurements (optometry, IOP)
    ↓
[Doctor] - Performs examination, prescribes
    ↓
[Doctor clicks SAVE]
    ↓
✅ Visit automatically saved to history
✅ Visit PDF can be generated
✅ Patient record ready for next visit
```

## Returning Patient Example

**Visit 1 (Jan 15):**
- Visual Acuity: 6/6
- IOP: 14 mmHg
- Prescription: Timolol drops
→ Saved to history automatically

**Patient comes back (Feb 28):**
- Same patient, same registration ID
- New optometry readings entered
- Doctor saves examination
→ Visit 2 created (Visit 1 untouched in history)

**View Both Visits:**
- Click "Visit History"
- See Visit #1 and Visit #2
- Download PDFs of both
- Compare findings

## Key Features

### Automatic Visit Saving
When doctor saves data, it:
1. Updates current patient record (demographics, current findings)
2. Creates permanent visit record with snapshot
3. Captures all exam data at that moment
4. Assigns sequential visit number

### PDF Generation
- Professional formatted PDFs
- Includes all examination data
- Automatically saved to: `backend/uploads/{registration_id}/visit_{num}_record.pdf`
- Can be regenerated anytime

### Visit Tracking
- Visit number increments automatically
- Each visit has timestamp
- Doctor name recorded
- Staff involved tracked

## File Locations

### Backend Files:
- `backend/visit_utils.py` - Visit utilities
- `backend/pdf_generator.py` - PDF creation
- `backend/main.py` - API endpoints
- `backend/database.py` - MongoDB collections

### Frontend Files:
- `src/components/VisitHistoryView.tsx` - Visit history UI
- `src/components/Sidebar.tsx` - Navigation
- `src/App.tsx` - Main app integration

### Documentation:
- `VISIT_HISTORY_DOCUMENTATION.md` - Full documentation

## Testing the System

### 1. Create/Load Patient
- Use dashboard to select or create patient

### 2. Enter Exam Data
- Fill in optometry, IOP, examination cards
- Add medications and investigations

### 3. Save (Doctor Click)
- Click "SAVE" button
- Confirmation shows visit saved

### 4. View History
- Click Visit History in sidebar
- Should see Visit #1
- Visit has generated PDF option

### 5. Generate PDF
- Click "Generate PDF" for Visit #1
- Button changes to "Download PDF"
- Download and open to verify

### 6. Test with Second Visit
- Change some patient data
- Click SAVE again
- Visit History shows Visit #1 and Visit #2
- Each can be accessed independently

## Troubleshooting

### PDF not generating?
- Check `reportlab` is installed: `pip list | grep reportlab`
- Reinstall: `pip install reportlab==4.0.7`
- Check folder permissions on `backend/uploads/`

### Visits not saving?
- Check MongoDB is running
- Check `visit_history` collection exists in database
- Check browser console for errors
- Check server logs

### Wrong visit data in history?
- Verify correct patient ID is being used
- Check MongoDB directly for visit_history collection
- Each visit should have unique visit_number for that patient

## Next Steps (Optional)

- Email PDFs to patients
- Print visit summaries
- Compare multiple visits side-by-side
- Export patient's entire history as one PDF
- Analytics on visit frequency/patterns

## Support

All code is commented and documented. Check:
- `VISIT_HISTORY_DOCUMENTATION.md` for detailed API reference
- `backend/pdf_generator.py` for PDF generation logic
- `backend/visit_utils.py` for visit creation utilities
