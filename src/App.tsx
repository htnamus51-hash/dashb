import { useState, useEffect, useMemo, useRef } from 'react';

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8008';
import { createPortal } from 'react-dom';
import { produce } from 'immer'
import { Sidebar } from './components/Sidebar';
import { EditableText } from './components/EditableText';
import { PatientDetailsCard } from './components/PatientDetailsCard';
import { VitalSignsCard } from './components/VitalSignsCard';
import { AppointmentsCard } from './components/AppointmentsCard';
import { MedicationsCard } from './components/MedicationsCard';
import { OptometryCard } from './components/OptometryCard';
import { IOPCard } from './components/IOPCard';
import { OphthalmicInvestigationsCard } from './components/OphthalmicInvestigationsCard';
import { SystemicInvestigationsCard } from './components/SystemicInvestigationsCard';
import { OphthalmologistExaminationCard } from './components/OphthalmologistExaminationCard';
import { SpecialExaminationCard } from './components/SpecialExaminationCard';
import { MedicationPrescribedCard } from './components/MedicationPrescribedCard';
import { InvestigationsSurgeriesCard } from './components/InvestigationsSurgeriesCard';
import { AnalyticsView } from './components/AnalyticsView';
import { BillingView } from './components/BillingView';
import { UserLoginView } from './components/UserLoginView';
import { DocumentsView } from './components/DocumentsView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView, AppSettings } from './components/SettingsView';
import { CameraView } from './components/CameraView';
import { Search, Bell, Settings, User, Save, UserPlus, CalendarPlus, Calendar, RefreshCw } from 'lucide-react';
import PatientsQueue from './components/PatientsQueue';
import { ImageWithFallback } from './components/figma/ImageWithFallback';
import { PatientData, UserRole, ROLES, CARD_ACCESS } from './components/patient'; // Corrected import path
import { transformPatientDataForAPI } from './components/apiUtils'; // Corrected import path

// A default empty state for a new patient
const defaultPatientData: PatientData = {
  patientDetails: {
    name: '', registrationId: 'Not Assigned', age: '', sex: '', profilePic: null,
    password: '', phone: '', email: '', address: '', bloodType: '', allergies: '', emergencyContact: ''
  },
  presentingComplaints: {
    complaints: [{ id: '1', complaint: '', duration: '' }],
    history: { severity: '', onset: '', aggravating: '', relieving: '', associated: '' },
    timeline: []
  },
  medicalHistory: {
    medical: [], surgical: [], familyHistory: '',
    socialHistory: { smoking: '', alcohol: '', exercise: '' }
  },
  drugHistory: {
    allergies: [], currentMeds: [],
    compliance: { adherenceRate: '', missedDoses: '', lastRefill: '' },
    previousMeds: ''
  },
  optometry: {
    vision: { unaided: { rightEye: '', leftEye: '' }, withGlass: { rightEye: '', leftEye: '' }, withPinhole: { rightEye: '', leftEye: '' }, bestCorrected: { rightEye: '', leftEye: '' } },
    autoRefraction: { ur: { sph: '', cyl: '', axis: '' }, dr: { sph: '', cyl: '', axis: '' } },
    finalGlasses: { rightEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, leftEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, add: '', mDist: '' },
    oldGlass: { rightEye: { sph: '', cyl: '', axis: '', va: '', add: '' }, leftEye: { sph: '', cyl: '', axis: '', va: '', add: '' } },
    additional: { gpAdvisedFor: '', gpAdvisedBy: '', useOfGlass: '', product: '' }
  },
  // Initialize other card data structures here as they are created
};

// Sample data for an existing patient
const existingPatientData: PatientData = {
  patientDetails: {
    name: 'John Doe', registrationId: 'REG-2025-001234', age: '45', sex: 'Male', profilePic: null,
    password: 'securepassword123', phone: '+1 (555) 123-4567', email: 'john.doe@email.com',
    address: '123 Main St, City, State 12345', bloodType: 'O+', allergies: 'Penicillin, Peanuts',
    emergencyContact: 'Jane Doe - +1 (555) 987-6543'
  },
  presentingComplaints: {
    complaints: [
      { id: '1', complaint: 'Chest pain radiating to left arm', duration: '2 hours' },
      { id: '2', complaint: 'Shortness of breath', duration: '1 hour' }
    ],
    history: {
      severity: 'Moderate to Severe', onset: 'Sudden onset while at rest', aggravating: 'Deep breathing, movement',
      relieving: 'Rest, sitting upright', associated: 'Sweating, nausea'
    },
    timeline: [
      { id: 't1', text: '2 hours ago - Onset of chest pain' },
      { id: 't2', text: '1.5 hours ago - Pain intensified' },
    ]
  },
  medicalHistory: {
    medical: [
      { id: 'mh1', condition: 'Type 2 Diabetes', year: '2018', status: 'Active' },
      { id: 'mh2', condition: 'Hypertension', year: '2015', status: 'Active' },
    ],
    surgical: [
      { id: 'sh1', procedure: 'Appendectomy', year: '2010', type: 'Emergency' },
    ],
    familyHistory: 'Father: CAD, Mother: Type 2 Diabetes',
    socialHistory: { smoking: 'Ex-smoker (quit 2015)', alcohol: 'Occasional', exercise: 'Sedentary lifestyle' }
  },
  drugHistory: {
    allergies: [
      { id: 'da1', drug: 'Penicillin', reaction: 'Rash, hives', severity: 'Moderate' },
      { id: 'da2', drug: 'Sulfa drugs', reaction: 'Anaphylaxis', severity: 'Severe' },
    ],
    currentMeds: [
      { id: 'cm1', name: 'Metformin 500mg', dosage: '2x daily', indication: 'Type 2 Diabetes', started: 'Jan 2018' },
    ],
    compliance: { adherenceRate: '85%', missedDoses: '4', lastRefill: 'Oct 5, 2025' },
    previousMeds: 'Glibenclamide 5mg - Stopped Aug 2020'
  },
  optometry: {
    vision: { unaided: { rightEye: '6/24p', leftEye: '6/24p' }, withGlass: { rightEye: '6/6', leftEye: '6/6' }, withPinhole: { rightEye: '6/6', leftEye: '6/6' }, bestCorrected: { rightEye: '6/6', leftEye: '6/6' } },
    autoRefraction: { ur: { sph: '*', cyl: '', axis: '' }, dr: { sph: '*', cyl: '', axis: '' } },
    finalGlasses: { rightEye: { sph: '+2.00', cyl: '', axis: '', prism: '', va: '6/6', nv: '' }, leftEye: { sph: '+2.50', cyl: '', axis: '', prism: '', va: '6/6', nv: '' }, add: '+1.75', mDist: '' },
    oldGlass: { rightEye: { sph: '+2.00', cyl: '', axis: '', va: '6/6', add: '+1.75' }, leftEye: { sph: '+2.50', cyl: '', axis: '', va: '6/6', add: '+1.75' } },
    additional: { gpAdvisedFor: '', gpAdvisedBy: '', useOfGlass: '', product: '' }
  },
  // ... other patient data sections
};

export default function App() {
  const [dashboardTitle, setDashboardTitle] = useState('Chakravue AI');
  const [dashboardSubtitle, setDashboardSubtitle] = useState('Real-time monitoring & analytics');
  // Default to the login view so users must sign in first
  const [currentView, setCurrentView] = useState<'dashboard' | 'analytics' | 'billing' | 'login' | 'documents' | 'notifications' | 'settings' | 'queue' | 'camera' | 'visit-history'>('login');

  // --- Auth & State Management ---
  // Start unauthenticated. After login `isAuthenticated` becomes true and `userRole` is set.
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [currentUserName, setCurrentUserName] = useState<string | null>(null);
  const [isNewPatientMode, setIsNewPatientMode] = useState(false);
  // Do not preload a patient before authentication
  const [activePatientData, setActivePatientData] = useState<PatientData | null>(null);
  // Track last saved patient registration ID so receptionist can upload documents for that patient
  const [lastSavedRegistrationId, setLastSavedRegistrationId] = useState<string | null>(null);
  // Track whether a patient was manually selected to prevent auto-loading from overwriting
  const [isPatientManuallySelected, setIsPatientManuallySelected] = useState(false);
  // Toast state for manual refresh feedback
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'success' | 'warning'; visible: boolean }>({ message: '', type: 'info', visible: false });
  const lastPolledDataRef = useRef<string>('');

  // Appointment modal state
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [appointmentForm, setAppointmentForm] = useState({
    patient_name: '',
    problem: '',
    doctor_name: '',
    receptionist_name: '',
    appointment_datetime: '', // should be ISO or datetime-local string
    patient_id: '',
    registration_id: '',
    patient_email: '',
    patient_phone: '',
  });
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  const [patientSearchResults, setPatientSearchResults] = useState<any[]>([]);
  const [patientSearchLoading, setPatientSearchLoading] = useState(false);
  const [appointmentsList, setAppointmentsList] = useState<any[]>([]);
  const [doctorsList, setDoctorsList] = useState<Array<{ username: string; full_name: string }>>([]);

  useEffect(() => {
    // Fetch appointments on mount so OPD/Doctor/Receptionist can view them
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/appointments`);
        if (res.ok) {
          const j = await res.json();
          setAppointmentsList(j.appointments || []);
        }
      } catch (err) {
        // ignore for now
      }
    })();
    // fetch doctors list once
    (async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/users?role=DOCTOR`);
        if (r.ok) {
          const j = await r.json();
          setDoctorsList(j.users || []);
        }
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  const handleAppointmentChange = (k: string, v: string) => {
    setAppointmentForm(prev => ({ ...prev, [k]: v }));
  };

  // Debounced patient search handler
  const handlePatientSearch = async (query: string) => {
    setPatientSearchQuery(query);
    
    if (!query.trim()) {
      setPatientSearchResults([]);
      return;
    }

    setPatientSearchLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/patients/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setPatientSearchResults(data.patients || []);
      } else {
        setPatientSearchResults([]);
      }
    } catch (err) {
      console.error('Patient search error:', err);
      setPatientSearchResults([]);
    } finally {
      setPatientSearchLoading(false);
    }
  };

  // Select a patient from search results and auto-populate form
  const handleSelectPatientFromSearch = (patient: any) => {
    setAppointmentForm(prev => ({
      ...prev,
      patient_name: patient.patient_name || patient.name || '',
      patient_id: patient._id || '',
      registration_id: patient.registration_id || patient.registrationId || '',
      patient_email: patient.email || '',
      patient_phone: patient.phone || '',
    }));
    setPatientSearchQuery('');
    setPatientSearchResults([]);
  };

  const submitAppointment = async () => {
    try {
      const body = {
        patient_name: appointmentForm.patient_name,
        problem: appointmentForm.problem,
        doctor_name: appointmentForm.doctor_name,
        receptionist_name: appointmentForm.receptionist_name || currentUserName || 'Reception',
        appointment_datetime: appointmentForm.appointment_datetime,
        patient_id: appointmentForm.patient_id || null,
        registration_id: appointmentForm.registration_id || null,
        patient_email: appointmentForm.patient_email || null,
        patient_phone: appointmentForm.patient_phone || null,
      };
      const res = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert('Failed to create appointment: ' + (err.detail || res.statusText));
        return;
      }
      const saved = await res.json();
      // refresh list
      setAppointmentsList(prev => [saved, ...prev]);
  // notify any listeners (like the PatientsQueue) that a new appointment was created
  try { window.dispatchEvent(new CustomEvent('appointmentCreated', { detail: saved })); } catch (e) { /* ignore */ }
      
      // Auto-load the patient data into Patient Details Card
      if (saved.patient_id) {
        try {
          const patientRes = await fetch(`${API_BASE_URL}/patients/${saved.registration_id}`);
          if (patientRes.ok) {
            const patientData = await patientRes.json();
            // Create a new patient data object with appointment info merged in
            const newPatientData = {
              ...defaultPatientData,
              patientDetails: {
                ...defaultPatientData.patientDetails,
                name: patientData.name || saved.patient_name,
                registrationId: saved.registration_id,
                email: patientData.contactInfo?.email || '',
                phone: patientData.contactInfo?.phone || '',
                address: patientData.contactInfo?.address || '',
                age: patientData.demographics?.age?.toString() || '',
                sex: patientData.demographics?.sex || '',
                bloodType: patientData.demographics?.bloodType || '',
              },
              presentingComplaints: {
                ...defaultPatientData.presentingComplaints,
                complaints: [{ id: '1', complaint: saved.problem || '', duration: '' }],
              },
            };
            setActivePatientData(newPatientData);
            // Show success message
            alert(`Appointment booked successfully! Registration ID: ${saved.registration_id}\nNow fill the remaining details and click SAVE.`);
          }
        } catch (e) {
          console.error('Could not load patient data:', e);
          alert(`Appointment booked with ID: ${saved.registration_id}, but could not load patient details. Please refresh the page.`);
        }
      }
      
      setShowAppointmentModal(false);
      // reset form and search
      setAppointmentForm({ patient_name: '', problem: '', doctor_name: '', receptionist_name: '', appointment_datetime: '', patient_id: '', registration_id: '', patient_email: '', patient_phone: '' });
      setPatientSearchQuery('');
      setPatientSearchResults([]);
    } catch (err: any) {
      alert('Failed to create appointment: ' + String(err.message || err));
    }
  };


  // Function to update any part of the patient data using a path
  const updateActivePatientData = (path: (string | number)[], value: any) => {
    try {
      if (process.env.NODE_ENV !== 'production') {
        // Lightweight debug to help trace surprising updates from cards like IOPCard
        // Keep concise to avoid huge logs
        // eslint-disable-next-line no-console
        console.debug('updateActivePatientData called', { path, value });
      }
      setActivePatientData(
        produce(draft => {
          if (!draft) return;

          // Walk the path, creating missing objects/arrays and mutating the draft in-place.
          // This implementation is defensive: if any intermediate container is a primitive
          // (e.g. a string) we'll coerce it to the expected container (object or array)
          // rather than trying to index into the primitive and throwing.
          let cur: any = draft;
          let parent: any = null;
          let parentKey: any = null;

          for (let i = 0; i < path.length; i++) {
            const key = path[i];
            const isLast = i === path.length - 1;
            const nextKey = path[i + 1];

            if (isLast) {
              if (process.env.NODE_ENV !== 'production') {
                // eslint-disable-next-line no-console
                console.debug('  setting final key', { key, currentContainerType: Array.isArray(cur) ? 'array' : typeof cur, value });
              }
              // Ensure current container is writable
              if (cur === undefined || cur === null || typeof cur !== 'object') {
                // If parent exists, replace parent's slot with an object so we can set the final key.
                if (parent && parentKey !== null) {
                  parent[parentKey] = {};
                  cur = parent[parentKey];
                } else {
                  // Fallback: if somehow draft itself is corrupted, skip the update to avoid crashes.
                  // (this is defensive; such state corruption should be investigated separately)
                  return;
                }
              }

              cur[key as any] = value;
              break;
            }

            // If current container is unexpectedly a primitive, coerce it to an object/array on its parent
            if (cur === undefined || cur === null || typeof cur !== 'object') {
              if (parent && parentKey !== null) {
                parent[parentKey] = typeof key === 'number' ? [] : {};
                cur = parent[parentKey];
              } else {
                // If root is corrupted, abort the update to avoid throwing inside React
                return;
              }
            }

            const child = cur[key as any];
            if (child === undefined || child === null || typeof child !== 'object') {
              // create appropriate container for the next step
              cur[key as any] = typeof nextKey === 'number' ? [] : {};
            } else {
              // If existing value has wrong container type, coerce to expected container
              if (typeof nextKey === 'number' && !Array.isArray(cur[key as any])) {
                cur[key as any] = [];
              }
              if (typeof nextKey !== 'number' && Array.isArray(cur[key as any])) {
                cur[key as any] = {};
              }
            }

            parent = cur;
            parentKey = key;
            cur = cur[key as any];
          }
        })
      );

      // Auto-save to backend after state update completes
      // Queue the save to happen after React renders the state change
      setTimeout(() => {
        autoSavePatientData();
      }, 100);
    } catch (e) {
      // Don't let an error during state update crash the whole app; log and show a friendly message.
      // eslint-disable-next-line no-console
      console.error('updateActivePatientData error for path', path, 'value', value, e);
      try {
        // If possible, show a small UI alert to the user
        alert('Failed to update field. See console for details.');
      } catch {}
    }
  };

  // Auto-save function that saves appropriate cards based on user role
  const autoSavePatientData = async () => {
    if (!activePatientData || !userRole) return;

    try {
      if (userRole === ROLES.RECEPTIONIST) {
        // Auto-save cards 1-4 (patientDetails, medicalHistory, presentingComplaints)
        const transformedData = transformPatientDataForAPI(activePatientData);
        await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: activePatientData.patientDetails.name,
            demographics: {
              age: activePatientData.patientDetails.age,
              sex: activePatientData.patientDetails.sex,
              bloodType: activePatientData.patientDetails.bloodType
            },
            contactInfo: {
              phone: activePatientData.patientDetails.phone,
              email: activePatientData.patientDetails.email,
              address: activePatientData.patientDetails.address
            },
            allergies: Array.isArray(activePatientData.patientDetails.allergies) 
              ? activePatientData.patientDetails.allergies 
              : (activePatientData.patientDetails.allergies ? activePatientData.patientDetails.allergies.split(',').map((a: string) => a.trim()) : []),
            emergencyContact: activePatientData.patientDetails.emergencyContact ? { name: activePatientData.patientDetails.emergencyContact } : {}
          })
        });
      } else if (userRole === ROLES.OPD) {
        // Auto-save cards 1-8
        const transformedData = transformPatientDataForAPI(activePatientData);
        await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: activePatientData.patientDetails.name,
            demographics: {
              age: activePatientData.patientDetails.age,
              sex: activePatientData.patientDetails.sex,
              bloodType: activePatientData.patientDetails.bloodType
            },
            contactInfo: {
              phone: activePatientData.patientDetails.phone,
              email: activePatientData.patientDetails.email,
              address: activePatientData.patientDetails.address
            }
          })
        });
        await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}/investigations`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            optometry: activePatientData.optometry,
            iop: activePatientData.iop,
            ophthalmicInvestigations: activePatientData.ophthalmicInvestigations,
            systemic: activePatientData.systemicInvestigations
          })
        });
      } else if (userRole === ROLES.DOCTOR) {
        // Auto-save all cards 1-12
        const transformedData = transformPatientDataForAPI(activePatientData);
        await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: activePatientData.patientDetails.name,
            demographics: {
              age: activePatientData.patientDetails.age,
              sex: activePatientData.patientDetails.sex,
              bloodType: activePatientData.patientDetails.bloodType
            },
            contactInfo: {
              phone: activePatientData.patientDetails.phone,
              email: activePatientData.patientDetails.email,
              address: activePatientData.patientDetails.address
            }
          })
        });
        await fetch(`http://localhost:8008/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}/investigations`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            optometry: activePatientData.optometry,
            iop: activePatientData.iop,
            ophthalmicInvestigations: activePatientData.ophthalmicInvestigations,
            systemic: activePatientData.systemicInvestigations
          })
        });
        await fetch(`http://localhost:8008/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}/doctor`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            examination: activePatientData.ophthalmologistExamination,
            specialExamination: activePatientData.specialExamination,
            prescription: activePatientData.medicationPrescribed,
            investigationsSurgeries: activePatientData.investigationsSurgeries
          })
        });
      }
    } catch (err) {
      // Silently fail on auto-save errors to avoid disrupting UX
      if (process.env.NODE_ENV !== 'production') {
        console.error('Auto-save error:', err);
      }
    }
  };

  const [appSettings, setAppSettings] = useState<AppSettings>({
    fontSize: 'medium',
    theme: 'gold-vintage',
    accentColor: '#D4A574',
    glowIntensity: 'high',
    autoSave: true,
    notifications: true,
    language: 'en'
  });

  const handleNewPatientClick = () => {
    setIsNewPatientMode(true);
    setActivePatientData(defaultPatientData);
  };

  const handleSavePatientClick = async () => {
    if (!activePatientData) {
      alert('No patient data to save');
      return;
    }

    try {
      const regId = activePatientData.patientDetails?.registrationId;
      const isExistingPatient = regId && regId !== 'Not Assigned';

      // For Receptionist: Only save cards 1-4 (patientDetails, presentingComplaints, medicalHistory, drugHistory)
      if (userRole === ROLES.RECEPTIONIST && isExistingPatient) {
        const payload = {
          patientDetails: activePatientData.patientDetails || {},
          presentingComplaints: activePatientData.presentingComplaints || {},
          medicalHistory: activePatientData.medicalHistory || {},
          drugHistory: activePatientData.drugHistory || {}
        };

        await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(regId)}?updated_by=${encodeURIComponent('receptionist')}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          throw new Error(err.detail || 'Failed to save receptionist data');
        }

        alert('Patient details saved successfully!');
        setLastSavedRegistrationId(regId);
        // Clear all cards for next patient
        setActivePatientData(defaultPatientData);
        return;
      }

      // For new patient creation (Receptionist creating new patient)
      const apiData = transformPatientDataForAPI(activePatientData);
      
      console.log('Save clicked - Registration ID:', regId);
      console.log('Active Patient Data:', activePatientData);
      console.log('Is existing patient:', isExistingPatient);

      let response;
      if (isExistingPatient) {
        // PATCH existing patient
        console.log('Sending PATCH to:', `${API_BASE_URL}/patients/${regId}`);
        response = await fetch(`${API_BASE_URL}/patients/${regId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(apiData),
        });
      } else {
        // POST new patient (from "New Patient" button)
        console.log('Sending POST to: ${API_BASE_URL}/patients/new');
        response = await fetch(`${API_BASE_URL}/patients/new`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(apiData),
        });
      }

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Error data:', errorData);
        // FastAPI 422 errors have a `detail` array of objects
        if (Array.isArray(errorData.detail)) {
          const formattedError = errorData.detail.map((e: any) => `  - ${e.loc.join(' -> ')}: ${e.msg}`).join('\n');
          throw new Error(`Validation Error:\n${formattedError}`);
        } else {
          throw new Error(errorData.detail || 'Failed to save patient data.');
        }
      }

      const savedPatient = await response.json();

      const successMsg = isExistingPatient 
        ? `Patient details saved successfully!`
        : `Patient saved successfully! Registration ID: ${savedPatient.registrationId}`;
      
      alert(successMsg);

      // Keep registration id for uploading documents to this patient
      setLastSavedRegistrationId(savedPatient.registrationId || null);

      // Clear everything for next patient
      setIsNewPatientMode(false);
      setActivePatientData(defaultPatientData);

    } catch (error: any) {
      console.error('Error in handleSavePatientClick:', error);
      alert(`Error: ${error.message}`);
    }
  };

  const handleOPDSave = async () => {
    if (!activePatientData) return;
    const regId = (activePatientData.patientDetails && activePatientData.patientDetails.registrationId && activePatientData.patientDetails.registrationId !== 'Not Assigned')
      ? activePatientData.patientDetails.registrationId
      : lastSavedRegistrationId;

    if (!regId) {
      alert('No registration ID available. Save patient first from Reception.');
      return;
    }

    try {
      // OPD can edit AND save cards 1-4 (if needed) plus cards 5-8
      // First, save cards 1-4 if they were edited
      const cards1to4Payload = {
        patientDetails: activePatientData.patientDetails || {},
        presentingComplaints: activePatientData.presentingComplaints || {},
        medicalHistory: activePatientData.medicalHistory || {},
        drugHistory: activePatientData.drugHistory || {}
      };

      const resp1to4 = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(regId)}?updated_by=${encodeURIComponent(userRole ?? '')}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cards1to4Payload)
      });

      if (!resp1to4.ok) {
        const err = await resp1to4.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to save OPD cards 1-4');
      }

      console.log('[OPD Save] Cards 1-4 saved successfully');

      // Then save cards 5-8 (investigations)
      const payload = {
        optometry: activePatientData.optometry || {},
        iop: activePatientData.iop || {},
        ophthalmicInvestigations: activePatientData.ophthalmicInvestigations || {},
        systemic: activePatientData.systemicInvestigations || {}
      };

      const resp = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(regId)}/investigations?updated_by=${encodeURIComponent(userRole ?? '')}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to save OPD data');
      }

      console.log('[OPD Save] Cards 5-8 saved successfully');
      setLastSavedRegistrationId(regId);
      // Refresh search results to show updated patient data
      if (searchQuery && searchQuery.trim()) {
        doSearch(searchQuery);
      }
      alert('OPD data (cards 1-8) saved successfully.');
    } catch (err: any) {
      alert(`Error saving OPD data: ${err.message || err}`);
    }
  };

  const handleDoctorSave = async () => {
    if (!activePatientData) return;
    const regId = (activePatientData.patientDetails && activePatientData.patientDetails.registrationId && activePatientData.patientDetails.registrationId !== 'Not Assigned')
      ? activePatientData.patientDetails.registrationId
      : lastSavedRegistrationId;

    if (!regId) {
      alert('No registration ID available. Save patient first from Reception.');
      return;
    }

    try {
      // Doctor can edit cards 1-8, so save those first
      const cards1to8Payload = {
        patientDetails: activePatientData.patientDetails || {},
        presentingComplaints: activePatientData.presentingComplaints || {},
        medicalHistory: activePatientData.medicalHistory || {},
        drugHistory: activePatientData.drugHistory || {}
      };

      const resp1to8 = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(regId)}?updated_by=${encodeURIComponent(userRole ?? '')}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cards1to8Payload)
      });

      if (!resp1to8.ok) {
        const err = await resp1to8.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to save doctor cards 1-4');
      }

      console.log('[Doctor Save] Cards 1-4 saved successfully');

      // Then save cards 5-8 (investigations)
      const investigations = {
        optometry: activePatientData.optometry || {},
        iop: activePatientData.iop || {},
        ophthalmicInvestigations: activePatientData.ophthalmicInvestigations || {},
        systemic: activePatientData.systemicInvestigations || {}
      };

      const resp5to8 = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(regId)}/investigations?updated_by=${encodeURIComponent(userRole ?? '')}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(investigations)
      });

      if (!resp5to8.ok) {
        const err = await resp5to8.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to save doctor cards 5-8');
      }

      console.log('[Doctor Save] Cards 5-8 saved successfully');

      // Finally, save doctor-specific sections (cards 9-12)
      const payload: any = {
        examination: (activePatientData as any).ophthalmologistExamination || {},
        prescription: (activePatientData as any).medicationPrescribed || {},
        specialExamination: (activePatientData as any).specialExamination || {},
        investigationsSurgeries: (activePatientData as any).investigationsSurgeries || {}
      };

      const resp = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(regId)}/doctor?updated_by=${encodeURIComponent(userRole ?? '')}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to save doctor data');
      }

      console.log('[Doctor Save] Cards 9-12 saved successfully');
      setLastSavedRegistrationId(regId);
      // Refresh search results to show updated patient data
      if (searchQuery && searchQuery.trim()) {
        doSearch(searchQuery);
      }
      alert('Doctor data (cards 1-12) saved successfully.');
    } catch (err: any) {
      alert(`Error saving doctor data: ${err.message || err}`);
    }
  };

  // Log the user out and clear client-side session
  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    setActivePatientData(null);
    setIsNewPatientMode(false);
    setLastSavedRegistrationId(null);
    setIsPatientManuallySelected(false);
    setCurrentView('login');
    // Optionally: clear persisted storage if implemented in future
    try { localStorage.removeItem('auth_token'); localStorage.removeItem('user_role'); } catch {}
  };

  // Apply theme changes to CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    
    // Set accent color
    root.style.setProperty('--theme-accent', appSettings.accentColor);
    
    // Convert hex to RGB for use in rgba() functions
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result 
        ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
        : '212, 165, 116';
    };
    root.style.setProperty('--theme-accent-rgb', hexToRgb(appSettings.accentColor));
    
    // Set font size
    const fontSizeMap = {
      small: '10px',
      medium: '12px',
      large: '14px'
    };
    root.style.setProperty('--base-font-size', fontSizeMap[appSettings.fontSize]);
    
    // Set glow intensity
    const glowMap = {
      low: '0.1',
      medium: '0.15',
      high: '0.2'
    };
    root.style.setProperty('--glow-intensity', glowMap[appSettings.glowIntensity]);
  }, [appSettings]);

  // Search state (receptionist only)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ name?: string; registrationId?: string; email?: string; phone?: string; profilePic?: string; lastVisit?: string; created_at?: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);
  const resultsThumbRef = useRef<HTMLDivElement | null>(null);

  // Map backend patient document to frontend PatientData (partial mapping)
  const mapDocToPatientData = (doc: any): PatientData => {
    const demographics = (doc && doc.demographics) || {};
    const contact = (doc && doc.contactInfo) || {};
    const history = (doc && doc.history) || {};
    
    // Map investigations data (stored under doc.investigations by OPD)
    const investigations = (doc && doc.investigations) || {};
    
    // Map doctor data (stored under doc.doctor by Doctor)
    const doctorData = (doc && doc.doctor) || {};
    
    return {
      patientDetails: {
        name: (doc && doc.name) || '',
        registrationId: (doc && doc.registrationId) || 'Not Assigned',
        age: String(demographics.age || ''),
        sex: demographics.sex || '',
        profilePic: null,
        password: '',
        phone: contact.phone || '',
        email: contact.email || '',
        address: contact.address || '',
        bloodType: demographics.bloodType || '',
        allergies: Array.isArray(doc?.allergies) ? doc.allergies.join(', ') : (doc?.allergies || ''),
        emergencyContact: (doc?.emergencyContact && (doc.emergencyContact.name || '')) || ''
      },
      presentingComplaints: (() => {
        const encounters = Array.isArray(doc?.encounters) ? doc.encounters : [];
        let complaints = [{ id: '1', complaint: '', duration: '' }];
        let complaintHistory = { severity: '', onset: '', aggravating: '', relieving: '', associated: '' };
        
        // First check top-level presentingComplaints field (from receptionist save)
        if (doc?.presentingComplaints) {
          const pc = doc.presentingComplaints;
          if (pc.complaints && Array.isArray(pc.complaints)) {
            complaints = pc.complaints.map((c: any, idx: number) => ({ id: c.id || String(idx + 1), complaint: c.complaint || '', duration: c.duration || '' }));
          }
          if (pc.history && typeof pc.history === 'object') {
            complaintHistory = { ...complaintHistory, ...pc.history };
          }
        }
        // Fallback: check if there are complaints in encounters (from older structure)
        else if (encounters.length > 0) {
          for (const enc of encounters) {
            if (enc && Array.isArray(enc.presentingComplaints) && enc.presentingComplaints.length) {
              complaints = enc.presentingComplaints.map((c: any, idx: number) => ({ id: c.id || String(idx + 1), complaint: c.complaint || '', duration: c.duration || '' }));
              if (enc.complaintHistory) {
                complaintHistory = enc.complaintHistory;
              } else if (enc.history && typeof enc.history === 'object' && enc.history.severity) {
                complaintHistory = enc.history;
              }
              break;
            }
          }
        }
        // Final fallback: use top-level history
        if (complaints[0].complaint === '' && history.severity) {
          complaintHistory = { severity: history.severity || '', onset: history.onset || '', aggravating: history.aggravating || '', relieving: history.relieving || '', associated: history.associated || '' };
        }
        
        return {
          complaints,
          history: complaintHistory,
          timeline: []
        };
      })(),
      medicalHistory: {
        medical: history.medical || [],
        surgical: history.surgical || [],
        familyHistory: history.family || '',
        socialHistory: { 
          smoking: history.socialHistory?.smoking || '', 
          alcohol: history.socialHistory?.alcohol || '', 
          exercise: history.socialHistory?.exercise || '' 
        }
      },
      drugHistory: doc.drugHistory || { allergies: [], currentMeds: [], compliance: { adherenceRate: '', missedDoses: '', lastRefill: '' }, previousMeds: '' },
      optometry: investigations.optometry || doc.optometry || { vision: { unaided: { rightEye: '', leftEye: '' }, withGlass: { rightEye: '', leftEye: '' }, withPinhole: { rightEye: '', leftEye: '' }, bestCorrected: { rightEye: '', leftEye: '' } }, autoRefraction: { ur: { sph: '', cyl: '', axis: '' }, dr: { sph: '', cyl: '', axis: '' } }, finalGlasses: { rightEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, leftEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, add: '', mDist: '' }, oldGlass: { rightEye: { sph: '', cyl: '', axis: '', va: '', add: '' }, leftEye: { sph: '', cyl: '', axis: '', va: '', add: '' } }, additional: { gpAdvisedFor: '', gpAdvisedBy: '', useOfGlass: '', product: '' } },
      iop: investigations.iop || doc.iop || {},
      ophthalmicInvestigations: investigations.ophthalmicInvestigations || doc.ophthalmicInvestigations || {},
      systemicInvestigations: investigations.systemic || doc.systemic || {},
      ophthalmologistExamination: doctorData.examination || {},
      specialExamination: doctorData.specialExamination || {},
      medicationPrescribed: (() => {
        const prescription = doctorData.prescription;
        // Ensure we always have a proper structure with items array
        if (prescription && typeof prescription === 'object') {
          if (Array.isArray(prescription)) {
            // If backend returns prescription as array, wrap it in items
            return { items: prescription, summary: {} };
          }
          if (prescription.items !== undefined) {
            // If items exists, ensure it's an array
            return { items: Array.isArray(prescription.items) ? prescription.items : [], summary: prescription.summary || {} };
          }
          if (prescription.medications !== undefined) {
            // Alternative structure: medications field
            return { items: Array.isArray(prescription.medications) ? prescription.medications : [], summary: prescription.summary || {} };
          }
        }
        // Default empty structure
        return { items: [], summary: {} };
      })(),
      investigationsSurgeries: doctorData.investigationsSurgeries || { investigations: [], surgeries: [] }
    } as PatientData;
  };

  // Keyboard navigation for search results
  useEffect(() => {
    if (!showSearchResults) return;
    // reset selection when results change
    setSelectedIndex(searchResults.length ? 0 : -1);
  }, [searchResults, showSearchResults]);

  useEffect(() => {
    if (selectedIndex < 0) return;
    // scroll selected row into view inside the results container
    try {
      const container = resultsContainerRef.current as HTMLElement | null;
      const el = container?.querySelectorAll('tbody tr')[selectedIndex] as HTMLElement | undefined;
      if (el && container) {
        const elTop = el.offsetTop;
        const elBottom = elTop + el.offsetHeight;
        if (elTop < container.scrollTop) container.scrollTop = elTop;
        else if (elBottom > container.scrollTop + container.clientHeight) container.scrollTop = elBottom - container.clientHeight;
      }
    } catch (e) {}
  }, [selectedIndex]);

  // Keep a custom visible thumb synced with the container scroll so the user always sees a scrollbar
  useEffect(() => {
    const updateThumb = () => {
      const container = resultsContainerRef.current;
      const thumb = resultsThumbRef.current;
      if (!container || !thumb) return;
      const visible = container.clientHeight;
      const total = container.scrollHeight || 1;
      // If nothing to scroll, hide the thumb
      if (total <= visible + 1) {
        thumb.style.opacity = '0';
        return;
      }
      // Thumb height proportional to visible area, with a sensible min
      const thumbH = Math.max(24, Math.floor((visible / total) * visible));
      const maxTop = visible - thumbH;
      const scrollable = Math.max(1, total - visible);
      const scrollRatio = container.scrollTop / scrollable;
      const top = Math.max(0, Math.min(maxTop, Math.round(scrollRatio * maxTop)));
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translateY(${top}px)`;
      thumb.style.opacity = '1';
    };

    // Attach listeners and update immediately
    updateThumb();
    const c = resultsContainerRef.current;
    if (!c) return;
    c.addEventListener('scroll', updateThumb, { passive: true });
    window.addEventListener('resize', updateThumb);

    // Observe mutations in case rows are added/removed
    const mo = new MutationObserver(updateThumb);
    try { mo.observe(c, { childList: true, subtree: true }); } catch {}

    return () => {
      try { c.removeEventListener('scroll', updateThumb); } catch {}
      try { window.removeEventListener('resize', updateThumb); } catch {}
      try { mo.disconnect(); } catch {}
    };
  }, [searchResults, showSearchResults]);

  // Global key handler while overlay is open (captures keys even if input not focused)
  useEffect(() => {
    if (!showSearchResults) return;
    const onKey = (e: KeyboardEvent) => {
      if (!searchResults || searchResults.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(Math.max(i, 0) + 1, searchResults.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        setShowSearchResults(false);
        if (selectedIndex >= 0 && searchResults[selectedIndex]) {
          loadPatientByRegistration(searchResults[selectedIndex].registrationId);
        }
      } else if (e.key === 'Escape') {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showSearchResults, searchResults, selectedIndex]);

  const handleSearchInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchResults || searchResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(Math.max(i, 0) + 1, searchResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && searchResults[selectedIndex]) {
        loadPatientByRegistration(searchResults[selectedIndex].registrationId);
      } else {
        doSearch();
      }
    } else if (e.key === 'Escape') {
      setShowSearchResults(false);
    }
  };

  const doSearch = async (query?: string) => {
    const q = (query !== undefined) ? query : searchQuery;
    if (!q || !q.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setIsSearching(true);
    setShowSearchResults(true);
    try {
      const resp = await fetch(`${API_BASE_URL}/patients/search?q=${encodeURIComponent(q)}`);
      if (!resp.ok) throw new Error('Search failed');
      const data = await resp.json();
      setSearchResults(data.patients || []);
      console.log('[Search] Results:', data.patients || []);
    } catch (err: any) {
      console.error('Search error', err);
      alert('Failed to search patients. See console for details.');
    } finally {
      setIsSearching(false);
    }
  };

  // Debounce timer ref for search
  const searchTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchDropdownRef = useRef<HTMLDivElement | null>(null);
  const [dropdownPos, setDropdownPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const overlayInputRef = useRef<HTMLInputElement | null>(null);

  // Compute dropdown position synchronously when user clicks/focuses so portal can render immediately
  const computeDropdownPos = () => {
    const inp = searchInputRef.current;
    if (!inp) return;
    const rect = inp.getBoundingClientRect();
    const left = Math.max(8, rect.left + window.scrollX);
    const top = rect.bottom + window.scrollY + 6; // small gap
    const width = rect.width;
    setDropdownPos({ left, top, width });
  };

  // When searchQuery changes, run a debounced search (for all roles)
  useEffect(() => {
    if (!showSearchResults) return;

    if (searchTimerRef.current) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }

    if (!searchQuery || !searchQuery.trim()) {
      // If empty, don't query but keep overlay open
      setSearchResults([]);
      return;
    }

    // debounce 300ms
    searchTimerRef.current = window.setTimeout(() => {
      doSearch(searchQuery);
      searchTimerRef.current = null;
    }, 300);

    return () => {
      if (searchTimerRef.current) {
        window.clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
    };
  }, [searchQuery, showSearchResults, userRole]);

  const loadPatientByRegistration = async (registrationId?: string) => {
    if (!registrationId) return;
    try {
      const resp = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(registrationId)}`);
      if (!resp.ok) throw new Error('Patient not found');
      const doc = await resp.json();
      const mapped = mapDocToPatientData(doc);
      setActivePatientData(mapped);
      setLastSavedRegistrationId(registrationId);
      setIsPatientManuallySelected(true);
      setIsNewPatientMode(false);
      setCurrentView('dashboard');
      setShowSearchResults(false);
      setSearchQuery('');
    } catch (err: any) {
      console.error('Load patient error', err);
      alert('Failed to load patient.');
    }
  };

  // Toast notification helper
  const showToast = (message: string, type: 'info' | 'success' | 'warning' = 'info') => {
    setToast({ message, type, visible: true });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
  };

  // Poll for latest patient data every 2 seconds
  // Manual refresh button handler - loads newest patient and auto-saves current one
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      // Step 1: Auto-save current patient's data before loading new one
      if (activePatientData?.patientDetails.registrationId && userRole !== ROLES.RECEPTIONIST) {
        try {
          if (userRole === ROLES.OPD) {
            const cards1to4Payload = {
              patientDetails: activePatientData.patientDetails || {},
              presentingComplaints: activePatientData.presentingComplaints || {},
              medicalHistory: activePatientData.medicalHistory || {},
              drugHistory: activePatientData.drugHistory || {}
            };
            await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}?updated_by=${encodeURIComponent(userRole ?? '')}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(cards1to4Payload)
            });
            const investigationsPayload = {
              optometry: activePatientData.optometry || {},
              iop: activePatientData.iop || {},
              ophthalmicInvestigations: activePatientData.ophthalmicInvestigations || {},
              systemic: activePatientData.systemicInvestigations || {}
            };
            await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}/investigations?updated_by=${encodeURIComponent(userRole ?? '')}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(investigationsPayload)
            });
          } else if (userRole === ROLES.DOCTOR) {
            const cards1to4Payload = {
              patientDetails: activePatientData.patientDetails || {},
              presentingComplaints: activePatientData.presentingComplaints || {},
              medicalHistory: activePatientData.medicalHistory || {},
              drugHistory: activePatientData.drugHistory || {}
            };
            await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}?updated_by=${encodeURIComponent(userRole ?? '')}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(cards1to4Payload)
            });
            const investigationsPayload = {
              optometry: activePatientData.optometry || {},
              iop: activePatientData.iop || {},
              ophthalmicInvestigations: activePatientData.ophthalmicInvestigations || {},
              systemic: activePatientData.systemicInvestigations || {}
            };
            await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}/investigations?updated_by=${encodeURIComponent(userRole ?? '')}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(investigationsPayload)
            });
            const doctorPayload = {
              examination: (activePatientData as any).ophthalmologistExamination || {},
              prescription: (activePatientData as any).medicationPrescribed || {},
              specialExamination: (activePatientData as any).specialExamination || {},
              investigationsSurgeries: (activePatientData as any).investigationsSurgeries || {}
            };
            await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(activePatientData.patientDetails.registrationId)}/doctor?updated_by=${encodeURIComponent(userRole ?? '')}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(doctorPayload)
            });
          }
        } catch (saveErr) {
          console.error('Auto-save during refresh failed:', saveErr);
          // Continue anyway, don't block the refresh
        }
      }

      // Step 2: Fetch the newest patient from backend
      const resp = await fetch(`${API_BASE_URL}/patients/recent`);
      if (!resp.ok) throw new Error('Failed to load newest patient');
      const doc = await resp.json();
      
      // Step 3: Map and display
      const mapped = mapDocToPatientData(doc);
      setActivePatientData(mapped);
      setIsPatientManuallySelected(true);
      lastPolledDataRef.current = JSON.stringify(mapped);
      
      showToast('✓ Loaded newest patient successfully', 'success');
    } catch (err) {
      showToast('✗ Failed to load newest patient', 'warning');
      console.error('Refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Close search overlay on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSearchResults(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // When the overlay opens, focus its input so typing starts immediately
  useEffect(() => {
    if (showSearchResults) {
      window.requestAnimationFrame(() => {
        overlayInputRef.current?.focus();
      });
    }
  }, [showSearchResults]);

  // Close search dropdown when clicking outside (no overlay mode)
  useEffect(() => {
    if (!showSearchResults) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchDropdownRef.current && searchInputRef.current) {
        if (searchDropdownRef.current.contains(target) || searchInputRef.current.contains(target as any)) {
          return;
        }
      }
      setShowSearchResults(false);
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => window.removeEventListener('mousedown', onMouseDown);
  }, [showSearchResults]);

  // Calculate portal dropdown position so it sits above other stacking contexts
  useEffect(() => {
    if (!showSearchResults) {
      setDropdownPos(null);
      return;
    }

    const updatePos = () => {
      const inp = searchInputRef.current;
      if (!inp) return;
      const rect = inp.getBoundingClientRect();
      // Position the dropdown just under the input, account for page scroll
      const left = Math.max(8, rect.left + window.scrollX);
      const top = rect.bottom + window.scrollY + 6; // small gap
      const width = rect.width;
      setDropdownPos({ left, top, width });
    };

    // Update immediately and on resize/scroll
    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    const ro = new ResizeObserver(updatePos);
    if (searchInputRef.current) ro.observe(searchInputRef.current);

    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      try { ro.disconnect(); } catch {}
    };
  }, [showSearchResults]);

  // When an OPD user logs in, automatically load the most recent patient into the dashboard
  // BUT: don't auto-load if the user has manually selected a patient
  useEffect(() => {
    async function loadRecentForOPDOrDoctor() {
      if (userRole !== ROLES.OPD && userRole !== ROLES.DOCTOR) return;
      if (isPatientManuallySelected) return;
      try {
        const resp = await fetch(`${API_BASE_URL}/patients/recent`);
        if (!resp.ok) return;
        const doc = await resp.json();
        // Map backend patient doc to frontend PatientData shape (partial)
        // Extract history fields stored at the document root and map them
        // into the presentingComplaints.history and medicalHistory structures
        // so the OPD cards display the receptionist-provided values.
  const backendOptometry = (doc.investigations && doc.investigations.optometry) || doc.optometry;
  const backendIop = (doc.investigations && doc.investigations.iop) || doc.iop;
  const backendOphthalmic = (doc.investigations && doc.investigations.ophthalmicInvestigations) || doc.ophthalmicInvestigations;
  const backendSystemic = (doc.investigations && doc.investigations.systemic) || doc.systemic;
        const hist = doc.history || {};
        const defaultOptometry = {
          vision: { unaided: { rightEye: '', leftEye: '' }, withGlass: { rightEye: '', leftEye: '' }, withPinhole: { rightEye: '', leftEye: '' }, bestCorrected: { rightEye: '', leftEye: '' } },
          autoRefraction: { ur: { sph: '', cyl: '', axis: '' }, dr: { sph: '', cyl: '', axis: '' } },
          finalGlasses: { rightEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, leftEye: { sph: '', cyl: '', axis: '', prism: '', va: '', nv: '' }, add: '', mDist: '' },
          oldGlass: { rightEye: { sph: '', cyl: '', axis: '', va: '', add: '' }, leftEye: { sph: '', cyl: '', axis: '', va: '', add: '' } },
          additional: { gpAdvisedFor: '', gpAdvisedBy: '', useOfGlass: '', product: '' }
        };

        const mapped: PatientData = {
          patientDetails: {
            name: doc.name || '',
            registrationId: doc.registrationId || 'Not Assigned',
            age: String((doc.demographics && doc.demographics.age) || ''),
            sex: (doc.demographics && doc.demographics.sex) || '',
            profilePic: doc.profilePic || null,
            password: '',
            phone: (doc.contactInfo && doc.contactInfo.phone) || '',
            email: (doc.contactInfo && doc.contactInfo.email) || '',
            address: (doc.contactInfo && doc.contactInfo.address) || '',
            bloodType: (doc.demographics && doc.demographics.bloodType) || '',
            allergies: Array.isArray(doc.allergies) ? doc.allergies.join(', ') : (doc.allergies || ''),
            emergencyContact: (doc.emergencyContact && `${doc.emergencyContact.name} - ${doc.emergencyContact.phone}`) || ''
          },
          presentingComplaints: {
            complaints: (doc.encounters && doc.encounters[0] && doc.encounters[0].presentingComplaints) || [{ id: '1', complaint: '', duration: '' }],
            history: {
              severity: hist.severity || '',
              onset: hist.onset || '',
              aggravating: hist.aggravating || '',
              relieving: hist.relieving || '',
              associated: hist.associated || ''
            },
            timeline: []
          },
          medicalHistory: {
            medical: hist.medical || [],
            surgical: hist.surgical || [],
            familyHistory: hist.family || '',
            socialHistory: { smoking: '', alcohol: '', exercise: '' }
          },
          drugHistory: doc.drugHistory || { allergies: [], currentMeds: [], compliance: { adherenceRate: '', missedDoses: '', lastRefill: '' }, previousMeds: '' },

          optometry: backendOptometry || defaultOptometry,
          iop: backendIop || {},
          ophthalmicInvestigations: backendOphthalmic || {},
          systemicInvestigations: backendSystemic || {} };

        setActivePatientData(mapped);
      } catch (err) {
        // ignore load errors
      }
    }
    loadRecentForOPDOrDoctor();
  }, [userRole, isPatientManuallySelected]);

  const visibleCards = useMemo(() => userRole ? CARD_ACCESS[userRole] : [], [userRole]);

  const handleViewChange = (view: 'dashboard' | 'analytics' | 'billing' | 'login' | 'documents' | 'notifications' | 'settings' | 'queue' | 'camera' | 'visit-history') => {
    // If the user clicked the profile/login icon while authenticated, open settings/profile instead of the login screen
    if (view === 'login') {
      if (isAuthenticated) {
        setCurrentView('settings');
      } else {
        setCurrentView('login');
      }
      return;
    }

    // Protect all non-login views behind authentication
    if (!isAuthenticated) {
      // Minimal UX: send user to login and inform them
      alert('Please sign in to access the dashboard.');
      setCurrentView('login');
      return;
    }

    setCurrentView(view);
  };

  const renderCard = (cardName: string, CardComponent: React.ElementType, props: any) => {
    const isVisible = visibleCards.includes(cardName);

    // Determine which dashboard row the card belongs to
    const cardRow = (name: string) => {
      const row1 = ['PatientDetailsCard', 'VitalSignsCard', 'AppointmentsCard', 'MedicationsCard'];
      const row2 = ['OptometryCard', 'IOPCard', 'OphthalmicInvestigationsCard', 'SystemicInvestigationsCard'];
      const row3 = ['OphthalmologistExaminationCard', 'SpecialExaminationCard', 'MedicationPrescribedCard', 'InvestigationsSurgeriesCard'];
      if (row1.includes(name)) return 1;
      if (row2.includes(name)) return 2;
      if (row3.includes(name)) return 3;
      return 0;
    };

    const row = cardRow(cardName);
    let isEditableForRole = true;
    let containerClass = 'transition-all duration-300';
    let tooltipText = '';

    // RECEPTIONIST: Can edit cards 1-4 (rows 1)
    if (userRole === ROLES.RECEPTIONIST) {
      if (row === 1) {
        isEditableForRole = true;
      } else if (row > 1) {
        isEditableForRole = false;
        containerClass += ' blur-sm pointer-events-none opacity-50';
        tooltipText = 'Only OPD and Doctor can access this section';
      }
    }
    
    // OPD: Can edit cards 1-8 (rows 1-2), row 3 is disabled
    if (userRole === ROLES.OPD) {
      if (row === 1 || row === 2) {
        isEditableForRole = true;
      } else if (row === 3) {
        isEditableForRole = false;
        containerClass += ' blur-sm pointer-events-none opacity-50';
        tooltipText = 'Only Doctor can access this section';
      }
    }

    // DOCTOR: Can edit all cards 1-12 (rows 1-3)
    if (userRole === ROLES.DOCTOR) {
      isEditableForRole = true;
    }

    // If the card isn't visible for the role at all, blur/disable it
    if (!isVisible) {
      isEditableForRole = false;
      containerClass += ' blur-sm pointer-events-none opacity-50';
      tooltipText = 'You do not have access to this section';
    }

    return (
      <div className={containerClass} title={tooltipText}>
        <CardComponent
          isEditable={isEditableForRole}
          {...props}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
  <Sidebar currentView={currentView} onViewChange={(view) => handleViewChange(view)} />

      {/* Main Content */}
      <div className="ml-16">
        {/* Header */}
        <header className="border-b border-[#2a2a2a] bg-[#0a0a0a] sticky top-0 z-40">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <EditableText
                value={dashboardTitle}
                onSave={setDashboardTitle}
                className="text-white"
                placeholder="Enter dashboard title"
              />
              <EditableText
                value={dashboardSubtitle}
                onSave={setDashboardSubtitle}
                className="text-[#8B8B8B] text-xs mt-1"
                placeholder="Enter subtitle"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <button type="button" onClick={() => {
                  setShowSearchResults(true);
                  window.requestAnimationFrame(() => { overlayInputRef.current?.focus(); });
                }} className="absolute left-1 top-1/2 -translate-y-1/2 p-1">
                  <Search className="w-4 h-4 text-[#6B6B6B]" />
                </button>
                <input
                  type="text"
                  placeholder="Search by name, email, phone, or registration ID"
                  ref={(el) => { searchInputRef.current = el; }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { doSearch(); } }}
                  onFocus={() => { setShowSearchResults(true); computeDropdownPos(); }}
                  className="bg-[#121212] border border-[#2a2a2a] rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-[#6B6B6B] focus:outline-none focus:border-[#D4A574] w-64"
                />
              </div>
              {/* Refresh button next to search - only for OPD and Doctor */}
              {userRole !== ROLES.RECEPTIONIST && (
                <button
                  onClick={handleManualRefresh}
                  disabled={isRefreshing || !activePatientData}
                  title="Load newest patient and auto-save current one"
                  className="p-2 rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] text-[#9aa0a6] hover:text-[#D4A574] hover:border-[#D4A574] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>

            {/* Full-screen rectangular search panel (portal) */}
            {showSearchResults && createPortal(
              <div ref={(el) => { searchDropdownRef.current = el; return; }} style={{ position: 'fixed', left: 0, top: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999 }}>
                {/* Top-right close X */}
                <button onClick={() => setShowSearchResults(false)} aria-label="Close search" className="absolute right-6 top-6 text-[#8B8B8B] hover:text-white z-50">✕</button>

                <div className="h-full w-full flex items-center justify-center">
                  <div className="w-full max-w-5xl mx-6 bg-[#050505] text-white rounded-md shadow-2xl overflow-visible" style={{ pointerEvents: 'auto', height: '90vh', display: 'flex', flexDirection: 'column' }}>
                    <div className="px-4 py-3 border-b border-[#262626] sticky top-0 z-40 bg-[#050505] flex-shrink-0">
                      <div className="flex items-center gap-3">
                        <Search className="w-4 h-4 text-[#9aa0a6]" />
                        <input
                          ref={(el) => { overlayInputRef.current = el; }}
                          type="text"
                          placeholder="Search by name, email, phone or registration id"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={handleSearchInputKeyDown}
                          className="w-full bg-transparent border border-[#111111] rounded-md px-3 py-2 text-sm text-white placeholder-[#9aa0a6] focus:outline-none focus:border-[#D4A574]"
                        />
                          </div>
                          <div className="text-xs text-[#9aa0a6] mt-2">{isSearching ? 'Searching...' : `${searchResults.length} results`}</div>
                          <div className="text-xs text-[#6b7280] mt-1">Use ↑/↓ to navigate, Enter to select, scroll with mouse wheel, Esc to close</div>
                        </div>

                        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                          {searchResults.length === 0 ? (
                            <div className="text-center text-sm text-[#9aa0a6] flex items-center justify-center">No matches</div>
                          ) : (
                            <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                              <div
                                className="relative search-results-container flex-1"
                                ref={(el) => { resultsContainerRef.current = el; }}
                                tabIndex={0}
                                data-debug-search-results="1"
                                style={{ 
                                  overflowY: 'scroll', 
                                  overflowX: 'auto',
                                  scrollBehavior: 'smooth',
                                  scrollbarWidth: 'auto',
                                  scrollbarColor: '#D4A574 #0a0a0a',
                                  margin: 0,
                                  padding: 0
                                }}
                                onWheel={(e) => {
                                  const c = resultsContainerRef.current as HTMLElement | null;
                                  if (c) {
                                    c.scrollTop += (e as React.WheelEvent).deltaY * 0.8;
                                    e.preventDefault();
                                  }
                                }}
                              >
                                {/* Visual persistent thumb for browsers/OS that hide native scrollbars */}
                                <div ref={(el) => { resultsThumbRef.current = el; }} className="search-scroll-thumb" aria-hidden="true" />
                                <table className="w-full border-collapse search-results-table" style={{ tableLayout: 'auto', margin: 0, padding: 0, borderSpacing: 0 }}>
                                  <thead>
                                    <tr>
                                      <th className="px-3 py-2 text-center text-xs text-[#e6eef2] uppercase tracking-wide border-b border-r border-[#262626] font-semibold sticky top-0 bg-[#050505] z-40 w-12">S.NO</th>
                                      <th className="px-4 py-2 text-left text-xs text-[#e6eef2] uppercase tracking-wide border-b border-r border-[#262626] font-semibold sticky top-0 bg-[#050505] z-40">Name</th>
                                      <th className="px-4 py-2 text-left text-xs text-[#e6eef2] uppercase tracking-wide border-b border-r border-[#262626] font-semibold sticky top-0 bg-[#050505] z-40">Email</th>
                                      <th className="px-4 py-2 text-left text-xs text-[#e6eef2] uppercase tracking-wide border-b border-r border-[#262626] font-semibold sticky top-0 bg-[#050505] z-40">Phone</th>
                                      <th className="px-4 py-2 text-right text-xs text-[#e6eef2] uppercase tracking-wide border-b border-r border-[#262626] font-semibold sticky top-0 bg-[#050505] z-40">Registration ID</th>
                                      <th className="px-4 py-2 text-right text-xs text-[#e6eef2] uppercase tracking-wide border-b border-[#262626] font-semibold sticky top-0 bg-[#050505] z-40">Time</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {searchResults.map((r, idx) => {
                                      const lv = r.lastVisit || r.created_at || null;
                                      let formattedDate: string | null = null;
                                      if (lv) {
                                        const d = new Date(lv);
                                        formattedDate = isNaN(d.getTime()) ? String(lv) : d.toLocaleString();
                                      }
                                      return (
                                        <tr
                                          key={r.registrationId || Math.random().toString(36).slice(2)}
                                          className={`hover:bg-[#070707] even:bg-[#060606] cursor-pointer border-b border-[#262626] ${selectedIndex === idx ? 'bg-[#111111] border-l-4 border-[#D4A574]' : ''}`}
                                          onClick={() => loadPatientByRegistration(r.registrationId)}
                                          onMouseEnter={() => setSelectedIndex(idx)}
                                        >
                                          <td className="px-3 py-2 align-top text-center border-r border-[#262626] text-xs text-[#9aa0a6] font-medium">
                                            {idx + 1}
                                          </td>
                                          <td className="px-4 py-2 align-top border-r border-[#262626]">
                                            <div className="flex items-center gap-3">
                                              <div className="w-9 h-9 rounded-full bg-[#0b0b0b] flex items-center justify-center overflow-hidden flex-shrink-0 ring-1 ring-[#111111]">
                                                {r.profilePic ? (
                                                  // eslint-disable-next-line @next/next/no-img-element
                                                  <img src={r.profilePic} alt="avatar" className="w-full h-full object-cover" />
                                                ) : (
                                                  <span className="text-xs text-[#c7ced2] font-semibold">{(r.name || 'U').split(' ').map(s => s[0]).slice(0,2).join('')}</span>
                                                )}
                                              </div>
                                              <div className="min-w-0">
                                                <div className="text-sm text-white font-semibold truncate">{r.name || 'Unnamed'}</div>
                                              </div>
                                            </div>
                                          </td>
                                          <td className="px-4 py-2 align-top border-r border-[#262626]">
                                            <div className="text-sm text-[#e6e6e6] truncate">{r.email || '—'}</div>
                                          </td>
                                          <td className="px-4 py-2 align-top border-r border-[#262626]">
                                            <div className="text-sm text-[#c7ced2]">{r.phone || '—'}</div>
                                          </td>
                                          <td className="px-4 py-2 align-top text-xs text-[#e6e6e6] whitespace-nowrap font-mono text-right border-r border-[#262626]">{r.registrationId || 'Not assigned'}</td>
                                          <td className="px-4 py-2 align-top text-xs text-[#9aa0a6] text-right">{formattedDate || '—'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>,
                  document.body
                )}

              {isNewPatientMode ? (
                <button
                  onClick={handleSavePatientClick}
                  className="flex items-center gap-2 px-3 py-2 bg-[#4CAF50] text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-semibold"
                >
                  <Save className="w-4 h-4" /> Save Patient
                </button>
              ) : userRole === ROLES.RECEPTIONIST && activePatientData ? (
                <>
                  <button
                    onClick={handleSavePatientClick}
                    className="flex items-center gap-2 px-3 py-2 bg-[#4CAF50] text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-semibold"
                  >
                    <Save className="w-4 h-4" /> Save
                  </button>
                  <button
                    onClick={() => setShowAppointmentModal(true)}
                    className="flex items-center gap-2 px-3 py-2 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-colors text-xs font-semibold"
                  >
                    <Calendar className="w-4 h-4" /> Book Appointment
                  </button>
                </>
              ) : userRole === ROLES.OPD && activePatientData ? (
                <button
                  onClick={handleOPDSave}
                  className="flex items-center gap-2 px-3 py-2 bg-[#4CAF50] text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-semibold"
                >
                  <Save className="w-4 h-4" /> Save
                </button>
              ) : userRole === ROLES.DOCTOR && activePatientData ? (
                <button
                  onClick={handleDoctorSave}
                  className="flex items-center gap-2 px-3 py-2 bg-[#4CAF50] text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-semibold"
                >
                  <Save className="w-4 h-4" /> Save
                </button>
              ) : (
                <>
                  <button
                    onClick={handleSavePatientClick}
                    className="flex items-center gap-2 px-3 py-2 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-colors text-xs font-semibold"
                  >
                    <Save className="w-4 h-4" /> Save
                  </button>
                  <button
                    onClick={() => setShowAppointmentModal(true)}
                    className="flex items-center gap-2 px-3 py-2 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-colors text-xs font-semibold"
                  >
                    <Calendar className="w-4 h-4" /> Book Appointment
                  </button>
                </>
              )}

              <div className="w-px h-6 bg-[#2a2a2a] mx-2"></div>
              
              <button className="p-2 hover:bg-[#1a1a1a] rounded-lg transition-colors relative">
                <Bell className="w-5 h-5 text-[#8B8B8B]" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-[#D4A574] rounded-full"></span>
              </button>

              <button className="p-2 hover:bg-[#1a1a1a] rounded-lg transition-colors">
                <Settings className="w-5 h-5 text-[#8B8B8B]" />
              </button>

              {isAuthenticated && (
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 bg-[#E57373] text-white rounded-lg hover:bg-[#F44336] transition-colors text-xs font-semibold"
                >
                  Logout
                </button>
              )}

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#8B8B8B]">UTC +0</span>
                <span className="text-white">19:55</span>
              </div>
            </div>
          </header>

        {/* Dashboard Grid */}
        <main className="p-6 relative">
          {/* Background decorative images */}
          <div className="fixed top-0 right-0 w-1/3 h-1/2 opacity-10 pointer-events-none">
            <ImageWithFallback
              src="https://images.unsplash.com/photo-1682663947124-88b7b7e12889?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxleWUlMjBhbmF0b215JTIwbWVkaWNhbHxlbnwxfHx8fDE3NjA3NzE4ODN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
              alt="Eye anatomy medical background"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="fixed bottom-0 right-0 w-1/2 h-1/2 opacity-10 pointer-events-none">
            <ImageWithFallback
              src="https://images.unsplash.com/photo-1705071393219-7c0c65afa314?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxyZXRpbmElMjBleWUlMjBleGFtaW5hdGlvbnxlbnwxfHx8fDE3NjA3NzE4ODR8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
              alt="Retina eye examination background"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Content with relative positioning */}
          <div className="relative z-10">
            {currentView === 'login' ? (
              <UserLoginView onAuthSuccess={(user) => {
                // user.role expected like 'receptionist' | 'opd' | 'doctor' | 'patient'
                const roleStr = (user.role || '').toLowerCase();
                if (roleStr === 'receptionist' || roleStr === 'opd' || roleStr === 'doctor' || roleStr === 'patient') {
                  setUserRole(roleStr as UserRole);
                } else {
                  setUserRole(ROLES.RECEPTIONIST);
                }
                // mark authenticated and open dashboard
                setIsAuthenticated(true);
                setCurrentUserName(user.username || null);
                // initialize an empty/new patient so dashboard can render
                setActivePatientData(defaultPatientData);
                setCurrentView('dashboard');
              }} />
            ) : currentView === 'dashboard' && activePatientData ? (
              <>
                {/* Row 1 */}
                <div className="grid grid-cols-4 gap-6 mb-6">
                  {renderCard('PatientDetailsCard', PatientDetailsCard, { data: activePatientData.patientDetails, updateData: updateActivePatientData, displaySource: 'recent' })}
                  {renderCard('VitalSignsCard', VitalSignsCard, { data: activePatientData.presentingComplaints, updateData: updateActivePatientData })}
                  {renderCard('AppointmentsCard', AppointmentsCard, { data: activePatientData.medicalHistory, updateData: updateActivePatientData })}
                  {renderCard('MedicationsCard', MedicationsCard, { data: activePatientData.drugHistory, updateData: updateActivePatientData })}
                </div>

                {/* Row 2 */}
                <div className="grid grid-cols-4 gap-6 mb-6">
                  {renderCard('OptometryCard', OptometryCard, { data: activePatientData.optometry, updateData: updateActivePatientData })}
                  {renderCard('IOPCard', IOPCard, { data: activePatientData.iop, updateData: updateActivePatientData })}
                  {renderCard('OphthalmicInvestigationsCard', OphthalmicInvestigationsCard, { data: activePatientData.ophthalmicInvestigations, updateData: updateActivePatientData })}
                  {renderCard('SystemicInvestigationsCard', SystemicInvestigationsCard, { data: activePatientData.systemicInvestigations, updateData: updateActivePatientData })}
                </div>

                {/* Row 3 */}
                <div className="grid grid-cols-4 gap-6">
                    {renderCard('SystemicInvestigationsCard', SystemicInvestigationsCard, { data: activePatientData.systemicInvestigations, updateData: updateActivePatientData })}
                    {renderCard('OphthalmologistExaminationCard', OphthalmologistExaminationCard, { data: activePatientData.ophthalmologistExamination, updateData: updateActivePatientData })}
                    {renderCard('SpecialExaminationCard', SpecialExaminationCard, { data: activePatientData.specialExamination, updateData: updateActivePatientData })}
                    {renderCard('MedicationPrescribedCard', MedicationPrescribedCard, { data: activePatientData.medicationPrescribed, updateData: updateActivePatientData })}
                </div>
              </>
            ) : currentView === 'dashboard' && !activePatientData ? (
              <div className="text-center text-[#8B8B8B]">
                <p>Search for a patient or create a new one to begin.</p>
              </div>
            ) : currentView === 'analytics' ? (
              <AnalyticsView />
            ) : currentView === 'billing' ? (
              <BillingView />
            ) : currentView === 'documents' ? (
              // Prefer an explicitly saved registration id (lastSavedRegistrationId).
              // Fall back to active patient's registrationId only if it's a real id (not the placeholder 'Not Assigned').
              (() => {
                const computedPatientRegistrationId = (lastSavedRegistrationId) ? lastSavedRegistrationId : (
                  activePatientData && activePatientData.patientDetails && activePatientData.patientDetails.registrationId && activePatientData.patientDetails.registrationId !== 'Not Assigned'
                    ? activePatientData.patientDetails.registrationId
                    : undefined
                );
                return <DocumentsView patientRegistrationId={computedPatientRegistrationId} />;
              })()
            ) : currentView === 'settings' ? (
              <SettingsView appSettings={appSettings} setAppSettings={setAppSettings} />
            ) : currentView === 'queue' ? (
              <PatientsQueue />
            ) : currentView === 'camera' ? (
              <CameraView patientRegistrationId={lastSavedRegistrationId || undefined} />
            ) : (
              <NotificationsView />
            )}
          </div>
        </main>
      </div>
      {/* Appointment modal (portal) */}
      {showAppointmentModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-60 backdrop-blur-sm" onClick={() => setShowAppointmentModal(false)} />
          <div className="relative z-60 w-full max-w-lg mx-4">
            <div className="bg-[#0b0b0b] rounded-lg p-6 border border-[#2a2a2a] shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-white text-lg font-semibold mb-4">Book Appointment</h3>
              
              {/* Patient Search Section */}
              <div className="mb-5 pb-5 border-b border-[#2a2a2a]">
                <label className="text-sm text-[#B8B8B8] block mb-2">Search Patient (Optional)</label>
                <input
                  type="text"
                  placeholder="Search by name, email, or phone..."
                  value={patientSearchQuery}
                  onChange={(e) => handlePatientSearch(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-[#111] text-white border border-[#222] placeholder-gray-500"
                />
                
                {/* Search Results Dropdown */}
                {patientSearchQuery && (
                  <div className="mt-2 bg-[#111] border border-[#2a2a2a] rounded max-h-48 overflow-y-auto">
                    {patientSearchLoading ? (
                      <div className="p-3 text-gray-400 text-sm">Searching...</div>
                    ) : patientSearchResults.length > 0 ? (
                      <div>
                        {patientSearchResults.map((patient, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSelectPatientFromSearch(patient)}
                            className="w-full text-left px-3 py-2 hover:bg-[#1a1a1a] border-b border-[#222] last:border-b-0 text-white text-sm"
                          >
                            <div className="font-medium">{patient.patient_name}</div>
                            <div className="text-xs text-gray-400">{patient.email || patient.phone || 'No contact info'}</div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 text-gray-400 text-sm">No patients found</div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-sm text-[#B8B8B8]">Patient name</label>
                  <input value={appointmentForm.patient_name} onChange={(e) => handleAppointmentChange('patient_name', e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#111] text-white border border-[#222]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-[#B8B8B8]">Email (Optional)</label>
                    <input type="email" value={appointmentForm.patient_email} onChange={(e) => handleAppointmentChange('patient_email', e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#111] text-white border border-[#222]" placeholder="patient@example.com" />
                  </div>
                  <div>
                    <label className="text-sm text-[#B8B8B8]">Phone (Optional)</label>
                    <input type="tel" value={appointmentForm.patient_phone} onChange={(e) => handleAppointmentChange('patient_phone', e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#111] text-white border border-[#222]" placeholder="+91 XXXXX XXXXX" />
                  </div>
                </div>
                <div>
                  <label className="text-sm text-[#B8B8B8]">What's the problem</label>
                  <input value={appointmentForm.problem} onChange={(e) => handleAppointmentChange('problem', e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#111] text-white border border-[#222]" />
                </div>
                <div>
                  <label className="text-sm text-[#B8B8B8]">Doctor name</label>
                  <select value={appointmentForm.doctor_name} onChange={(e) => handleAppointmentChange('doctor_name', e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#111] text-white border border-[#222]">
                    <option value="">Select doctor</option>
                    {doctorsList.map((d) => (
                      <option key={d.username} value={d.full_name}>{d.full_name} ({d.username})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-[#B8B8B8]">Receptionist name</label>
                  <input value={appointmentForm.receptionist_name || currentUserName || ''} onChange={(e) => handleAppointmentChange('receptionist_name', e.target.value)} className="w-full mt-1 px-3 py-2 rounded bg-[#111] text-white border border-[#222]" />
                </div>
                <div>
                  <label className="text-sm text-[#B8B8B8]">Date & Time (IST)</label>
                  <input value={appointmentForm.appointment_datetime} onChange={(e) => handleAppointmentChange('appointment_datetime', e.target.value)} type="datetime-local" className="w-full mt-1 px-3 py-2 rounded bg-[#111] text-white border border-[#222]" />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button onClick={() => setShowAppointmentModal(false)} className="px-4 py-2 bg-[#1a1a1a] text-white rounded">Cancel</button>
                <button onClick={submitAppointment} className="px-4 py-2 bg-[#D4A574] text-black rounded">Save</button>
              </div>
            </div>
          </div>
        </div>
      , document.body)}

      {/* Toast Notification */}
      {toast.visible && (
        <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg text-white text-sm font-medium flex items-center gap-2 z-50 animate-fade-in ${
          toast.type === 'success' ? 'bg-green-600' :
          toast.type === 'warning' ? 'bg-orange-600' :
          'bg-blue-600'
        }`}>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}