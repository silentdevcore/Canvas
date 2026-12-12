import './brand-logo.css';

export type BrandProduct = 'designer' | 'pdf' | 'spreadsheet';
const products = {
  designer: { file: 'pvade', label: 'PVADE' },
  pdf: { file: 'pvadp', label: 'PVADP' },
  spreadsheet: { file: 'pvads', label: 'PVADS' },
} as const;

/** Artwork only: accessible names and technical product identities keep their normal spelling. */
export default function BrandLogo({ product = 'designer', variant = 'color', icon = false,
  responsive = false, decorative = false, className = '',
}: { product?: BrandProduct; variant?: 'color' | 'dark' | 'black' | 'white'; icon?: boolean;
  responsive?: boolean; decorative?: boolean; className?: string }) {
  const brand = products[product];
  const suffix = { color: 'farbe-transparent', dark: 'weiss-orange-transparent',
    black: 'schwarz-transparent', white: 'weiss-transparent' }[variant];
  const src = `/brand/${brand.file}-${icon ? 'icon' : suffix}.svg`;
  const alt = decorative ? '' : brand.label;
  const image = <img className={`brand-logo ${icon ? 'brand-logo--icon' : 'brand-logo--wordmark'} ${responsive ? 'brand-logo--responsive' : ''} ${className}`}
    src={src} alt={alt} width={icon ? 512 : 1860} height={icon ? 512 : 520} draggable={false} />;
  return responsive && !icon ? <picture className="brand-logo-picture">
    <source media="(max-width: 1320px)" srcSet={`/brand/${brand.file}-icon.svg`} />
    {image}
  </picture> : image;
}
