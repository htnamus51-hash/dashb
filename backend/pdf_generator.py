"""
PDF generation utilities for patient visit records
"""
import os
from datetime import datetime
from typing import Dict, Any, Optional
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT


def format_date(date_val) -> str:
    """Format date to readable string"""
    if isinstance(date_val, str):
        try:
            date_val = datetime.fromisoformat(date_val)
        except:
            return date_val
    
    if isinstance(date_val, datetime):
        return date_val.strftime("%B %d, %Y at %I:%M %p")
    
    return str(date_val)


def safe_get(data: Optional[Dict], *keys, default="Not recorded"):
    """Safely get nested dictionary values"""
    if data is None:
        return default
    
    current = data
    for key in keys:
        if isinstance(current, dict) and key in current:
            current = current[key]
        else:
            return default
    
    return current if current not in [None, "", []] else default


def generate_visit_pdf(visit_data: Dict[str, Any], output_path: str) -> bool:
    """
    Generate a PDF document for a patient visit.
    
    Args:
        visit_data: Dictionary containing complete visit information
        output_path: Path where PDF should be saved
    
    Returns:
        True if PDF was generated successfully, False otherwise
    """
    try:
        # Create directory if it doesn't exist
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        # Create PDF document
        doc = SimpleDocTemplate(
            output_path,
            pagesize=A4,
            rightMargin=0.75*inch,
            leftMargin=0.75*inch,
            topMargin=0.75*inch,
            bottomMargin=0.75*inch
        )
        
        # Container for PDF elements
        elements = []
        
        # Styles
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=18,
            textColor=colors.HexColor('#D4A574'),
            spaceAfter=12,
            alignment=TA_CENTER
        )
        
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=14,
            textColor=colors.HexColor('#D4A574'),
            spaceAfter=6,
            spaceBefore=12
        )
        
        normal_style = styles['Normal']
        
        # Header
        elements.append(Paragraph("Patient Visit Record", title_style))
        elements.append(Spacer(1, 0.2*inch))
        
        # Visit Information
        visit_info_data = [
            ['Registration ID:', visit_data.get('registration_id', 'N/A')],
            ['Patient Name:', visit_data.get('patient_name', 'N/A')],
            ['Visit Number:', f"Visit #{visit_data.get('visit_number', 'N/A')}"],
            ['Visit Date:', format_date(visit_data.get('visit_date'))],
        ]
        
        if visit_data.get('doctor'):
            visit_info_data.append(['Doctor:', visit_data['doctor']])
        if visit_data.get('receptionist'):
            visit_info_data.append(['Receptionist:', visit_data['receptionist']])
        
        visit_info_table = Table(visit_info_data, colWidths=[2*inch, 4*inch])
        visit_info_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#2a2a2a')),
            ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor('#D4A574')),
            ('TEXTCOLOR', (1, 0), (1, -1), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(visit_info_table)
        elements.append(Spacer(1, 0.3*inch))
        
        # Patient Demographics
        demographics = visit_data.get('patient_demographics', {})
        if demographics:
            elements.append(Paragraph("Patient Demographics", heading_style))
            demo_data = [
                ['Age:', str(safe_get(demographics, 'age'))],
                ['Sex:', safe_get(demographics, 'sex')],
                ['Blood Type:', safe_get(demographics, 'bloodType')],
            ]
            demo_table = Table(demo_data, colWidths=[2*inch, 4*inch])
            demo_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#1a1a1a')),
                ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ]))
            elements.append(demo_table)
            elements.append(Spacer(1, 0.2*inch))
        
        # Visual Acuity (from Ophthalmologist Examination)
        exam = visit_data.get('ophthalmologist_examination', {})
        if exam:
            elements.append(Paragraph("Ophthalmologist Examination", heading_style))
            
            visual_acuity = exam.get('visualAcuity', {})
            if visual_acuity:
                va_data = [
                    ['Visual Acuity OD (Right Eye):', safe_get(visual_acuity, 'od')],
                    ['Visual Acuity OS (Left Eye):', safe_get(visual_acuity, 'os')],
                ]
                va_table = Table(va_data, colWidths=[3*inch, 3*inch])
                va_table.setStyle(TableStyle([
                    ('FONTSIZE', (0, 0), (-1, -1), 9),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                    ('TOPPADDING', (0, 0), (-1, -1), 6),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                ]))
                elements.append(va_table)
            
            # Eye Examination Details
            od_data = exam.get('od', {})
            os_data = exam.get('os', {})
            
            if od_data or os_data:
                elements.append(Spacer(1, 0.1*inch))
                elements.append(Paragraph("Eye Examination Details", normal_style))
                
                eye_fields = [
                    'ocularMovements', 'adnexa', 'lids', 'conjunctiva',
                    'cornea', 'ac', 'iris', 'pupil', 'lens', 
                    'antVitreous', 'opticNerve'
                ]
                
                eye_exam_data = [['Parameter', 'OD (Right Eye)', 'OS (Left Eye)']]
                for field in eye_fields:
                    field_name = field.replace('_', ' ').replace('  ', ' - ').title()
                    eye_exam_data.append([
                        field_name,
                        safe_get(od_data, field, '--'),
                        safe_get(os_data, field, '--')
                    ])
                
                eye_table = Table(eye_exam_data, colWidths=[2*inch, 2*inch, 2*inch])
                eye_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2a2a2a')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, -1), 8),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                    ('TOPPADDING', (0, 0), (-1, -1), 4),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                    ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ]))
                elements.append(eye_table)
            
            elements.append(Spacer(1, 0.2*inch))
        
        # IOP (Intraocular Pressure)
        iop = visit_data.get('iop', {})
        if iop:
            elements.append(Paragraph("Intraocular Pressure (IOP)", heading_style))
            iop_data = [
                ['IOP OD (Right Eye):', f"{safe_get(iop, 'od')} mmHg"],
                ['IOP OS (Left Eye):', f"{safe_get(iop, 'os')} mmHg"],
            ]
            iop_table = Table(iop_data, colWidths=[3*inch, 3*inch])
            iop_table.setStyle(TableStyle([
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ]))
            elements.append(iop_table)
            elements.append(Spacer(1, 0.2*inch))
        
        # Medications Prescribed
        medications = visit_data.get('medications_prescribed', {})
        if medications and medications.get('medications'):
            elements.append(Paragraph("Medications Prescribed", heading_style))
            
            med_list = medications.get('medications', [])
            if isinstance(med_list, list) and len(med_list) > 0:
                med_data = [['Medication', 'Dosage', 'Duration']]
                for med in med_list:
                    if isinstance(med, dict):
                        med_data.append([
                            safe_get(med, 'name', '--'),
                            safe_get(med, 'dosage', '--'),
                            safe_get(med, 'duration', '--')
                        ])
                
                if len(med_data) > 1:
                    med_table = Table(med_data, colWidths=[2.5*inch, 2*inch, 1.5*inch])
                    med_table.setStyle(TableStyle([
                        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2a2a2a')),
                        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                        ('FONTSIZE', (0, 0), (-1, -1), 9),
                        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                        ('TOPPADDING', (0, 0), (-1, -1), 6),
                        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                    ]))
                    elements.append(med_table)
            
            elements.append(Spacer(1, 0.2*inch))
        
        # Investigations & Surgeries
        inv_surg = visit_data.get('investigations_surgeries', {})
        if inv_surg:
            investigations = inv_surg.get('investigations', [])
            surgeries = inv_surg.get('surgeries', [])
            
            if investigations and len(investigations) > 0:
                elements.append(Paragraph("Investigations Ordered", heading_style))
                for idx, inv in enumerate(investigations, 1):
                    if isinstance(inv, dict):
                        text = f"{idx}. {safe_get(inv, 'name', 'Investigation')}"
                        elements.append(Paragraph(text, normal_style))
                elements.append(Spacer(1, 0.1*inch))
            
            if surgeries and len(surgeries) > 0:
                elements.append(Paragraph("Surgeries Planned", heading_style))
                for idx, surg in enumerate(surgeries, 1):
                    if isinstance(surg, dict):
                        text = f"{idx}. {safe_get(surg, 'name', 'Surgery')}"
                        elements.append(Paragraph(text, normal_style))
                elements.append(Spacer(1, 0.1*inch))
        
        # Footer
        elements.append(Spacer(1, 0.3*inch))
        footer_style = ParagraphStyle(
            'Footer',
            parent=styles['Normal'],
            fontSize=8,
            textColor=colors.grey,
            alignment=TA_CENTER
        )
        elements.append(Paragraph(
            f"Generated on {datetime.now().strftime('%B %d, %Y at %I:%M %p')}",
            footer_style
        ))
        elements.append(Paragraph(
            "This is an electronic medical record. Keep it confidential.",
            footer_style
        ))
        
        # Build PDF
        doc.build(elements)
        
        return True
    
    except Exception as e:
        print(f"Error generating PDF: {str(e)}")
        import traceback
        traceback.print_exc()
        return False


def get_visit_pdf_path(registration_id: str, visit_number: int) -> str:
    """
    Get the standard path for a visit PDF.
    
    Args:
        registration_id: Patient's registration ID
        visit_number: Visit number
    
    Returns:
        Path where the PDF should be stored
    """
    return f"backend/uploads/{registration_id}/visit_{visit_number}_record.pdf"
