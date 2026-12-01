import type { ComponentType, ReactNode } from 'react';
import {
  FiArrowUpRight, FiBarChart2, FiBookmark, FiCalendar, FiCheck, FiCheckSquare, FiCircle, FiDisc, FiDroplet, FiHash,
  FiHexagon, FiImage, FiLink, FiList, FiMessageCircle, FiMessageSquare, FiMinus, FiPenTool, FiSquare, FiType,
} from 'react-icons/fi';

export type ElementIcon = ComponentType<{ className?: string }>;

/** Icon in the Feather style (24 px grid, stroke 2, round caps) for elements Feather has no symbol for. */
function featherStyle(name: string, body: ReactNode): ElementIcon {
  const Icon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">{body}</svg>
  );
  Icon.displayName = name;
  return Icon;
}

const RichText = featherStyle('RichTextIcon', <><path d="M4 7V4h10v3M9 4v10" /><path d="M15 12h6M15 16h6M4 20h17" /></>);
const TextField = featherStyle('TextFieldIcon', <><rect x="3" y="7" width="18" height="10" rx="2" /><path d="M8 10v4" /></>);
const TextArea = featherStyle('TextAreaIcon', <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9h10M7 13h6M16 20l5-5" /></>);
const Dropdown = featherStyle('DropdownIcon', <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 12h5M15 11l2 2 2-2" /></>);
const Button = featherStyle('ButtonIcon', <><rect x="2" y="7" width="20" height="10" rx="5" /><path d="M8 12h8" /></>);
const Signature = featherStyle('SignatureIcon', <><path d="M3 16c2-4 4-9 6-9s-1 9 2 9 3-5 5-5 1 4 4 4" /><path d="M3 21h18" /></>);
const Table = featherStyle('TableIcon', <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M10 4v16" /></>);
const QrCode = featherStyle('QrCodeIcon', <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
  <rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17 21h4v-4" /></>);
const Barcode = featherStyle('BarcodeIcon', <path d="M3 5v14M6.5 5v14M10 5v14M13 5v14M17 5v14M21 5v14" />);
const Area = featherStyle('AreaIcon', <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 3" />);
const Subsection = featherStyle('SubsectionIcon', <><rect x="3" y="3" width="18" height="18" rx="2" /><rect x="7" y="10" width="10" height="7" rx="1" /><path d="M7 6.5h6" /></>);
const Highlight = featherStyle('HighlightIcon', <><path d="M15 4l5 5-8 8H7v-5z" /><path d="M4 21h16" strokeWidth="3" /></>);
const PageNumber = featherStyle('PageNumberIcon', <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M12 18v-6l-2 1.5" /></>);
const PageBoundary = featherStyle('PageBoundaryIcon', <><path d="M6 3h12v6H6zM6 15h12v6H6z" /><path d="M3 12h2M8 12h2M14 12h2M19 12h2" /></>);
const TableOfContents = featherStyle('TableOfContentsIcon', <><path d="M4 6h9M4 12h9M4 18h9" />
  <path d="M16 6h.01M18 6h.01M20 6h.01M16 12h.01M18 12h.01M20 12h.01M16 18h.01M18 18h.01M20 18h.01" /></>);
const Footnote = featherStyle('FootnoteIcon', <><path d="M3 9l7 10M10 9l-7 10" /><path d="M15 4l2-1v7M15 10h4" /></>);
const Endnote = featherStyle('EndnoteIcon', <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M8 15h8M8 18.5h5M8 11.5h1" /></>);
const ContentControl = featherStyle('ContentControlIcon', <><path d="M7 5H4v14h3M17 5h3v14h-3" /><path d="M9 12h6" /></>);

/**
 * One distinct symbol per element type, shared by the element palette, the layer tree and
 * other element lists. None repeats a workspace rail symbol (Elements, Content, Pages, Layers, Code).
 */
export const ELEMENT_ICONS: Readonly<Record<string, ElementIcon>> = {
  // Text and data
  text: FiType, richtext: RichText, date: FiCalendar, number: FiHash,
  // Forms and input
  field: TextField, textarea: TextArea, checkbox: FiCheckSquare, radio: FiDisc, optionlist: FiList,
  dropdown: Dropdown, button: Button, signature: Signature,
  // Tables, charts, media and codes
  table: Table, chart: FiBarChart2, image: FiImage, qrcode: QrCode, barcode: Barcode,
  // Shapes and layout
  shape: FiHexagon, rect: FiSquare, circle: FiCircle, line: FiMinus, arrow: FiArrowUpRight, draw: FiPenTool,
  area: Area, subsection: Subsection, highlight: Highlight, checkmark: FiCheck,
  // Document and navigation
  link: FiLink, note: FiMessageSquare, watermark: FiDroplet, pagenumber: PageNumber, pageboundary: PageBoundary,
  toc: TableOfContents,
  // Word
  footnote: Footnote, endnote: Endnote, bookmark: FiBookmark, comment: FiMessageCircle, contentcontrol: ContentControl,
};
