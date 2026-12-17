import React from 'react';
import { useTranslation } from 'react-i18next';
import { FiDatabase, FiEye, FiGlobe, FiStar } from 'react-icons/fi';
import TemplateMiniPreview from '@/components/Gallery/TemplateMiniPreview';
import { EXPORT_PROFILE_LABELS, exportProfilesOf, templateFacts, type CatalogEntry } from '@/features/templates/catalog';
import { useFormatLabel } from './templateLabels';

interface Props {
  entry: CatalogEntry;
  favorite: boolean;
  previewWidth?: number;
  onPreview: () => void;
  onUse: () => void;
  onToggleFavorite: () => void;
}

const TemplateCatalogCard: React.FC<Props> = ({ entry, favorite, previewWidth = 124, onPreview, onUse, onToggleFavorite }) => {
  const { t } = useTranslation('gallery');
  const facts = templateFacts(entry.template);
  const formatLabel = useFormatLabel();
  const groupName = entry.group ? t(`groups.${entry.group}`) : entry.template.category;
  const width = facts.format === 'widescreen' || facts.format === 'landscape' ? Math.round(previewWidth * 1.35) : previewWidth;

  return (
    <article className="tv-card" aria-label={entry.name}>
      <div className="tv-card-preview">
        <button type="button" className="tv-card-open" onClick={onPreview} aria-label={t('card.previewOf', { name: entry.name })}>
          <TemplateMiniPreview template={entry.template} width={width} lazy />
        </button>
        <div className="tv-card-hover">
          <button type="button" className="tv-btn tv-btn--sm" onClick={onPreview} tabIndex={-1}>
            <FiEye aria-hidden="true" />{t('card.preview')}
          </button>
          <button type="button" className="tv-btn tv-btn--sm tv-btn--primary" onClick={onUse}>
            {t('card.use')}
          </button>
        </div>
        <button
          type="button"
          className={`tv-fav${favorite ? ' is-on' : ''}`}
          aria-pressed={favorite}
          aria-label={favorite ? t('card.favoriteRemove', { name: entry.name }) : t('card.favoriteAdd', { name: entry.name })}
          onClick={onToggleFavorite}
        >
          <FiStar aria-hidden="true" />
        </button>
      </div>
      <div className="tv-card-body">
        <h3 dir="auto">{entry.name}</h3>
        <div className="tv-badges">
          <span className="tv-badge">{groupName}</span>
          <span className="tv-badge">{formatLabel(facts)}</span>
          {facts.pages > 1 && <span className="tv-badge">{t('card.pages', { count: facts.pages })}</span>}
          {facts.formFields.length > 0 && (
            <span className="tv-badge tv-badge--fields"><FiDatabase aria-hidden="true" />{t('card.fields', { count: facts.formFields.length })}</span>
          )}
          {facts.direction === 'rtl' && (
            <span className="tv-badge tv-badge--rtl"><FiGlobe aria-hidden="true" />{t('card.rtl')}</span>
          )}
          {exportProfilesOf(entry.template).map(profile => (
            <span key={profile} className="tv-badge tv-badge--profile">
              {t('card.profilePreset', { profile: EXPORT_PROFILE_LABELS[profile] })}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
};

export default TemplateCatalogCard;
