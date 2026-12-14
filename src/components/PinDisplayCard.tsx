import { useState } from 'react';
import { Hash, Copy, Check, Eye, Download, Link2, Images, FileText } from 'lucide-react';

interface PinDisplayCardProps {
  code: string;
  designationType: 'view' | 'download' | 'link' | 'gallery' | 'file';
  customDesignation?: string;
  note?: string;
}

export default function PinDisplayCard({
  code,
  designationType,
  customDesignation,
  note,
}: PinDisplayCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getDesignationBadge = () => {
    if (customDesignation) return customDesignation;
    switch (designationType) {
      case 'view':
        return 'View Only (10s Window)';
      case 'download':
        return 'Download Access';
      case 'link':
        return 'Direct Link';
      case 'gallery':
        return 'Gallery Access';
      case 'file':
        return 'File Download';
      default:
        return 'Shareable';
    }
  };

  const getDesignationIcon = () => {
    switch (designationType) {
      case 'view':
        return <Eye size={14} />;
      case 'download':
        return <Download size={14} />;
      case 'link':
        return <Link2 size={14} />;
      case 'gallery':
        return <Images size={14} />;
      case 'file':
        return <FileText size={14} />;
      default:
        return <Hash size={14} />;
    }
  };

  const digits = code.padEnd(6, '0').slice(0, 6).split('');

  return (
    <div className="pin-display-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.85rem', fontWeight: 600 }}>
          <Hash size={16} style={{ color: 'var(--primary)' }} />
          <span>6-Digit Share Code</span>
        </div>
        <div className={`designation-badge badge-${designationType}`}>
          {getDesignationIcon()}
          <span>{getDesignationBadge()}</span>
        </div>
      </div>

      {/* 6 Digit Boxes */}
      <div className="pin-digit-boxes">
        {digits.map((digit, i) => (
          <div key={i} className="pin-box">
            {digit}
          </div>
        ))}
      </div>

      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', margin: '0.6rem 0', lineHeight: 1.4 }}>
        {note || 'Cannot scan the QR? Share this 6-digit code so the recipient can open it directly without a camera.'}
      </p>

      <button
        type="button"
        onClick={handleCopy}
        className="pin-copy-btn"
      >
        {copied ? (
          <>
            <Check size={16} style={{ color: '#10b981' }} />
            <span>Code Copied!</span>
          </>
        ) : (
          <>
            <Copy size={16} />
            <span>Copy 6-Digit Code</span>
          </>
        )}
      </button>
    </div>
  );
}
