import { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Image as ImageIcon, Hash, ArrowLeft, RefreshCw, AlertCircle, CheckCircle2, ExternalLink, QrCode, Upload, Loader2 } from 'lucide-react';
import jsQR from 'jsqr';
import { getTransferByCode, getAllTransfers, type TransferRecord } from '../utils/security';

interface ReceiveScreenProps {
  onBack: () => void;
}

export default function ReceiveScreen({ onBack }: ReceiveScreenProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'photo' | 'code'>('camera');

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState('');
  const [scannedResult, setScannedResult] = useState<string | null>(null);

  // Photo state
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);

  // 6-Digit Code state
  const [codeDigits, setCodeDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [matchedTransfer, setMatchedTransfer] = useState<TransferRecord | null>(null);
  const [codeSearchError, setCodeSearchError] = useState('');
  const [isLookingUpCode, setIsLookingUpCode] = useState(false);
  const [recentTransfers] = useState<TransferRecord[]>(() => getAllTransfers());
  const [isAutoRedirecting, setIsAutoRedirecting] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const ref0 = useRef<HTMLInputElement>(null);
  const ref1 = useRef<HTMLInputElement>(null);
  const ref2 = useRef<HTMLInputElement>(null);
  const ref3 = useRef<HTMLInputElement>(null);
  const ref4 = useRef<HTMLInputElement>(null);
  const ref5 = useRef<HTMLInputElement>(null);
  const codeRefs = [ref0, ref1, ref2, ref3, ref4, ref5];

  const stopCameraMedia = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopCameraMedia();
    setCameraActive(false);
  }, [stopCameraMedia]);

  const startCamera = useCallback(async () => {
    stopCameraMedia();
    setCameraError('');
    setScannedResult(null);

    const tick = () => {
      if (!videoRef.current || !canvasRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
        animationFrameRef.current = requestAnimationFrame(tick);
        return;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code && code.data) {
          setScannedResult(code.data);
          stopCamera();
          return;
        }
      }

      animationFrameRef.current = requestAnimationFrame(tick);
    };

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: cameraFacing,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setCameraActive(true);
        tick();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      setCameraError(message || 'Unable to access camera. Please use Select Photo or enter the 6-Digit Code instead.');
      setCameraActive(false);
    }
  }, [cameraFacing, stopCamera, stopCameraMedia]);

  // Manage camera & focus when switching tabs
  useEffect(() => {
    if (activeTab === 'camera') {
      const timer = setTimeout(() => {
        void startCamera();
      }, 0);
      return () => {
        clearTimeout(timer);
        stopCameraMedia();
      };
    }

    stopCameraMedia();
    if (activeTab === 'code') {
      const timer = setTimeout(() => ref0.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [activeTab, startCamera, stopCameraMedia]);

  const handleTabSwitch = (nextTab: 'camera' | 'photo' | 'code') => {
    if (nextTab !== 'camera') {
      setCameraActive(false);
    }
    setActiveTab(nextTab);
    setScannedResult(null);
  };

  const toggleCameraFacing = () => {
    setCameraFacing((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Photo QR scanning
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');
    setScannedResult(null);
    setIsAnalyzingPhoto(true);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setPhotoPreview(dataUrl);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setIsAnalyzingPhoto(false);
          setPhotoError('Canvas error. Please retry.');
          return;
        }

        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        setIsAnalyzingPhoto(false);
        if (code && code.data) {
          setScannedResult(code.data);
        } else {
          setPhotoError('No QR code detected in this photo. Please make sure the code is clear or enter the 6-digit code instead.');
        }
      };
      img.onerror = () => {
        setIsAnalyzingPhoto(false);
        setPhotoError('Failed to read image file.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // 6-Digit Code lookup
  const handleCodeInput = (index: number, val: string) => {
    const clean = val.replace(/\D/g, '');
    const newDigits = [...codeDigits];
    newDigits[index] = clean.slice(-1);
    setCodeDigits(newDigits);
    setCodeSearchError('');
    setMatchedTransfer(null);

    if (clean && index < 5) {
      codeRefs[index + 1].current?.focus();
    }

    const full = newDigits.join('');
    if (full.length === 6) {
      lookupCode(full);
    }
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !codeDigits[index] && index > 0) {
      codeRefs[index - 1].current?.focus();
    }
    if (e.key === 'Enter') {
      const full = codeDigits.join('');
      if (full.length === 6) {
        lookupCode(full);
      }
    }
  };

  const handleCodePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const newDigits = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setCodeDigits(newDigits);

    if (pasted.length === 6) {
      codeRefs[5].current?.focus();
      lookupCode(pasted);
    } else {
      codeRefs[pasted.length]?.current?.focus();
    }
  };

  const lookupCode = async (code: string) => {
    setIsLookingUpCode(true);
    setCodeSearchError('');
    setMatchedTransfer(null);

    try {
      const match = await getTransferByCode(code);
      if (match) {
        setMatchedTransfer(match);
        setIsAutoRedirecting(true);
        setTimeout(() => {
          navigateToResult(match.url);
        }, 650);
      } else {
        setCodeSearchError(`No active transfer found for code "${code}". Please check the 6-digit code and try again, or scan the QR with Camera / Select Photo.`);
      }
    } finally {
      setIsLookingUpCode(false);
    }
  };

  const navigateToResult = (targetUrl: string) => {
    if (!targetUrl) return;
    try {
      const parsed = new URL(targetUrl, window.location.origin);
      if (parsed.origin === window.location.origin) {
        window.location.href = parsed.pathname + parsed.search;
      } else {
        window.location.href = parsed.toString();
      }
    } catch {
      window.location.href = targetUrl;
    }
  };

  return (
    <div className="app-container" style={{ paddingBottom: '3rem' }}>
      {/* Top Header with Back Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <button
          type="button"
          onClick={onBack}
          className="back-nav-btn"
          title="Back to Home Menu"
        >
          <ArrowLeft size={18} />
          <span>Back to Menu</span>
        </button>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0, background: 'linear-gradient(to right, #818cf8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Receive Content
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
            Scan via camera, upload a QR photo, or enter a 6-digit code
          </p>
        </div>
        <div style={{ width: '100px' }} />
      </div>

      {/* Receive Method Tabs */}
      <div className="receive-tabs">
        <button
          type="button"
          className={`receive-tab-btn ${activeTab === 'camera' ? 'active' : ''}`}
          onClick={() => handleTabSwitch('camera')}
        >
          <Camera size={18} />
          <span>From Camera</span>
        </button>
        <button
          type="button"
          className={`receive-tab-btn ${activeTab === 'photo' ? 'active' : ''}`}
          onClick={() => handleTabSwitch('photo')}
        >
          <ImageIcon size={18} />
          <span>Select Photo</span>
        </button>
        <button
          type="button"
          className={`receive-tab-btn ${activeTab === 'code' ? 'active' : ''}`}
          onClick={() => handleTabSwitch('code')}
        >
          <Hash size={18} />
          <span>6-Digit Code</span>
        </button>
      </div>

      {/* Scanned Result Banner if detected from Camera or Photo */}
      {scannedResult && (
        <div className="scanned-result-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <CheckCircle2 size={28} style={{ color: '#10b981' }} />
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>QR Code Detected!</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>Content link is ready to open</p>
            </div>
          </div>
          <div className="scanned-url-box">
            <span style={{ fontSize: '0.85rem', color: '#c7d2fe', wordBreak: 'break-all' }}>{scannedResult}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ flex: 1, padding: '0.85rem 1.5rem', fontSize: '1rem' }}
              onClick={() => navigateToResult(scannedResult)}
            >
              <ExternalLink size={18} />
              <span>Open Received Content</span>
            </button>
            <button
              type="button"
              className="btn-secondary-icon"
              style={{ padding: '0.85rem 1rem', background: 'rgba(255,255,255,0.06)', border: '1px solid var(--input-border)', borderRadius: '12px', color: 'var(--text-main)', cursor: 'pointer' }}
              onClick={() => { setScannedResult(null); if (activeTab === 'camera') startCamera(); }}
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>
      )}

      {/* METHOD 1: CAMERA SCANNER */}
      {activeTab === 'camera' && !scannedResult && (
        <div className="glass-card receive-view-card">
          <div className="scanner-container">
            <video ref={videoRef} className="scanner-video" />
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Viewfinder Target & Laser Line */}
            {cameraActive && (
              <div className="scanner-viewfinder">
                <div className="laser-scan-line" />
                <div className="corner corner-tl" />
                <div className="corner corner-tr" />
                <div className="corner corner-bl" />
                <div className="corner corner-br" />
              </div>
            )}

            {!cameraActive && !cameraError && (
              <div className="scanner-placeholder">
                <Camera size={48} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Camera is idle</p>
                <button type="button" className="btn-primary" style={{ maxWidth: '200px', marginTop: '0.75rem' }} onClick={startCamera}>
                  Start Scanner
                </button>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="scanner-error-box">
              <AlertCircle size={20} style={{ color: '#ef4444', flexShrink: 0 }} />
              <p style={{ fontSize: '0.9rem', color: '#ef4444', margin: 0 }}>{cameraError}</p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.25rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="receive-action-btn"
              onClick={cameraActive ? stopCamera : startCamera}
            >
              <Camera size={16} />
              <span>{cameraActive ? 'Pause Camera' : 'Resume Camera'}</span>
            </button>
            <button
              type="button"
              className="receive-action-btn"
              onClick={toggleCameraFacing}
            >
              <RefreshCw size={16} />
              <span>Flip Camera</span>
            </button>
            <button
              type="button"
              className="receive-action-btn"
              onClick={() => handleTabSwitch('code')}
            >
              <Hash size={16} />
              <span>Use 6-Digit Code</span>
            </button>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: '1rem' }}>
            Point your camera at the circular QR code. If your camera isn&apos;t working, switch to <strong>6-Digit Code</strong> above.
          </p>
        </div>
      )}

      {/* METHOD 2: SELECT QR PHOTO */}
      {activeTab === 'photo' && !scannedResult && (
        <div className="glass-card receive-view-card">
          <div className="photo-upload-dropzone">
            <Upload size={44} style={{ color: 'var(--primary)', marginBottom: '0.75rem' }} />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.4rem' }}>Select or Drop a QR Code Photo</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem', textAlign: 'center' }}>
              Upload any screenshot or photo containing a Round QR code
            </p>

            <label className="btn-primary" style={{ maxWidth: '240px', cursor: 'pointer' }}>
              <ImageIcon size={18} />
              <span>Choose Photo</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handlePhotoSelect}
              />
            </label>
          </div>

          {isAnalyzingPhoto && (
            <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--primary)' }}>
              <RefreshCw size={24} className="spin" style={{ margin: '0 auto 0.5rem auto' }} />
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Decoding QR code from photo...</p>
            </div>
          )}

          {photoPreview && !isAnalyzingPhoto && (
            <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
              <img
                src={photoPreview}
                alt="Selected"
                style={{ maxHeight: '200px', maxWidth: '100%', borderRadius: '14px', border: '1px solid var(--card-border)', objectFit: 'contain' }}
              />
            </div>
          )}

          {photoError && (
            <div className="scanner-error-box" style={{ marginTop: '1rem' }}>
              <AlertCircle size={20} style={{ color: '#ef4444', flexShrink: 0 }} />
              <p style={{ fontSize: '0.9rem', color: '#ef4444', margin: 0 }}>{photoError}</p>
            </div>
          )}
        </div>
      )}

      {/* METHOD 3: 6-DIGIT CODE ONLY (No Camera Needed) */}
      {activeTab === 'code' && (
        <div className="glass-card receive-view-card">
          <div style={{ textAlign: 'center', maxWidth: '480px', margin: '0 auto', width: '100%' }}>
            <div className="pin-receive-icon-wrap">
              <Hash size={36} style={{ color: 'var(--primary)' }} />
            </div>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              Enter 6-Digit Share Code
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem', lineHeight: 1.5 }}>
              Unable to scan the QR code or using a device with a faulty camera? Enter the 6-digit code shared by the sender to open the content directly.
            </p>

            {/* 6 Digit Inputs */}
            <div className="gate-inputs-container" style={{ margin: '0 auto 1.5rem auto' }}>
              {codeDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={codeRefs[index]}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleCodeInput(index, e.target.value)}
                  onKeyDown={(e) => handleCodeKeyDown(index, e)}
                  onPaste={handleCodePaste}
                  disabled={isLookingUpCode}
                  className="gate-digit-input"
                  aria-label={`Digit ${index + 1} of 6-digit share code`}
                />
              ))}
            </div>

            {isLookingUpCode && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--primary)', marginBottom: '1rem', fontSize: '0.95rem' }}>
                <Loader2 size={18} className="spin" />
                <span>Looking up transfer...</span>
              </div>
            )}

            {/* Matched Transfer Card */}
            {matchedTransfer && (
              <div className="matched-transfer-card" style={{ background: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.35)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <CheckCircle2 size={26} style={{ color: '#10b981', flexShrink: 0 }} />
                  <div style={{ textAlign: 'left', overflow: 'hidden' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#34d399' }}>
                      {isAutoRedirecting ? 'Code Found! Opening...' : 'Code Found!'}
                    </h4>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Code: {matchedTransfer.code} • Opening {matchedTransfer.type} directly
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: '1rem', width: '100%', padding: '0.75rem', background: '#10b981' }}
                  onClick={() => navigateToResult(matchedTransfer.url)}
                >
                  <ExternalLink size={16} />
                  <span>Open Content Directly</span>
                </button>
              </div>
            )}

            {codeSearchError && (
              <div className="scanner-error-box" style={{ marginTop: '1rem', textAlign: 'left' }}>
                <AlertCircle size={18} style={{ color: '#ef4444', flexShrink: 0 }} />
                <p style={{ fontSize: '0.85rem', color: '#ef4444', margin: 0 }}>{codeSearchError}</p>
              </div>
            )}
          </div>

          {/* Recent Transferred Items */}
          {recentTransfers.length > 0 && (
            <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--card-border)', paddingTop: '1.5rem', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                <QrCode size={16} />
                <span>Recent Transfers on this Device:</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {recentTransfers.slice(0, 4).map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => navigateToResult(item.url)}
                    className="recent-transfer-item"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className="recent-pin-tag">{item.code}</span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{item.title || `${item.type} transfer`}</span>
                    </div>
                    <ExternalLink size={16} style={{ color: 'var(--primary)' }} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
