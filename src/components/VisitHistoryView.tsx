import React, { useEffect, useState } from 'react';
import { History, FileText, Download, Calendar, User } from 'lucide-react';

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8008';

interface VisitSummary {
  id: string;
  visit_number: number;
  visit_date: string;
  doctor?: string;
  pdf_generated: boolean;
  pdf_path?: string;
}

interface VisitHistoryViewProps {
  registrationId: string;
}

export function VisitHistoryView({ registrationId }: VisitHistoryViewProps) {
  const [visits, setVisits] = useState<VisitSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState<number | null>(null);

  useEffect(() => {
    if (registrationId && registrationId !== 'Not Assigned') {
      loadVisitHistory();
    }
  }, [registrationId]);

  const loadVisitHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(
        `${API_BASE_URL}/patients/${encodeURIComponent(registrationId)}/visit-summary`
      );

      if (!response.ok) {
        throw new Error('Failed to load visit history');
      }

      const data = await response.json();
      setVisits(data.visits || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load visit history');
      console.error('Error loading visit history:', err);
    } finally {
      setLoading(false);
    }
  };

  const generatePdf = async (visitNumber: number) => {
    try {
      setGeneratingPdf(visitNumber);
      
      const response = await fetch(
        `${API_BASE_URL}/patients/${encodeURIComponent(registrationId)}/visits/${visitNumber}/generate-pdf`,
        { method: 'POST' }
      );

      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }

      // Reload visit history to update PDF status
      await loadVisitHistory();
      
      alert('PDF generated successfully!');
    } catch (err: any) {
      alert(`Error generating PDF: ${err.message}`);
      console.error('Error generating PDF:', err);
    } finally {
      setGeneratingPdf(null);
    }
  };

  const downloadPdf = async (visitNumber: number) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/patients/${encodeURIComponent(registrationId)}/visits/${visitNumber}/download-pdf`
      );

      if (!response.ok) {
        throw new Error('Failed to download PDF');
      }

      // Create a blob from the response and trigger download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Visit_${visitNumber}_${registrationId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Error downloading PDF: ${err.message}`);
      console.error('Error downloading PDF:', err);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  if (!registrationId || registrationId === 'Not Assigned') {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <History className="w-16 h-16 mx-auto mb-4 text-[#8B8B8B]" />
          <p className="text-[#8B8B8B]">No patient selected</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#D4A574] mx-auto mb-4"></div>
          <p className="text-[#8B8B8B]">Loading visit history...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <History className="w-16 h-16 mx-auto mb-4 text-red-500" />
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={loadVisitHistory}
            className="px-4 py-2 bg-[#D4A574] text-white rounded hover:bg-[#B8915F] transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (visits.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <History className="w-16 h-16 mx-auto mb-4 text-[#8B8B8B]" />
          <p className="text-[#8B8B8B] mb-2">No visit history yet</p>
          <p className="text-[#8B8B8B] text-sm">
            Visit records will appear here after doctor consultations
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 h-full overflow-y-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[#D4A574] mb-2">Visit History</h2>
        <p className="text-[#8B8B8B]">
          Patient: {registrationId} • {visits.length} visit{visits.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="space-y-4">
        {visits.map((visit) => (
          <div
            key={visit.id}
            className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4 hover:border-[#D4A574] transition"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#D4A574] text-white font-bold text-sm">
                    {visit.visit_number}
                  </span>
                  <div>
                    <h3 className="text-white font-semibold">
                      Visit #{visit.visit_number}
                    </h3>
                    <div className="flex items-center gap-2 text-[#8B8B8B] text-sm">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(visit.visit_date)}</span>
                    </div>
                  </div>
                </div>

                {visit.doctor && (
                  <div className="flex items-center gap-2 text-[#8B8B8B] text-sm mt-2">
                    <User className="w-4 h-4" />
                    <span>Doctor: {visit.doctor}</span>
                  </div>
                )}

                {visit.pdf_generated && (
                  <div className="flex items-center gap-2 text-green-500 text-sm mt-2">
                    <FileText className="w-4 h-4" />
                    <span>PDF available</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {visit.pdf_generated ? (
                  <button
                    onClick={() => downloadPdf(visit.visit_number)}
                    className="flex items-center gap-2 px-4 py-2 bg-[#D4A574] text-white rounded hover:bg-[#B8915F] transition"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </button>
                ) : (
                  <button
                    onClick={() => generatePdf(visit.visit_number)}
                    disabled={generatingPdf === visit.visit_number}
                    className="flex items-center gap-2 px-4 py-2 bg-[#2a2a2a] text-white rounded hover:bg-[#3a3a3a] transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FileText className="w-4 h-4" />
                    {generatingPdf === visit.visit_number ? 'Generating...' : 'Generate PDF'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-[#0a0a0a] border border-[#2a2a2a] rounded-lg">
        <h4 className="text-[#D4A574] text-sm font-semibold mb-2">About Visit History</h4>
        <ul className="text-[#8B8B8B] text-sm space-y-1">
          <li>• Each visit creates a permanent record of the patient's examination</li>
          <li>• PDFs can be generated and downloaded for each visit</li>
          <li>• Visit records include all examinations, medications, and investigations</li>
          <li>• Patient demographics are updated but visit history is preserved</li>
        </ul>
      </div>
    </div>
  );
}
