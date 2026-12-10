import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { collectInventory } from './inventory-current.mjs';
const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const output = 'checklists/documentation-inventory/allocation.json';
// Ordered entries correspond to the existing three guide sections. These are editorial decisions.
const destinations = {
  'quick-start': [['guide','quickstarts'],['guide','designer-details'],['guide','export-details']],
  'documentation-map': [['guide','overview'],['technical','api-reference'],['guide','code-path']],
  'editor-overview': [['guide','designer-workflow'],['guide','designer-workflow'],['guide','designer-workflow']],
  elements: [['guide','element-library-workflow'],['technical','element-reference'],['technical','element-reference']],
  'document-ops': [['guide','templates-details'],['guide','templates-details'],['guide','pdf-trust-details']],
  'word-features': [['technical','word-export'],['technical','word-export'],['guide','word-export']],
  'data-binding': [['technical','data-binding-details'],['technical','data-binding-details'],['guide','data-binding-details']],
  'import-export': [['guide','importer-details'],['guide','importer-details'],['guide','project-files-details']],
  spreadsheets: [['guide','spreadsheet-details'],['technical','spreadsheet-details'],['guide','project-files-details']],
  migrations: [['guide','migration-workflow'],['guide','migration-workflow'],['guide','migration-diagnostics']],
  'json-schema': [['technical','api-reference'],['technical','api-reference'],['technical','api-reference']],
  'csharp-models': [['technical','code-path'],['technical','code-path'],['technical','code-path']],
  'csharp-examples': [['guide','code-path'],['technical','code-path'],['guide','code-path']],
  'json-to-csharp': [['guide','code-designer-workspace'],['guide','code-designer-workspace'],['guide','code-designer-workspace']],
  'rest-api': [['technical','api-reference'],['technical','api-reference'],['technical','api-reference']],
  'ai-codegen': [['technical','api-reference'],['guide','code-path'],['guide','code-path']],
};
const related = {
  'documentation-map': ['api-reference'],
  'editor-overview': ['page-layout-details'],
  'document-ops': ['electronic-invoicing-details','pdf-viewer-details','pdf-a-compliance-details','pdf-ua-accessibility-details'],
  'import-export': ['export-details'],
  migrations: ['pdf-code-migration','nutrient-viewer-migration','report-designer-migration','spreadsheet-code-migration'],
};
const publicCollections = {
  editorSections: ['keep-handbook-content', 'details'], editorDocs: ['keep-handbook-content', 'details'],
  designerWorkflowSteps: ['keep-handbook-workflow', 'designer-workflow'], designerPanelReference: ['keep-handbook-explanation','designer-workflow'],
  elementLibraryGroups: ['keep-handbook-explanation','element-library-workflow'], contentLibraryReference: ['keep-handbook-explanation','element-library-workflow'],
  commonElementAttributes: ['shared-technical-facts','element-reference'], commonStyleAttributes: ['shared-technical-facts','element-reference'],
  elementReferenceDocs: ['split-shared-facts-and-handbook-explanation','element'],
  codeSdkExamples: ['keep-handbook-parser-example','sdk'],
  pdfSdkSubgroups: ['keep-existing-container','slug'], spreadsheetSdkSubgroups: ['keep-existing-container','slug'], templateSdkSubgroups: ['keep-existing-container','slug'], codeSdkGroups: ['keep-existing-container','slug'],
  exportSdkDocs: ['keep-handbook-example','slug'], migrationGuides: ['keep-handbook-content','slug'],
  migrationWorkflowSteps: ['keep-handbook-workflow','migration-workflow'], pdfCodeMigrationProviders: ['shared-provider-facts','pdf-code-migration'],
  reportDesignerProviders: ['shared-provider-facts','report-designer-migration'], spreadsheetCodeMigrationProviders: ['shared-provider-facts','spreadsheet-code-migration'],
  taxonomyRows: ['shared-provider-facts','provider-taxonomy'], migrationApiRows: ['shared-api-facts','migration-workflow'],
  nutrientViewerConfigurationMappings: ['shared-provider-facts','nutrient-viewer-migration'], nutrientCodeMappings: ['shared-provider-facts','nutrient-viewer-migration'],
  nutrientAnnotationMappings: ['shared-provider-facts','nutrient-viewer-migration'], nutrientFormMappings: ['shared-provider-facts','nutrient-viewer-migration'], nutrientDiagnosticRows: ['shared-provider-facts','nutrient-viewer-migration'],
  diagnosticRows: ['shared-diagnostic-facts','migration-diagnostics'], cookbook: ['keep-handbook-example','cookbook'],
  trackGuides: ['keep-handbook-learning-path','track'], docEntryPoints: ['keep-existing-container','overview'],
  demoExamples: ['keep-linked-demo','demo-examples'], quickstarts: ['keep-handbook-workflow','quickstarts'],
  referenceLinks: ['keep-reference-link','api-reference'], checklistLinks: ['preserve-history','history'],
};
const slug = value => value === 'Nutrient Viewer to Designer Migration' ? 'nutrient-viewer-migration' : value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
const technicalOwners = {
  'commonElementAttributes': ['elementCatalog.ts','DesignExportDto.cs'],
  'commonStyleAttributes': ['elementCatalog.ts','DesignExportDto.cs','renderer implementations'],
  'elementReferenceDocs': ['elementCatalog.ts','DesignExportDto.cs','renderer implementations'],
  'migrationApiRows': ['current controllers','DTOs','verified OpenAPI'],
};

export function buildAllocation() {
  const inventory = JSON.parse(read('checklists/documentation-inventory/current.json'));
  if (JSON.stringify(collectInventory()) !== JSON.stringify(inventory)) throw new Error('Refresh and review the step-1 inventory before changing allocation.');
  const publicIds = new Set(inventory.publicDocumentation.renderedIds.map(item => item.id));
  const checkPublic = anchor => { if (!publicIds.has(anchor)) throw new Error(`Unknown public destination ${anchor}`); return `#${anchor}`; };
  const articles = inventory.designer.articles.map(article => {
    const decisions = destinations[article.id];
    if (!decisions || decisions.length !== 3) throw new Error(`Missing section decision ${article.id}`);
    const sections = decisions.map(([mode, anchor], index) => {
      const existing = article.locales.de.parts[index];
      return {
        id: existing.target, title: existing.title,
        primaryOwner: mode === 'guide' ? 'public-handbook' : 'shared-technical-reference',
        disposition: mode === 'guide' ? 'transfer-full-guide-retain-technical-context-link' : 'keep-compact-technical-reference-add-explanatory-handbook-context',
        publicDestination: { anchor: checkPublic(anchor), subsectionKey: `${article.handbookTopic}/${index + 1}`, publication: 'not-yet-migrated' },
        designerCompatibility: { anchor: `#${existing.target}`, action: 'retain-anchor-in-technical-context-no-automatic-external-redirect' },
        localeSources: Object.fromEntries(inventory.designer.languages.map(language => [language, {
          file: `pvad-designer/src/locales/${language}/docs.json`, pointer: `/articles/${article.id}/parts/${index}`,
          instructions: article.locales[language].parts[index].instructionCount, treatment: 'preserve-all-existing-text-and-steps',
        }])),
        technicalReplacement: mode === 'guide' ? article.technicalTopic : null,
      };
    });
    return {
      id: article.id, title: article.locales.de.title,
      technicalTopicId: article.technicalTopic, handbookTopicId: article.handbookTopic,
      sourceGroupsUnchanged: true, keepDesignerArticleId: true,
      relatedPublicDestinations: (related[article.id] ?? []).map(checkPublic),
      sections,
      referencePolicy: 'retain-technical-contracts-and-compact-snippets-transfer-usage-and-setup-prose-to-handbook',
      referenceSnippets: article.referenceCodeBlocks.map(block => ({
        sourceId: block.id, sourceHash: block.sha256, language: block.language,
        primaryOwner: block.language === 'shell' || block.language === 'text' ? 'public-handbook' : 'shared-technical-reference',
        handbookDestination: article.id === 'document-ops' && block.language === 'http' ? { anchor: checkPublic('word-export'), subsectionKey: 'docx-workflows/signing', publication: 'not-yet-migrated' } : sections.find(section => section.primaryOwner === 'public-handbook')?.publicDestination ?? sections[0].publicDestination,
        designerTreatment: block.language === 'shell' ? 'replace-with-short-host-prerequisites-and-guide-link' : block.language === 'text' ? 'replace-with-compact-layer-contract-and-guide-link' : 'keep-compact-contract-example-reference-from-handbook',
        validation: 'retain-recorded-scope-validate-full-scenario-in-step-6-no-new-execution-claim',
      })),
    };
  });
  const publicRecords = Object.entries(inventory.publicDocumentation.collections).flatMap(([collection, records]) => {
    if (!publicCollections[collection]) throw new Error(`Unallocated public collection ${collection}`);
    const [disposition, strategy] = publicCollections[collection];
    return records.map((record, index) => {
      const anchor = strategy === 'details' ? `${slug(record.key)}-details` : strategy === 'element' ? `${slug(record.key)}-element`
        : strategy === 'sdk' ? inventory.publicDocumentation.sdkExamples.find(item => item.title === record.key)?.anchor
        : strategy === 'slug' ? slug(record.key) : strategy === 'track' ? ({ editor: 'editor-path', code: 'code-path', migration: 'migration' })[record.key] : strategy;
      return {
        id: `${collection}:${index + 1}`, sourceCollection: collection, sourceKey: record.key,
        disposition, publicAnchor: checkPublic(anchor), existingPublishedStatus: record.status,
        technicalOwner: technicalOwners[collection] ?? (disposition.includes('provider') ? ['provider catalog','actual implementation and approval policy'] : disposition.includes('diagnostic') ? ['actual diagnostic contracts'] : null),
        fieldOwnership: collection === 'elementReferenceDocs' ? {
          sharedTechnical: ['type','attributes','example (after contract validation)'],
          handbook: ['description','addSteps','usage','visual'],
          status: 'requires-implementation-and-evidence-check-not-a-renderer-guarantee',
        } : null,
        type: record.type,
        retainedExampleIds: record.examples.map((example, exampleIndex) => {
          if (['pdfSdkSubgroups','spreadsheetSdkSubgroups','templateSdkSubgroups','codeSdkGroups'].includes(collection)) {
            const shared = inventory.publicDocumentation.sdkExamples.find(item => item.title === example.title);
            if (!shared) throw new Error(`Unknown SDK example reference ${example.title}`);
            return `code-sdk:${shared.anchor}`;
          }
          return `${collection}:${index + 1}:example:${exampleIndex + 1}`;
        }),
        preserveAllSourceFields: true,
        state: 'allocated-content-not-yet-migrated',
      };
    });
  });
  const compatibility = new Map();
  function preserve(id, owner, kind) {
    if (!compatibility.has(id)) compatibility.set(id, { id, owner, kind, action: 'retain-current-target-or-technical-context-at-same-id' });
  }
  for (const article of inventory.designer.articles) {
    preserve(article.id, article.technicalTopic, 'article');
    for (const part of article.locales.en.parts) preserve(part.target, article.technicalTopic, 'guide-alias');
    for (const reference of article.referenceTargets.filter(target => target.routeSupported)) preserve(reference.id, article.technicalTopic, 'technical-reference');
  }
  for (const element of inventory.designer.elements) {
    for (const id of element.targets) preserve(id, `element:${element.type}`, 'element-alias');
    for (const id of element.propertyTargets) preserve(id, `element:${element.type}`, 'property');
  }
  for (const id of inventory.designer.additionalTargets) preserve(id, id.startsWith('quick-start') ? 'minimal-design' : 'element-catalog', 'special-target');
  const demoAnchors = ['quickstarts','data-binding-details','chart-element','pdf-viewer-details','spreadsheet-details','migration-workflow'];
  return {
    schemaVersion: 1, purpose: 'binding-editorial-allocation-for-step-2-not-runtime-schema-or-published-content',
    inventorySourceDigest: inventory.sourceDigest,
    constraints: { designChanges: false, companyPageChanges: false, navigationRedesign: false, automaticExternalRedirects: false, localeLoss: false, contentPublishedByAllocation: false },
    existingLocales: inventory.designer.languages,
    articles, publicRecords,
    designerCompatibility: [...compatibility.values()],
    nonRoutableDomIds: inventory.designer.articles.flatMap(article => article.referenceTargets.filter(target => !target.routeSupported).map(target => ({ id: target.id, handling: 'internal-DOM-title-not-promoted-to-supported-URL' }))),
    publicCompatibility: inventory.publicDocumentation.renderedIds.map(target => ({ id: target.id, action: target.proposedDisposition === 'preserve-history-or-derived-product-metadata' ? 'preserve-history-or-current-derived-metadata' : 'retain-existing-public-id-and-container' })),
    publicExamples: inventory.publicDocumentation.sdkExamples.map(example => ({ id: `code-sdk:${example.anchor}`, title: example.title, anchor: checkPublic(example.anchor), owner: 'public-handbook', currentKind: 'browser-parser-preview', requirement: 'do-not-claim-real-sdk-execution-validate-complete-examples-in-step-6', plannedLanguagesRemainPlanned: true })),
    compactElementExamples: inventory.designer.elements.map(element => {
      const publicRecord = inventory.publicDocumentation.collections.elementReferenceDocs.find(record => record.type === element.type);
      if (!publicRecord) throw new Error(`Missing public element counterpart ${element.type}`);
      return { id: `element:${element.type}:example`, type: element.type,
        owner: 'shared-technical-reference', designerAnchor: `#element-${element.type}`,
        publicAnchor: checkPublic(`${slug(publicRecord.key)}-element`),
        sources: ['current Designer documentationExample wrapper', `public elementReferenceDocs:${publicRecord.key}`],
        treatment: 'reconcile-existing-json-and-csharp-variants-against-contract-keep-handbook-usage',
        hasDesignerCsharp: element.hasCsharp, execution: 'no-new-execution-claim' };
    }),
    demos: inventory.publicDocumentation.demos.map((demo, index) => ({ route: demo.route, handbookAnchor: checkPublic(demoAnchors[index]), action: 'retain-existing-demo-link-and-assets', executionStatus: demo.classification, sourceAssets: demo.assets.map(asset => asset.path) })),
    publishedAssets: inventory.publicDocumentation.publishedFiles.map(asset => ({ path: asset.path, action: 'preserve-existing-public-allowlist-review-content-before-extension' })),
    publicStaticAssets: inventory.publicDocumentation.publicStaticFiles.map(asset => ({ path: asset.path, action: 'retain-existing-asset-no-design-replacement' })),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const content = JSON.stringify(buildAllocation(), null, 2) + '\n';
  if (process.argv.includes('--write')) { writeFileSync(new URL(output, root), content); console.log(`Wrote ${output}`); }
  else if (process.argv.includes('--check')) { if (read(output) !== content) throw new Error('Allocation is stale; review decisions before regenerating.'); console.log('Allocation matches inventory and editorial decisions.'); }
  else console.log(content);
}
