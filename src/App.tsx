import { useState, useEffect, useRef } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { Download, Clock, Loader2, Sparkles, Globe, Link2, Image as ImageIcon, FileText, ArrowLeft, Hash } from 'lucide-react';
import ImageTab from './ImageTab';
import FileTab from './FileTab';
import WelcomeScreen from './components/WelcomeScreen';
import ReceiveScreen from './components/ReceiveScreen';
import PinDisplayCard from './components/PinDisplayCard';
import { generateShareCode, saveTransferRecord } from './utils/security';
import './index.css';

export default function App() {
  // Navigation mode: 'welcome' | 'send' | 'receive'
  const [viewMode, setViewMode] = useState<'welcome' | 'send' | 'receive'>('welcome');
  const [activeTab, setActiveTab] = useState<'url' | 'image' | 'file'>('url');

  // URL tab state
  const [url, setUrl] = useState("");
  const [dotColor, setDotColor] = useState("#6366f1");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [mode, setMode] = useState<'direct' | 'expiring'>('expiring');
  const [encodedUrl, setEncodedUrl] = useState('');
  const [expiryTime, setExpiryTime] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGenerated, setIsGenerated] = useState(false);

  // 6-Digit Share Code state - generated upon creation for camera-free access
  const [shareCode, setShareCode] = useState('');

  const qrRef = useRef<HTMLDivElement>(null);
  const qrCode = useRef<QRCodeStyling | null>(null);

  const getRRLogo = () => {
    const bg = bgColor.replace('#', '%23');
    const fill = dotColor.replace('#', '%23');
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="${bg}" rx="25"/><text x="50" y="55" font-family="sans-serif" font-weight="bold" font-size="50" fill="${fill}" text-anchor="middle" dominant-baseline="middle">RR</text></svg>`;
  };

  const handleGenerate = async () => {
    if (!url.trim()) return;
    let finalUrl = url.trim();
    if (!/^https?:\/\//i.test(finalUrl)) finalUrl = 'https://' + finalUrl;

    setIsGenerating(true);
    setIsGenerated(false);

    const generatedCode = generateShareCode();
    setShareCode(generatedCode);

    const origin = window.location.origin;
    let targetQrUrl: string;

    if (mode === 'expiring') {
      const timeMs = Date.now() + 1 * 60 * 60 * 1000;
      setExpiryTime(timeMs);
      targetQrUrl = `${origin}/r?t=${encodeURIComponent(finalUrl)}&e=${timeMs}&m=expiring`;
    } else {
      setExpiryTime(null);
      targetQrUrl = finalUrl;
    }

    setEncodedUrl(targetQrUrl);

    await saveTransferRecord({
      code: generatedCode,
      url: targetQrUrl,
      type: 'link',
      title: finalUrl,
      createdAt: Date.now(),
    });

    setTimeout(() => {
      setIsGenerating(false);
      setIsGenerated(true);
    }, 600);
  };

  useEffect(() => {
    if (!isGenerated || !encodedUrl) return;
    const opts: any = {
      width: 300, height: 300, type: "svg", data: encodedUrl,
      image: getRRLogo(),
      qrOptions: { errorCorrectionLevel: 'H' },
      dotsOptions: { color: dotColor, type: "rounded" },
      backgroundOptions: { color: bgColor },
      imageOptions: { crossOrigin: "anonymous", margin: 5, imageSize: 0.3 },
      cornersSquareOptions: { type: "extra-rounded", color: dotColor },
      cornersDotOptions: { type: "dot", color: dotColor }
    };
    if (!qrCode.current) qrCode.current = new QRCodeStyling(opts);
    else qrCode.current.update(opts);
    if (qrRef.current) { qrRef.current.innerHTML = ''; qrCode.current.append(qrRef.current); }
  }, [isGenerated, encodedUrl, dotColor, bgColor]);

  const handleDownload = () => {
    const codeSuffix = shareCode ? `-[CODE-${shareCode}]` : '';
    qrCode.current?.download({
      name: mode === 'expiring' ? `RR-1hr-qr${codeSuffix}` : `RR-permanent-qr${codeSuffix}`,
      extension: "png"
    });
  };

  const formattedTime = expiryTime ? new Date(expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  // 1. WELCOME VIEW
  if (viewMode === 'welcome') {
    return (
      <WelcomeScreen
        onSelectSend={() => setViewMode('send')}
        onSelectReceive={() => setViewMode('receive')}
      />
    );
  }

  // 2. RECEIVE VIEW
  if (viewMode === 'receive') {
    return <ReceiveScreen onBack={() => setViewMode('welcome')} />;
  }

  // 3. SEND VIEW (Generator)
  return (
    <div className="app-container">
      {/* Top Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <button
          type="button"
          onClick={() => setViewMode('welcome')}
          className="back-nav-btn"
          title="Back to Welcome Menu"
        >
          <ArrowLeft size={18} />
          <span>Back to Menu</span>
        </button>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 700, margin: 0, background: 'linear-gradient(to right, #818cf8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Send &amp; Generate QR
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            Every QR comes with a 6-digit share code for camera-free access
          </p>
        </div>
        <div style={{ width: '100px' }} />
      </div>

      {/* Main Tab Navigation */}
      <div className="main-tabs">
        <button
          className={`main-tab-btn ${activeTab === 'url' ? 'active' : ''}`}
          onClick={() => setActiveTab('url')}
        >
          <Link2 size={20} />
          URL / Link
        </button>
        <button
          className={`main-tab-btn ${activeTab === 'image' ? 'active' : ''}`}
          onClick={() => setActiveTab('image')}
        >
          <ImageIcon size={20} />
          Image / Logo
        </button>
        <button
          className={`main-tab-btn ${activeTab === 'file' ? 'active' : ''}`}
          onClick={() => setActiveTab('file')}
        >
          <FileText size={20} />
          Files / Docs
        </button>
      </div>

      {/* URL Tab */}
      {activeTab === 'url' && (
        <div className="glass-card">
          <div className="controls-section">
            <div className="form-group">
              <label>QR Code Type</label>
              <div style={{ display: 'flex', gap: '1rem', background: 'var(--input-bg)', padding: '0.5rem', borderRadius: '12px', border: '1px solid var(--input-border)' }}>
                <button onClick={() => { setMode('direct'); setIsGenerated(false); }}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: 'none', cursor: 'pointer', background: mode === 'direct' ? 'var(--primary)' : 'transparent', color: mode === 'direct' ? 'white' : 'var(--text-main)', fontWeight: 600, transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Globe size={18} /> Permanent
                </button>
                <button onClick={() => { setMode('expiring'); setIsGenerated(false); }}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: 'none', cursor: 'pointer', background: mode === 'expiring' ? 'var(--primary)' : 'transparent', color: mode === 'expiring' ? 'white' : 'var(--text-main)', fontWeight: 600, transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Clock size={18} /> 1-Hour Expiring
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="url">Destination URL</label>
              <input id="url" type="text" className="input-field" value={url}
                onChange={(e) => { setUrl(e.target.value); setIsGenerated(false); }}
                placeholder="Paste your link here (e.g. google.com)" />
            </div>

            <div className="share-code-info-pill">
              <Hash size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
              <span>A 6-digit share code will be generated automatically so recipients can access this link even without a working camera.</span>
            </div>

            <button className="btn-primary" onClick={handleGenerate}
              disabled={isGenerating || !url.trim()}
              style={{ width: '100%', marginBottom: '1rem', opacity: (!url.trim() || isGenerating) ? 0.7 : 1 }}>
              {isGenerating ? <><Loader2 size={20} className="spin" />Generating QR &amp; Code...</> : <><Sparkles size={20} />Generate QR Code</>}
            </button>

            <div className="color-pickers">
              <div className="color-picker-group">
                <input type="color" className="color-input" value={dotColor} onChange={(e) => setDotColor(e.target.value)} />
                <span className="color-label">Dots Color</span>
              </div>
              <div className="color-picker-group">
                <input type="color" className="color-input" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
                <span className="color-label">Background</span>
              </div>
            </div>
          </div>

          <div className="preview-section">
            {!isGenerating && !isGenerated && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                <QrCodeIcon size={64} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                <p>Paste a link and click Generate</p>
              </div>
            )}
            {isGenerating && (
              <div style={{ textAlign: 'center', color: 'var(--primary)', padding: '2rem' }}>
                <Loader2 size={64} className="spin" style={{ marginBottom: '1rem' }} />
                <p>Encoding link &amp; creating 6-digit share code...</p>
              </div>
            )}
            {isGenerated && (
              <>
                <div className="qr-container" style={{ backgroundColor: bgColor, borderRadius: '24px', padding: '10px' }}>
                  <div ref={qrRef} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }} />
                </div>

                {shareCode && (
                  <PinDisplayCard
                    code={shareCode}
                    designationType="link"
                    customDesignation={mode === 'expiring' ? '1-Hour Expiring' : 'Permanent Link'}
                  />
                )}

                {mode === 'expiring' && expiryTime && (
                  <div style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '0.5rem 1rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 500 }}>
                    <Clock size={16} /> Valid until {formattedTime}
                  </div>
                )}
                {mode === 'direct' && (
                  <div style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '0.5rem 1rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 500 }}>
                    <Globe size={16} /> Permanent Link
                  </div>
                )}
                <button className="btn-primary" onClick={handleDownload} style={{ background: '#10b981' }}>
                  <Download size={20} /> Download PNG
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Image Tab */}
      {activeTab === 'image' && (
        <div className="glass-card">
          <ImageTab dotColor={dotColor} bgColor={bgColor} />
        </div>
      )}

      {/* File / Docs Tab */}
      {activeTab === 'file' && (
        <div className="glass-card">
          <FileTab dotColor={dotColor} bgColor={bgColor} />
        </div>
      )}
    </div>
  );
}

function QrCodeIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 24} height={props.size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="5" height="5" x="3" y="3" rx="1" /><rect width="5" height="5" x="16" y="3" rx="1" /><rect width="5" height="5" x="3" y="16" rx="1" />
      <path d="M21 16h-3a2 2 0 0 0-2 2v3" /><path d="M21 21v.01" /><path d="M12 7v3a2 2 0 0 1-2 2H7" />
      <path d="M3 12h.01" /><path d="M12 3h.01" /><path d="M12 16v.01" /><path d="M16 12h1" /><path d="M21 12v.01" /><path d="M12 21v-1" />
    </svg>
  );
}
