import React, { useEffect, useState } from 'react';
import { Upload, FileText, Video, Image as ImageIcon, Download, Trash2, Eye, Search, Filter } from 'lucide-react';

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8008';

interface Document {
  id: string;
  name: string;
  type: 'pdf' | 'video' | 'image' | 'other';
  size: string;
  uploadedDate: string;
  uploadedBy: string;
  category: string;
}

function Uploader({ patientRegistrationId, onUploaded }: { patientRegistrationId: string; onUploaded?: (saved: any[]) => void }) {
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    setSelectedFiles(files);
    setMessage(null);
    if (!files || files.length === 0) return;

    const form = new FormData();
    for (let i = 0; i < files.length; i++) {
      form.append('files', files[i]);
    }
    form.append('uploaded_by', 'receptionist');

    try {
      setUploading(true);
      const resp = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(patientRegistrationId)}/documents`, {
        method: 'POST',
        body: form,
      });
      if (!resp.ok) {
        const txt = await resp.text();
        setMessage(`Upload failed: ${resp.status} ${txt}`);
      } else {
        const body = await resp.json();
        setMessage(`Uploaded ${body.saved?.length || 0} files`);
        setSelectedFiles(null);
        if (onUploaded && body.saved) onUploaded(body.saved);
      }
    } catch (err: any) {
      setMessage(`Upload error: ${err?.message || String(err)}`);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="border-2 border-dashed border-[#2a2a2a] rounded-lg p-8 text-center hover:border-[#D4A574] transition-colors cursor-pointer">
      <Upload className="w-12 h-12 text-[#D4A574] mx-auto mb-4" />
      <h3 className="text-white mb-2">Upload Documents</h3>
      <p className="text-[#8B8B8B] mb-4">Drag and drop files here or click to browse</p>
      <input
        type="file"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="mx-auto mb-4"
      />
      <div className="flex justify-center gap-3">
        <button
          className="px-6 py-2 bg-[#D4A574] text-[#0a0a0a] rounded-lg hover:bg-[#C9955E] transition-colors font-semibold"
          onClick={async () => await handleFiles(selectedFiles)}
          disabled={uploading || !selectedFiles}
        >
          {uploading ? 'Uploading...' : 'Upload Files'}
        </button>
      </div>
      {message && <p className="text-[#8B8B8B] text-sm mt-3">{message}</p>}
      <p className="text-[#8B8B8B] text-xs mt-4">Supported: PDF, JPG, PNG, MP4, AVI (Max 500MB)</p>
    </div>
  );
}

export function DocumentsView({ patientRegistrationId }: { patientRegistrationId?: string | null }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'pdf' | 'video' | 'image'>('all');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  useEffect(() => {
    // Fetch documents for the current patient when patientRegistrationId changes
    async function fetchDocs() {
      if (!patientRegistrationId || patientRegistrationId === 'Not Assigned') {
        setDocuments([]);
        return;
      }
      setLoadingDocs(true);
      try {
        const resp = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(patientRegistrationId)}/documents`);
        if (resp.ok) {
          const json = await resp.json();
          const docs = (json.documents || []).map((d: any) => ({
            id: d.id || d._id || `${d.name}-${Math.random()}`,
            name: d.name || 'unnamed',
            type: (d.type === 'mp4' || d.type === 'avi' || d.type === 'mov') ? 'video' : (d.type === 'pdf' ? 'pdf' : (d.type === 'png' || d.type === 'jpg' || d.type === 'jpeg' ? 'image' : 'other')),
            size: d.size ? `${(d.size / (1024 * 1024)).toFixed(2)} MB` : 'Unknown',
            uploadedDate: d.uploadedDate ? d.uploadedDate.split('T')[0] : '',
            uploadedBy: d.uploadedBy || '',
            category: d.category || ''
          }));
          setDocuments(docs);
        } else {
          setDocuments([]);
        }
      } catch (err) {
        setDocuments([]);
      } finally {
        setLoadingDocs(false);
      }
    }

    fetchDocs();
  }, [patientRegistrationId]);

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-400" />;
      case 'video':
        return <Video className="w-5 h-5 text-blue-400" />;
      case 'image':
        return <ImageIcon className="w-5 h-5 text-green-400" />;
      default:
        return <FileText className="w-5 h-5 text-[#8B8B8B]" />;
    }
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || doc.type === filterType;
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: documents.length,
    pdfs: documents.filter(d => d.type === 'pdf').length,
    videos: documents.filter(d => d.type === 'video').length,
    images: documents.filter(d => d.type === 'image').length
  };

  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-white text-3xl mb-2">Document Manager</h1>
        <p className="text-[#B8B8B8]">Upload and manage patient documents, images, and videos</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-[#D4A574]/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">Total Documents</p>
              <p className="text-white text-2xl">{stats.total}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-[#D4A574] bg-opacity-20 flex items-center justify-center">
              <FileText className="w-6 h-6 text-[#D4A574]" />
            </div>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-red-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">PDF Files</p>
              <p className="text-white text-2xl">{stats.pdfs}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-red-400 bg-opacity-20 flex items-center justify-center">
              <FileText className="w-6 h-6 text-red-400" />
            </div>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-blue-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">Videos</p>
              <p className="text-white text-2xl">{stats.videos}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-blue-400 bg-opacity-20 flex items-center justify-center">
              <Video className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 shadow-lg shadow-green-500/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[#8B8B8B] text-xs mb-1">Images</p>
              <p className="text-white text-2xl">{stats.images}</p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-green-400 bg-opacity-20 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-6 mb-6 shadow-lg shadow-[#D4A574]/10">
        {patientRegistrationId && patientRegistrationId !== 'Not Assigned' ? (
          <Uploader patientRegistrationId={patientRegistrationId} onUploaded={(saved) => {
            // when upload completes, re-fetch documents to show new files
            (async () => {
              try {
                const resp = await fetch(`${API_BASE_URL}/patients/${encodeURIComponent(patientRegistrationId)}/documents`);
                if (resp.ok) {
                  const json = await resp.json();
                  const docs = (json.documents || []).map((d: any) => ({
                    id: d.id || d._id || `${d.name}-${Math.random()}`,
                    name: d.name || 'unnamed',
                    type: (d.type === 'mp4' || d.type === 'avi' || d.type === 'mov') ? 'video' : (d.type === 'pdf' ? 'pdf' : (d.type === 'png' || d.type === 'jpg' || d.type === 'jpeg' ? 'image' : 'other')),
                    size: d.size ? `${(d.size / (1024 * 1024)).toFixed(2)} MB` : 'Unknown',
                    uploadedDate: d.uploadedDate ? d.uploadedDate.split('T')[0] : '',
                    uploadedBy: d.uploadedBy || '',
                    category: d.category || ''
                  }));
                  setDocuments(docs);
                }
              } catch (err) {
                // ignore
              }
            })();
          }} />
        ) : (
          <div className="border-2 border-dashed border-[#2a2a2a] rounded-lg p-8 text-center">
            <Upload className="w-12 h-12 text-[#D4A574] mx-auto mb-4" />
            <h3 className="text-white mb-2">Upload Documents</h3>
            <p className="text-[#8B8B8B] mb-4">Save patient details first to enable uploads for that patient.</p>
            <p className="text-[#8B8B8B] text-xs mt-4">Supported: PDF, JPG, PNG, MP4, AVI (Max 500MB)</p>
          </div>
        )}
      </div>

      {/* Search and Filter */}
      <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg p-4 mb-6 shadow-lg shadow-[#D4A574]/10">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#8B8B8B]" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
            />
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#8B8B8B]" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white text-xs focus:border-[#D4A574] focus:ring-1 focus:ring-[#D4A574] transition-all"
            >
              <option value="all">All Files</option>
              <option value="pdf">PDFs Only</option>
              <option value="video">Videos Only</option>
              <option value="image">Images Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Documents List */}
      <div className="bg-[#121212] border border-[#2a2a2a] rounded-lg overflow-hidden shadow-lg shadow-[#D4A574]/10">
        <div className="p-4 border-b border-[#2a2a2a]">
          <h3 className="text-white">Documents ({filteredDocuments.length})</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#D4A574] bg-opacity-20">
                <th className="text-left p-3 text-[#0a0a0a] border-r border-[#2a2a2a] font-semibold">Type</th>
                <th className="text-left p-3 text-[#0a0a0a] border-r border-[#2a2a2a] font-semibold">Name</th>
                <th className="text-left p-3 text-[#0a0a0a] border-r border-[#2a2a2a] font-semibold">Category</th>
                <th className="text-left p-3 text-[#0a0a0a] border-r border-[#2a2a2a] font-semibold">Size</th>
                <th className="text-left p-3 text-[#0a0a0a] border-r border-[#2a2a2a] font-semibold">Uploaded</th>
                <th className="text-left p-3 text-[#0a0a0a] border-r border-[#2a2a2a] font-semibold">Uploaded By</th>
                <th className="text-center p-3 text-[#0a0a0a] font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocuments.map((doc, index) => (
                <tr 
                  key={doc.id}
                  className={`border-b border-[#2a2a2a] hover:bg-[#1a1a1a] transition-colors ${
                    index % 2 === 0 ? 'bg-[#0a0a0a]' : 'bg-[#121212]'
                  }`}
                >
                  <td className="p-3 border-r border-[#2a2a2a]">
                    <div className="flex items-center justify-center">
                      {getFileIcon(doc.type)}
                    </div>
                  </td>
                  <td className="p-3 border-r border-[#2a2a2a]">
                    <span className="text-white">{doc.name}</span>
                  </td>
                  <td className="p-3 border-r border-[#2a2a2a]">
                    <span className="text-[#B8B8B8]">{doc.category}</span>
                  </td>
                  <td className="p-3 border-r border-[#2a2a2a]">
                    <span className="text-[#B8B8B8]">{doc.size}</span>
                  </td>
                  <td className="p-3 border-r border-[#2a2a2a]">
                    <span className="text-[#B8B8B8]">{doc.uploadedDate}</span>
                  </td>
                  <td className="p-3 border-r border-[#2a2a2a]">
                    <span className="text-[#B8B8B8]">{doc.uploadedBy}</span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-2">
                      <button className="p-1.5 rounded hover:bg-[#D4A574] hover:bg-opacity-20 transition-colors group">
                        <Eye className="w-4 h-4 text-[#8B8B8B] group-hover:text-[#D4A574]" />
                      </button>
                      <button className="p-1.5 rounded hover:bg-blue-500 hover:bg-opacity-20 transition-colors group">
                        <Download className="w-4 h-4 text-[#8B8B8B] group-hover:text-blue-400" />
                      </button>
                      <button className="p-1.5 rounded hover:bg-red-500 hover:bg-opacity-20 transition-colors group">
                        <Trash2 className="w-4 h-4 text-[#8B8B8B] group-hover:text-red-400" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
