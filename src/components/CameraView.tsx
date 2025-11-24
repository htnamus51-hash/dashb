import { useState, useRef, useEffect } from 'react';
import { Upload, X, FileText, Camera as CameraIcon, StopCircle } from 'lucide-react';

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8008';

interface CameraViewProps {
  patientRegistrationId?: string;
}

interface DocumentSubmission {
  id: string;
  docName: string;
  fileName: string;
  timestamp: string;
  size: string;
}

export function CameraView({ patientRegistrationId }: CameraViewProps) {
  const [docName, setDocName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submissions, setSubmissions] = useState<DocumentSubmission[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Start drawing to display canvas
        const drawFrame = () => {
          if (videoRef.current && displayCanvasRef.current && videoRef.current.readyState === 4) {
            const context = displayCanvasRef.current.getContext('2d');
            if (context) {
              // Set canvas to match video dimensions
              const width = videoRef.current.videoWidth || 1280;
              const height = videoRef.current.videoHeight || 720;
              displayCanvasRef.current.width = width;
              displayCanvasRef.current.height = height;
              context.drawImage(videoRef.current, 0, 0, width, height);
            }
          }
          if (isCameraActive && !capturedImage) {
            requestAnimationFrame(drawFrame);
          }
        };
        
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(err => console.error('Play failed:', err));
          drawFrame();
        };
      }
      
      setIsCameraActive(true);
      setErrorMessage('');
      console.log('Camera started with 720p resolution');
    } catch (error) {
      console.error('Camera error:', error);
      const errorMsg = error instanceof Error ? error.message : 'Unable to access camera';
      setErrorMessage(`${errorMsg}. Check camera permissions.`);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setCapturedImage(null);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (context && video.videoWidth && video.videoHeight) {
        // Set canvas size to video dimensions
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Draw video frame to canvas
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Get image data URL
        const imageDataUrl = canvas.toDataURL('image/jpeg', 0.95);
        console.log('Captured image data URL created, length:', imageDataUrl.length);
        
        // Set captured image immediately
        setCapturedImage(imageDataUrl);
        
        // Also create file blob for upload
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const timestamp = new Date().getTime();
              const file = new File([blob], `camera_${timestamp}.jpg`, {
                type: 'image/jpeg',
              });
              setSelectedFile(file);
              console.log('File created from blob');
            }
          },
          'image/jpeg',
          0.95
        );
      }
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setSelectedFile(null);
  };

  useEffect(() => {
    let animationId: number;

    const drawFrame = () => {
      if (videoRef.current && displayCanvasRef.current && isCameraActive && !capturedImage) {
        const video = videoRef.current;
        const canvas = displayCanvasRef.current;
        
        if (video.readyState >= 2) { // HAVE_CURRENT_DATA or better
          const context = canvas.getContext('2d');
          if (context) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
            context.drawImage(video, 0, 0);
          }
        }
      }
      
      if (isCameraActive && !capturedImage) {
        animationId = requestAnimationFrame(drawFrame);
      }
    };

    if (isCameraActive && !capturedImage) {
      drawFrame();
    }

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [isCameraActive, capturedImage]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setErrorMessage('');
    }
  };

  const handleSubmitDocument = async () => {
    // Validation
    if (!docName.trim()) {
      setErrorMessage('Please enter a document name');
      return;
    }

    if (!selectedFile) {
      setErrorMessage('Please select or capture a document/image file');
      return;
    }

    // Check if patient is saved
    if (!patientRegistrationId) {
      setErrorMessage('❌ Please save a patient first. Go to Dashboard, book an appointment, fill patient details, then click SAVE button.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      console.log('Submitting document for patient:', patientRegistrationId);
      console.log('Document name:', docName);
      console.log('File:', selectedFile.name);
      console.log('Captured image data:', capturedImage ? 'Yes' : 'No');
      
      const formData = new FormData();
      formData.append('registration_id', patientRegistrationId);
      formData.append('doc_name', docName);
      formData.append('file', selectedFile);
      
      // Send captured image data (base64) if available
      if (capturedImage) {
        formData.append('image_data', capturedImage);
      }

      console.log('Sending to backend...');
      const response = await fetch(`${API_BASE_URL}/doc-submissions`, {
        method: 'POST',
        body: formData,
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`Upload failed with status ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Upload successful:', data);

      // Add to submissions list
      setSubmissions([
        {
          id: data.submission_id,
          docName: docName,
          fileName: selectedFile.name,
          timestamp: new Date().toLocaleString(),
          size: `${(selectedFile.size / 1024).toFixed(2)} KB`,
        },
        ...submissions,
      ]);

      setSuccessMessage(`✅ Document "${docName}" uploaded successfully to MongoDB!`);
      
      // Reset form
      setDocName('');
      setSelectedFile(null);
      setCapturedImage(null);

      const fileInput = document.getElementById('fileInput') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

      // Auto-clear success message
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (error) {
      console.error('Submit error:', error);
      const errorMsg = error instanceof Error ? error.message : 'Failed to upload document';
      setErrorMessage(`❌ Error: ${errorMsg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const removeSubmission = (id: string) => {
    setSubmissions(submissions.filter((sub) => sub.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Hidden video for capture source */}
      <video
        ref={videoRef}
        style={{ display: 'none' }}
        autoPlay={true}
        playsInline={true}
        muted={true}
      />

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Document Submissions</h1>
        <p className="text-[#8B8B8B]">Capture or upload medical documents and images for patient records</p>
      </div>

      {/* Display canvas for live camera feed */}
      <canvas
        ref={canvasRef}
        style={{ display: 'none' }}
      />

      {patientRegistrationId ? (
        <div className="bg-[#0f1419] border border-[#2a2a2a] rounded-lg p-4 mb-6">
          <p className="text-sm text-[#8B8B8B]">
            <span className="text-white font-semibold">Patient ID:</span> {patientRegistrationId}
          </p>
        </div>
      ) : (
        <div className="bg-[#1a3a52] border border-[#D4A574] rounded-lg p-4 mb-6">
          <p className="text-sm text-[#D4A574]">
            💡 <span className="font-semibold">Tip:</span> Save a patient to enable document submission. For now, you can test the camera!
          </p>
        </div>
      )}

      {(patientRegistrationId || true) && (
        <div className="bg-[#0f1419] border border-[#2a2a2a] rounded-lg p-6">
          <h2 className="text-lg font-semibold text-white mb-6">Capture or Upload Document</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white mb-2">Document Name</label>
              <input
                type="text"
                placeholder="e.g., Eye Scan, X-Ray, Fundus Photo"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                disabled={isSubmitting || isCameraActive}
                className="w-full bg-[#1a2332] border border-[#2a2a2a] rounded-lg px-4 py-2 text-white placeholder-[#6B6B6B] focus:outline-none focus:border-[#D4A574] disabled:opacity-50"
              />
            </div>

            {!isCameraActive && !capturedImage && !selectedFile && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-white mb-2">Capture Image with Camera</label>
                <button
                  onClick={startCamera}
                  disabled={isSubmitting}
                  className="w-full bg-[#1a3a52] hover:bg-[#2a4a6a] border border-[#D4A574] text-[#D4A574] font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <CameraIcon className="w-5 h-5" />
                  Open Camera
                </button>
              </div>
            )}

            {isCameraActive && !capturedImage && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-white mb-2">Camera Feed (720p)</label>
                <div className="relative bg-black rounded-lg overflow-hidden border-2 border-[#D4A574] w-full" style={{ aspectRatio: '16/9' }}>
                  <canvas
                    ref={displayCanvasRef}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      display: 'block',
                      backgroundColor: '#000000'
                    }}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={capturePhoto}
                    disabled={isSubmitting}
                    className="flex-1 bg-[#4CAF50] hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <CameraIcon className="w-5 h-5" />
                    Capture Photo
                  </button>
                  <button
                    onClick={stopCamera}
                    disabled={isSubmitting}
                    className="flex-1 bg-[#F44336] hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <StopCircle className="w-5 h-5" />
                    Close Camera
                  </button>
                </div>
              </div>
            )}

            {capturedImage && (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-white mb-2">Captured Image (720p)</label>
                <div className="relative bg-black rounded-lg overflow-hidden border border-[#2a2a2a] w-full" style={{ aspectRatio: '16/9' }}>
                  {capturedImage && (
                    <img
                      key={capturedImage}
                      src={capturedImage}
                      alt="Captured Photo"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block'
                      }}
                      onLoad={() => console.log('Image loaded successfully')}
                      onError={(e) => console.error('Image load error:', e)}
                    />
                  )}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={retakePhoto}
                    disabled={isSubmitting}
                    className="flex-1 bg-[#FF9800] hover:bg-orange-700 text-white font-semibold py-2 rounded-lg transition-colors"
                  >
                    Retake Photo
                  </button>
                  <button
                    onClick={() => {
                      console.log('Use This Photo clicked');
                      setIsCameraActive(false);
                    }}
                    disabled={isSubmitting}
                    className="flex-1 bg-[#4CAF50] hover:bg-green-700 text-white font-semibold py-2 rounded-lg transition-colors"
                  >
                    Use This Photo
                  </button>
                </div>
              </div>
            )}

            {!isCameraActive && !capturedImage && (
              <div className="border-t border-[#2a2a2a] pt-4">
                <label className="block text-sm font-medium text-white mb-2">Or Upload File</label>
                <div className="border-2 border-dashed border-[#2a2a2a] rounded-lg p-6 text-center hover:border-[#D4A574] transition-colors">
                  <input
                    id="fileInput"
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleFileSelect}
                    disabled={isSubmitting}
                    className="hidden"
                  />
                  <label
                    htmlFor="fileInput"
                    className="cursor-pointer flex flex-col items-center gap-2"
                  >
                    <Upload className="w-8 h-8 text-[#8B8B8B]" />
                    <span className="text-sm text-white">
                      {selectedFile ? selectedFile.name : 'Click to select document or image'}
                    </span>
                    <span className="text-xs text-[#6B6B6B]">
                      Supported: Images, PDF, DOC, DOCX
                    </span>
                  </label>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="bg-[#F44336]/10 border border-[#F44336] rounded-lg p-3">
                <p className="text-sm text-[#F44336]">{errorMessage}</p>
              </div>
            )}

            {successMessage && (
              <div className="bg-[#4CAF50]/10 border border-[#4CAF50] rounded-lg p-3">
                <p className="text-sm text-[#4CAF50]">{successMessage}</p>
              </div>
            )}

            <button
              onClick={handleSubmitDocument}
              disabled={isSubmitting || !selectedFile || !docName.trim()}
              className="w-full bg-[#D4A574] hover:bg-[#C9955E] disabled:bg-[#8B8B8B] disabled:opacity-50 text-[#0a0a0a] font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#0a0a0a] border-t-transparent rounded-full animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Submit Document
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {submissions.length > 0 && (
        <div className="bg-[#0f1419] border border-[#2a2a2a] rounded-lg p-6">
          <h2 className="text-lg font-semibold text-white mb-4">
            Recent Submissions ({submissions.length})
          </h2>

          <div className="space-y-3">
            {submissions.map((submission) => (
              <div
                key={submission.id}
                className="flex items-center justify-between bg-[#1a2332] border border-[#2a2a2a] rounded-lg p-4 hover:border-[#D4A574] transition-colors"
              >
                <div className="flex items-center gap-3 flex-1">
                  <FileText className="w-5 h-5 text-[#D4A574] flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">
                      {submission.docName}
                    </p>
                    <p className="text-xs text-[#8B8B8B] truncate">
                      {submission.fileName} • {submission.size}
                    </p>
                    <p className="text-xs text-[#6B6B6B] mt-1">
                      {submission.timestamp}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => removeSubmission(submission.id)}
                  className="ml-2 p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4 text-[#8B8B8B] hover:text-[#F44336]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {submissions.length === 0 && patientRegistrationId && (
        <div className="bg-[#0f1419] border border-dashed border-[#2a2a2a] rounded-lg p-12 text-center">
          <FileText className="w-12 h-12 text-[#8B8B8B] mx-auto mb-4 opacity-50" />
          <p className="text-[#8B8B8B] text-sm">No documents submitted yet.</p>
          <p className="text-[#6B6B6B] text-xs mt-2">
            Capture with camera or upload documents above to get started
          </p>
        </div>
      )}
    </div>
  );
}
