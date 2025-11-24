import React, { useEffect, useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { CardHeader } from './CardHeader';

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8008';

type SeenPatient = {
  _id?: string;
  appointment_id?: string;
  patient_name?: string;
  problem?: string;
  doctor_name?: string;
  receptionist_name?: string;
  appointment_datetime?: string;
  appointment_datetime_local?: string;
  created_at?: string;
  seen_at?: string;
};

export function SeenPatientsWidget() {
  const [seenPatients, setSeenPatients] = useState<SeenPatient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSeenPatients = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/patients-seen`);
      if (!res.ok) {
        setError('Failed to load seen patients');
        return;
      }
      const j = await res.json();
      const list = Array.isArray(j.patients_seen) ? j.patients_seen : [];
      setSeenPatients(list);
    } catch (e) {
      console.error('Error fetching seen patients:', e);
      setError('Unable to load seen patients');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeenPatients();

    // Listen for patientSeen events from PatientsQueue
    const handler = () => {
      fetchSeenPatients();
    };
    window.addEventListener('patientSeen', handler as EventListener);

    // Poll every 5 seconds
    const poll = setInterval(fetchSeenPatients, 5000);

    return () => {
      window.removeEventListener('patientSeen', handler as EventListener);
      clearInterval(poll);
    };
  }, []);

  const deleteSeen = async (recordId: string) => {
    try {
      // For now, just remove from local state
      // In a full implementation, you'd have a DELETE endpoint
      setSeenPatients(seenPatients.filter(p => p._id !== recordId));
    } catch (err) {
      console.error('Error deleting seen patient:', err);
    }
  };

  return (
    <div className="bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg h-full overflow-hidden flex flex-col">
      <CardHeader icon={Clock} title="Patients Seen" subtitle="Recent check-ins (Latest on top)" />

      <div className="flex-1 overflow-auto p-4 space-y-2">
        {loading && <div className="text-xs text-[#AAAAAA]">Loading...</div>}
        {error && <div className="text-xs text-[#ffb3a7]">{error}</div>}
        {!loading && seenPatients.length === 0 && <div className="text-xs text-[#AAAAAA]">No patients seen yet</div>}

        {!loading && seenPatients.length > 0 && (
          <div className="space-y-2">
            {seenPatients.map((patient, idx) => (
              <div
                key={patient._id || idx}
                className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md p-3 hover:border-[#3a3a3a] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-xs text-white truncate">
                      {patient.patient_name || 'Unknown'}
                    </div>
                    <div className="text-xs text-[#b0b0b0] mt-1 truncate">
                      {patient.problem || '—'}
                    </div>
                    <div className="text-xs text-[#8B8B8B] mt-1">
                      Dr: {patient.doctor_name || '—'}
                    </div>
                    {patient.seen_at && (
                      <div className="text-xs text-[#D4A574] mt-1">
                        {new Date(patient.seen_at).toLocaleString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          hour12: false,
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => deleteSeen(patient._id || '')}
                    className="p-1 hover:bg-[#2a2a2a] rounded flex-shrink-0"
                    title="Remove from list"
                  >
                    <Trash2 className="w-3 h-3 text-[#8B8B8B] hover:text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
