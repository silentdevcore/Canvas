import React from 'react';
import type { SimpleElement } from '@/types';
import type { ContentMeta } from '@/utils/contentMeta';

const MAX_ELEMENTS = 40;

function textLines(element: SimpleElement): string[] {
  const raw = element.type === 'richtext'
    ? (element.htmlContent ?? '').replace(/<\/(p|h\d|li)>/gi, '\n').replace(/<[^>]+>/g, '')
    : element.content ?? '';
  const lines = raw.split('\n').map(line => line.trim()).filter(Boolean);
  return lines.length ? lines : [' '];
}

/** One schematic shape per element: text as lines, fields as boxes, tables as rows. */
function Shape({ element }: { element: SimpleElement }) {
  const { x, y, width, height } = element;
  const fontSize = Number(element.style?.fontSize ?? 12);
  switch (element.type) {
    case 'text':
    case 'richtext': {
      const lineHeight = Math.min(height, fontSize * 1.35);
      return <g className={fontSize >= 20 ? 'is-heading' : 'is-text'}>
        {textLines(element).slice(0, Math.max(1, Math.floor(height / lineHeight))).map((line, index) => (
          <rect key={index} x={x} y={y + index * lineHeight + lineHeight * 0.2} rx={1}
            width={Math.max(fontSize, Math.min(width, line.length * fontSize * 0.55))} height={lineHeight * 0.6} />
        ))}
      </g>;
    }
    case 'field':
    case 'textarea':
    case 'dropdown':
      return <g className="is-field">
        <rect className="is-field-label" x={x} y={y} width={Math.min(width * 0.45, 90)} height={Math.min(8, height * 0.2)} rx={1} />
        <rect x={x} y={y + height * 0.35} width={width} height={height * 0.6} rx={2} vectorEffect="non-scaling-stroke" />
      </g>;
    case 'table': {
      const rows = Math.max(2, element.cellData?.length ?? Number(element.style?.rows ?? 3));
      const rowHeight = height / (rows + 1);
      return <g className="is-table">
        <rect className="is-table-head" x={x} y={y} width={width} height={rowHeight} />
        {Array.from({ length: rows }, (_, index) => (
          <rect key={index} x={x} y={y + rowHeight * (index + 1) + rowHeight * 0.3} width={width} height={rowHeight * 0.4} />
        ))}
      </g>;
    }
    case 'chart':
      return <g className="is-chart">
        {[0.45, 0.85, 0.65].map((share, index) => (
          <rect key={index} x={x + width * (0.12 + index * 0.28)} y={y + height * (1 - share)} width={width * 0.18} height={height * share} />
        ))}
      </g>;
    case 'signature':
      return <g className="is-signature">
        <rect x={x} y={y + height * 0.7} width={width} height={Math.max(1.5, height * 0.03)} />
        <rect x={x} y={y + height * 0.82} width={width * 0.4} height={Math.min(7, height * 0.12)} rx={1} />
      </g>;
    default:
      return <rect className="is-shape" x={x} y={y} width={width} height={height} rx={2} />;
  }
}

/**
 * Schematic preview of a content entry: the block's own layout, or the first page of a page
 * kit drawn as a small page. Purely decorative; the entry's name labels the surrounding control.
 */
export function ContentThumbnail({ meta, className }: { meta: ContentMeta; className?: string }) {
  const elements = meta.elements.slice(0, MAX_ELEMENTS);
  if (meta.entry.kind === 'pageKit') {
    const { width, height } = meta.size;
    const pad = Math.max(width, height) * 0.08;
    return <svg className={`editor-content-thumb is-page ${className ?? ''}`} viewBox={`${-pad} ${-pad} ${width + pad * 2.6} ${height + pad * 2.6}`}
      preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      {meta.pageCount > 1 && <rect className="is-sheet-back" x={pad * 0.6} y={pad * 0.6} width={width} height={height} />}
      <rect className="is-sheet" x={0} y={0} width={width} height={height} vectorEffect="non-scaling-stroke" />
      {elements.map(element => <Shape key={element.id} element={element} />)}
    </svg>;
  }
  const minX = Math.min(...elements.map(element => element.x));
  const minY = Math.min(...elements.map(element => element.y));
  const pad = Math.max(meta.size.width, meta.size.height) * 0.08;
  return <svg className={`editor-content-thumb ${className ?? ''}`}
    viewBox={`${minX - pad} ${minY - pad} ${meta.size.width + pad * 2} ${meta.size.height + pad * 2}`}
    preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
    {elements.map(element => <Shape key={element.id} element={element} />)}
  </svg>;
}

const TOKEN_SPLIT = /({{\s*[\w.]+\s*}})/;
const TOKEN_ONLY = /^{{\s*[\w.]+\s*}}$/;

function withTokens(text: string): React.ReactNode[] {
  return text.split(TOKEN_SPLIT).map((part, index) => TOKEN_ONLY.test(part)
    ? <mark key={index} className="editor-content-token">{part.replace(/[{}\s]/g, '')}</mark>
    : <React.Fragment key={index}>{part}</React.Fragment>);
}

/** Readable preview for the detail card: real text with data fields marked. */
export function ContentReadablePreview({ meta, width = 300, maxHeight = 220 }: { meta: ContentMeta; width?: number; maxHeight?: number }) {
  const minX = meta.entry.kind === 'pageKit' ? 0 : Math.min(...meta.elements.map(element => element.x));
  const minY = meta.entry.kind === 'pageKit' ? 0 : Math.min(...meta.elements.map(element => element.y));
  const scale = Math.min(1, width / Math.max(1, meta.size.width), maxHeight / Math.max(1, meta.size.height));
  return (
    <div className={`editor-content-readable ${meta.entry.kind === 'pageKit' ? 'is-page' : ''}`}
      style={{ width: meta.size.width * scale, height: meta.size.height * scale }} aria-hidden="true">
      {meta.elements.slice(0, MAX_ELEMENTS).map(element => {
        const style: React.CSSProperties = {
          left: (element.x - minX) * scale, top: (element.y - minY) * scale,
          width: element.width * scale, height: element.height * scale,
          fontSize: Math.max(6, Number(element.style?.fontSize ?? 12) * scale),
        };
        if (element.type === 'text' || element.type === 'richtext') {
          return <span key={element.id} className="is-text" style={style}>{withTokens(textLines(element).join('\n'))}</span>;
        }
        if (element.type === 'field' || element.type === 'textarea' || element.type === 'dropdown') {
          return <span key={element.id} className="is-field" style={style}><small>{element.fieldLabel ?? element.fieldName}</small><i /></span>;
        }
        if (element.type === 'table') {
          return <span key={element.id} className="is-table" style={style}>
            {(element.cellData ?? [['', '', ''], ['', '', '']]).slice(0, 6).map((row, index) => (
              <span key={index} className={index === 0 ? 'is-head' : ''}>{row.map((cell, column) => <span key={column}>{cell}</span>)}</span>
            ))}
          </span>;
        }
        if (element.type === 'signature') {
          return <span key={element.id} className="is-signature" style={style}><i /><small>{element.signatureLabel}</small></span>;
        }
        if (element.type === 'chart') {
          return <span key={element.id} className="is-chart" style={style}><i style={{ height: '45%' }} /><i style={{ height: '85%' }} /><i style={{ height: '65%' }} /></span>;
        }
        return <span key={element.id} className="is-shape" style={style} />;
      })}
    </div>
  );
}
