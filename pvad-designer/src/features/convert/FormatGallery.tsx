import React from 'react';
import { useTranslation } from 'react-i18next';
import { FiAlignLeft, FiFileText, FiHash, FiImage, FiMonitor, FiPenTool } from 'react-icons/fi';

export interface FormatInfo {
  id: string;
  label: string;
  extensions: string[];
  color: string;
  tint: string;
  Icon: React.ComponentType;
}

export const FORMAT_INFO: FormatInfo[] = [
  { id: 'docx', label: 'DOCX', extensions: ['.docx'], color: '#2563eb', tint: '#dbeafe', Icon: FiFileText },
  { id: 'doc', label: 'DOC', extensions: ['.doc'], color: '#1e40af', tint: '#e0e7ff', Icon: FiAlignLeft },
  { id: 'pptx', label: 'PPTX', extensions: ['.pptx'], color: '#ea580c', tint: '#ffedd5', Icon: FiMonitor },
  { id: 'odt', label: 'ODT', extensions: ['.odt'], color: '#0891b2', tint: '#cffafe', Icon: FiFileText },
  { id: 'md', label: 'MD', extensions: ['.md', '.markdown'], color: '#44403c', tint: '#e7e5e4', Icon: FiHash },
  { id: 'svg', label: 'SVG', extensions: ['.svg'], color: '#9333ea', tint: '#f3e8ff', Icon: FiPenTool },
];

/** Image formats, shown in the Images area. */
export const IMAGE_FORMATS: FormatInfo[] = [
  { id: 'png', label: 'PNG', extensions: ['.png'], color: '#16a34a', tint: '#dcfce7', Icon: FiImage },
  { id: 'jpg', label: 'JPG', extensions: ['.jpg', '.jpeg'], color: '#ca8a04', tint: '#fef9c3', Icon: FiImage },
  { id: 'webp', label: 'WebP', extensions: ['.webp'], color: '#0891b2', tint: '#cffafe', Icon: FiImage },
  { id: 'bmp', label: 'BMP', extensions: ['.bmp'], color: '#7c3aed', tint: '#ede9fe', Icon: FiImage },
  { id: 'gif', label: 'GIF', extensions: ['.gif'], color: '#db2777', tint: '#fce7f3', Icon: FiImage },
  { id: 'tiff', label: 'TIFF', extensions: ['.tif', '.tiff'], color: '#be123c', tint: '#ffe4e6', Icon: FiImage },
];

/** A small file-shaped badge: folded corner, coloured band with the extension, and an icon. */
export const FileGlyph: React.FC<{ format: FormatInfo; size?: number }> = ({ format, size = 44 }) => {
  const { Icon } = format;
  return (
    <span className="cvt-glyph" style={{ width: size, height: Math.round(size * 1.22), ['--glyph-color' as string]: format.color, ['--glyph-tint' as string]: format.tint }} aria-hidden="true">
      <svg viewBox="0 0 36 44" className="cvt-glyph-sheet">
        <path d="M3 1h21l11 11v29a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z" fill="#fff" stroke="var(--glyph-color)" strokeWidth="1.5" />
        <path d="M24 1v9a2 2 0 0 0 2 2h9" fill="var(--glyph-tint)" stroke="var(--glyph-color)" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="1" y="27" width="28" height="11" rx="2" fill="var(--glyph-color)" />
      </svg>
      <span className="cvt-glyph-icon"><Icon /></span>
      <span className="cvt-glyph-label">{format.label}</span>
    </span>
  );
};

interface Props {
  onPick?: () => void;
  kind?: 'documents' | 'images';
}

/** Every format the page converts, with a picture, name and file endings. */
const FormatGallery: React.FC<Props> = ({ onPick, kind = 'documents' }) => {
  const { t } = useTranslation('convert');
  return (
    <section className="cvt-gallery" aria-labelledby="cvt-gallery-title">
      <div className="cvt-gallery-head">
        <h2 id="cvt-gallery-title" className="cvt-gallery-title">{t('formats.title')}</h2>
        <p className="cvt-gallery-target">
          <span>{t('formats.becomes')}</span>
          <FileGlyph format={{ id: 'docx', label: 'PDF', extensions: ['.pdf'], color: '#dc2626', tint: '#fee2e2', Icon: FiFileText }} size={24} />
          <span>{t('formats.orEditor')}</span>
        </p>
      </div>
      <ul className="cvt-gallery-grid">
        {(kind === 'images' ? IMAGE_FORMATS : FORMAT_INFO).map(format => (
          <li key={format.id}>
            <button type="button" className="cvt-format" onClick={onPick} title={t('formats.pick')}>
              <FileGlyph format={format} size={40} />
              <span className="cvt-format-text">
                <strong>{kind === 'images' ? format.label : t(`formats.${format.id}.name`)}</strong>
                {kind === 'images' ? null : <small>{t(`formats.${format.id}.hint`)}</small>}
                <code>{format.extensions.join(' ')}</code>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default FormatGallery;
