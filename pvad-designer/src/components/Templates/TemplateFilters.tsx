import React from 'react';
import { useTranslation } from 'react-i18next';
import { designerDocumentationUrl } from '@/product/productMetadata';
import {
  EXPORT_PROFILE_LABELS,
  TEMPLATE_GROUPS,
  type CatalogFilter,
  type TemplateExportProfile,
  type TemplateFormat,
  type TemplateGroupId,
} from '@/features/templates/catalog';

interface Props {
  filter: CatalogFilter;
  /** Templates per group with all other filters applied; key `all` for the total. */
  groupCounts: Record<string, number>;
  formats: TemplateFormat[];
  onChange: (next: Partial<CatalogFilter>) => void;
  onReset: () => void;
  idPrefix: string;
}

const FORMAT_SHAPES: Record<TemplateFormat, { width: number; height: number }> = {
  portrait: { width: 11, height: 15 },
  landscape: { width: 15, height: 11 },
  square: { width: 13, height: 13 },
  widescreen: { width: 17, height: 10 },
};

const TemplateFilters: React.FC<Props> = ({ filter, groupCounts, formats, onChange, onReset, idPrefix }) => {
  const { t } = useTranslation('gallery');
  const groups: Array<TemplateGroupId | 'all'> = ['all', ...TEMPLATE_GROUPS.map(group => group.id)];
  const toggleFormat = (format: TemplateFormat) => onChange({
    formats: filter.formats.includes(format) ? filter.formats.filter(value => value !== format) : [...filter.formats, format],
  });
  const toggleProfile = (profile: TemplateExportProfile) => onChange({
    profiles: filter.profiles.includes(profile) ? filter.profiles.filter(value => value !== profile) : [...filter.profiles, profile],
  });
  const properties: Array<{ key: 'withFormFields' | 'rightToLeft' | 'multiPage'; label: string }> = [
    { key: 'withFormFields', label: t('filters.withFormFields') },
    { key: 'rightToLeft', label: t('filters.rightToLeft') },
    { key: 'multiPage', label: t('filters.multiPage') },
  ];

  return (
    <div className="tv-filters">
      <fieldset className="tv-filter-block">
        <legend>{t('filters.group')}</legend>
        <ul className="tv-group-list">
          {groups.map(group => (
            <li key={group}>
              <button
                type="button"
                className={`tv-group${filter.group === group ? ' is-active' : ''}`}
                aria-pressed={filter.group === group}
                onClick={() => onChange({ group })}
              >
                <span>{group === 'all' ? t('filters.all') : t(`groups.${group}`)}</span>
                <small>{groupCounts[group] ?? 0}</small>
              </button>
            </li>
          ))}
        </ul>
      </fieldset>

      {formats.length > 1 && (
        <fieldset className="tv-filter-block">
          <legend>{t('filters.format')}</legend>
          <div className="tv-formats">
            {formats.map(format => (
              <button
                key={format}
                type="button"
                className={`tv-format${filter.formats.includes(format) ? ' is-active' : ''}`}
                aria-pressed={filter.formats.includes(format)}
                title={t(`formats.${format}`)}
                onClick={() => toggleFormat(format)}
              >
                <i style={FORMAT_SHAPES[format]} aria-hidden="true" />
                <span>{t(`formats.${format}`)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="tv-filter-block">
        <legend>{t('filters.profile')}</legend>
        <div className="tv-profiles">
          {(Object.keys(EXPORT_PROFILE_LABELS) as TemplateExportProfile[]).map(profile => (
            <button
              key={profile}
              type="button"
              className={`tv-profile${filter.profiles.includes(profile) ? ' is-active' : ''}`}
              aria-pressed={filter.profiles.includes(profile)}
              onClick={() => toggleProfile(profile)}
            >
              {EXPORT_PROFILE_LABELS[profile]}
            </button>
          ))}
        </div>
        <p className="tv-filter-hint">{t('filters.profileHint')}</p>
        <a className="tv-filter-hint tv-filter-link" href={`${designerDocumentationUrl}/#test-files`}>{t('filters.testFiles')}</a>
      </fieldset>

      <fieldset className="tv-filter-block">
        <legend>{t('filters.properties')}</legend>
        {properties.map(property => (
          <label key={property.key} className="tv-check" htmlFor={`${idPrefix}-${property.key}`}>
            <input
              id={`${idPrefix}-${property.key}`}
              type="checkbox"
              checked={filter[property.key]}
              onChange={event => onChange({ [property.key]: event.target.checked })}
            />
            {property.label}
          </label>
        ))}
      </fieldset>

      <button type="button" className="tv-link" onClick={onReset}>{t('filters.reset')}</button>
    </div>
  );
};

export default TemplateFilters;
