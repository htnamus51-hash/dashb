import React, { useEffect, useState } from 'react';
import { X, RotateCcw, CheckCircle, XCircle, Trash2 } from 'lucide-react';

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8008';

type Appointment = {
  _id?: string;
  patient_name?: string;
  problem?: string;
  doctor_name?: string;
  receptionist_name?: string;
  appointment_datetime?: string; // UTC string
  appointment_datetime_local?: string; // optional local string
  created_at?: string;
  seen?: boolean;
  seen_at?: string;
};

interface PatientsQueueProps {
  onBackClick?: () => void;
}

export default function PatientsQueue({ onBackClick }: PatientsQueueProps) {
  const [loading, setLoading] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/appointments`);
      if (!res.ok) {
        const txt = await res.text().catch(() => res.statusText || 'Error');
        setError(`Server error: ${res.status} ${txt}`);
        console.error('appointments fetch failed', res.status, txt);
        return;
      }
      const j = await res.json();
      const list = Array.isArray(j.appointments) ? j.appointments : (j || []);
      setAppointments(list);
      // inform listeners (sidebar) about current unseen queue count
      const unseenCount = list.filter((a: Appointment) => !a.seen).length;
      try { window.dispatchEvent(new CustomEvent('queueCount', { detail: unseenCount })); } catch (e) {}
    } catch (e) {
      // expose an error so user sees something instead of a blank box
      const msg = (e && (e as any).message) ? (e as any).message : String(e);
      setError('Unable to load appointments. ' + msg + ' (Is the backend running?)');
      console.error('fetchAppointments error', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const onOpen = (ev: any) => {
      // Fetch appointments when component mounts or event fires
      fetchAppointments();
    };
    const onCreated = (_e: any) => {
      // If new appointment created, refresh immediately
      fetchAppointments();
    };

    window.addEventListener('openPatientsQueue', onOpen as EventListener);
    window.addEventListener('appointmentCreated', onCreated as EventListener);

    // Fetch on component mount
    fetchAppointments();

    // also poll every 8s to keep fresh
    let poll: any = null;
    poll = setInterval(fetchAppointments, 8000);

    return () => {
      window.removeEventListener('openPatientsQueue', onOpen as EventListener);
      window.removeEventListener('appointmentCreated', onCreated as EventListener);
      if (poll) clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full h-full min-h-screen bg-black/60 backdrop-blur-md text-white flex flex-col">
      {/* Header */}
      <div className="bg-black/40 backdrop-blur-md border-b border-[#2a2a2a]/50 p-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h2 className="text-2xl font-semibold">Patients Queue</h2>
          <p className="text-xs text-[#8B8B8B] mt-1">Active appointments waiting</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-2 text-[#9b9b9b] rounded hover:bg-[#1a1a1a]" onClick={() => fetchAppointments()}>
            <RotateCcw className="w-4 h-4" />
            Refresh
          </button>
          {onBackClick && (
            <button className="w-9 h-9 rounded flex items-center justify-center hover:bg-[#1a1a1a]" onClick={onBackClick}>
              <X className="w-5 h-5 text-[#8B8B8B]" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {loading && <div className="text-sm text-[#AAAAAA]">Loading appointments...</div>}
        {error && <div className="text-sm text-[#ffb3a7] bg-red-900/20 border border-red-700 rounded p-3">{error}</div>}
        {!loading && !error && appointments.length === 0 && <div className="text-sm text-[#AAAAAA]">No patients in queue</div>}

        {!loading && !error && appointments.length > 0 && (
          <div className="space-y-3 max-w-6xl">
            {appointments.filter(a => !a.seen).map((a) => {
              const dtLocal = a.appointment_datetime_local
                ? a.appointment_datetime_local
                : a.appointment_datetime
                  ? new Date(a.appointment_datetime).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false })
                  : '';
              const isExpanded = expandedId === String(a._id);
              return (
                <div key={String(a._id ?? Math.random())} className={`bg-white/10 backdrop-blur-sm border border-white/20 rounded-md ${isExpanded ? 'p-4' : 'p-3'}`}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setExpandedId(isExpanded ? null : String(a._id))}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setExpandedId(isExpanded ? null : String(a._id)); }}
                    className="flex items-start justify-between cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-base">{a.patient_name || 'Unknown'}</div>
                      <div className="text-sm text-[#b0b0b0] mt-1">Doctor: <span className="text-[#e0e0e0]">{a.doctor_name || '—'}</span></div>
                      <div className="text-sm text-[#b0b0b0]">Problem: <span className="text-[#e0e0e0]">{a.problem || '—'}</span></div>
                    </div>
                    <div className="ml-4 text-right flex-shrink-0">
                      <div className="text-sm text-[#d4a574] font-semibold">{dtLocal}</div>
                      <div className="text-xs text-[#9b9b9b] mt-1">Booked: {a.created_at ? new Date(a.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }) : ''}</div>
                    </div>
                    <div className="ml-4 flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            // First, save the patient to patients_seen collection
                            const saveRes = await fetch(`${API_BASE_URL}/patients-seen?appointment_id=${a._id}`, { method: 'POST' });
                            if (saveRes.ok) {
                              // Then mark as seen in appointments
                              const res = await fetch(`${API_BASE_URL}/appointments/${a._id}/seen`, { method: 'PATCH' });
                              if (res.ok) {
                                // Dispatch event to update Patient Details card
                                window.dispatchEvent(new CustomEvent('patientSeen', { detail: a }));
                                await fetchAppointments();
                              }
                            }
                          } catch (err) {
                            console.error('Error marking seen:', err);
                          }
                        }}
                        className="p-1 hover:scale-110 transition-transform"
                        title="Mark as done (seen)"
                      >
                        <CheckCircle className="w-5 h-5 text-green-500 hover:text-green-400" />
                      </button>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            const res = await fetch(`${API_BASE_URL}/appointments/${a._id}/unseen`, { method: 'PATCH' });
                            if (res.ok) {
                              await fetchAppointments();
                            }
                          } catch (err) {
                            console.error('Error marking unseen:', err);
                          }
                        }}
                        className="p-1 hover:scale-110 transition-transform"
                        title="Mark as not done (not seen)"
                      >
                        <XCircle className="w-5 h-5 text-red-500 hover:text-red-400" />
                      </button>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            const res = await fetch(`${API_BASE_URL}/appointments/${a._id}`, { method: 'DELETE' });
                            if (res.ok) {
                              await fetchAppointments();
                            }
                          } catch (err) {
                            console.error('Error deleting appointment:', err);
                          }
                        }}
                        className="p-1 hover:scale-110 transition-transform"
                        title="Delete appointment"
                      >
                        <Trash2 className="w-5 h-5 text-orange-500 hover:text-orange-400" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 border-t border-[#1a1a1a] pt-4 text-sm space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div><strong className="text-[#d4a574]">Patient Name:</strong> <br /> {a.patient_name || 'Unknown'}</div>
                        <div><strong className="text-[#d4a574]">Problem:</strong> <br /> {a.problem || '—'}</div>
                        <div><strong className="text-[#d4a574]">Doctor:</strong> <br /> {a.doctor_name || '—'}</div>
                        <div><strong className="text-[#d4a574]">Receptionist:</strong> <br /> {a.receptionist_name || '—'}</div>
                        <div className="col-span-2"><strong className="text-[#d4a574]">Appointment Time (IST):</strong> <br /> {dtLocal}</div>
                        <div className="col-span-2"><strong className="text-[#d4a574]">Booked At:</strong> <br /> {a.created_at ? new Date(a.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }) : '—'}</div>
                      </div>
                      <div className="flex items-center gap-3 mt-4">
                        {!a.seen && (
                          <button
                            onClick={async () => {
                              try {
                                const res = await fetch(`${API_BASE_URL}/appointments/${a._id}/seen`, { method: 'PATCH' });
                                if (res.ok) {
                                  await fetchAppointments();
                                }
                              } catch (e) {}
                            }}
                            className="text-sm bg-[#D4A574] text-black px-3 py-1 rounded font-semibold hover:bg-[#e5b887]"
                          >
                            Mark seen
                          </button>
                        )}
                        {a.seen && <span className="text-xs text-[#90ee90]">✓ Seen</span>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}