import { publicExamplePaths } from '../../websites/PVAD.Documentation/publicGuides.js';
import { mountHandbookGuides } from '../../websites/PVAD.Documentation/src/handbook.js';
import { demoRoute } from '../../websites/shared/demoRoutes.js';
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(new URL('../../pvad-designer/package.json', import.meta.url));
const ts = require('typescript');
const { JSDOM } = require('jsdom');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const sha = value => createHash('sha256').update(value).digest('hex');
function filesUnder(directory) {
  return readdirSync(resolve(root, directory), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en')).flatMap(entry => entry.isDirectory() ? filesUnder(`${directory}/${entry.name}`) : entry.isFile() ? [`${directory}/${entry.name}`] : []);
}
const read = path => readFileSync(resolve(root, path), 'utf8');
const sourceHash = path => createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex');
const json = path => JSON.parse(read(path));
const source = path => ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, path.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.JS);
function exportsOf(path, dependencies = {}) {
  const exports = {};
  const compiled = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
  runInNewContext(compiled, { exports, require: id => {
    if (Object.hasOwn(dependencies, id)) return dependencies[id];
    if (['react', 'react/jsx-runtime'].includes(id)) return require(id);
    throw new Error(`Unexpected inventory dependency ${id}`);
  } }, { timeout: 10000 });
  return exports;
}
const references = {
  'quick-start': ['split', 'minimal-design', 'first-pdf'],
  'documentation-map': ['split', 'reference-sources', 'orientation-and-licenses'],
  'editor-overview': ['split', 'layout-layer-guide-contracts', 'designer-workspace'],
  elements: ['split', 'element-catalog', 'choose-and-combine-elements'],
  'document-ops': ['split', 'document-operation-contracts', 'saving-versions-and-pdf-workflows'],
  'word-features': ['split', 'docx-contracts', 'docx-workflows'],
  'data-binding': ['split', 'binding-expression-contracts', 'data-binding-workflows'],
  'import-export': ['split', 'format-contracts-and-capabilities', 'formats-account-rights'],
  spreadsheets: ['split', 'workbook-contracts', 'spreadsheet-workflows'],
  migrations: ['split', 'migration-contracts', 'migration-approval-and-workflows'],
  'json-schema': ['keep-technical', 'design-schema', 'schema-walkthrough'],
  'csharp-models': ['keep-technical', 'canonical-dtos', 'csharp-roundtrip'],
  'csharp-examples': ['split', 'compact-csharp-examples', 'complete-csharp-examples'],
  'json-to-csharp': ['split', 'code-workspace-contracts', 'code-workspace-workflow'],
  'rest-api': ['split', 'api-reference', 'authenticated-integration'],
  'ai-codegen': ['split', 'machine-readable-resources', 'ai-mcp-walkthrough'],
};

export function collectInventory() {
  const catalog = exportsOf('pvad-designer/src/docs/elementCatalog.ts');
  const navigation = exportsOf('pvad-designer/src/features/docs/navigation.ts');
  const groups = navigation.DOC_GROUPS;
  const languages = ['de', 'en', 'fr', 'es', 'it', 'ar'];
  const localeDocs = Object.fromEntries(languages.map(lang => [lang, json(`pvad-designer/src/locales/${lang}/docs.json`)]));
  const reference = exportsOf('pvad-designer/src/features/docs/DocumentationReference.tsx', {
    './DocsCode': { __esModule: true, default: ({ lang, children }) => React.createElement('pre', { 'data-language': lang }, children) },
    'react-router-dom': { useNavigate: () => () => {} },
    'react-i18next': { useTranslation: () => ({ t: key => key }) },
    'react-icons/fi': { FiChevronRight: () => null },
    '@/docs/elementCatalog': catalog,
  }).default;
  const designerArticles = groups.flatMap(group => group.articles.map(id => {
    if (!references[id]) throw new Error(`Unmapped Designer article ${id}`);
    const dom = new JSDOM(renderToStaticMarkup(reference({ id })));
    const document = dom.window.document;
    document.querySelectorAll('h3,h4').forEach((heading, index) => { heading.id = `${id}--heading-${index + 1}`; });
    const record = {
      id, group: group.id, title: localeDocs.en.sections[id],
      proposedDisposition: references[id][0], technicalTopic: references[id][1], handbookTopic: references[id][2],
      publicDestinationStatus: 'proposal-only-not-yet-bound',
      locales: Object.fromEntries(languages.map(lang => {
        const article = localeDocs[lang].articles[id];
        if (!article || article.parts.length !== 3) throw new Error(`Missing article ${lang}/${id}`);
        return [lang, { title: localeDocs[lang].sections[id], summary: article.summary, parts: article.parts.map((part, index) => ({
          target: `${id}--guide-${index + 1}`, title: part.title,
          bodyCharacters: part.body.length, instructionCount: (part.instructions ?? '').split('\n').filter(Boolean).length,
        })) }];
      })),
      referenceTargets: [...document.querySelectorAll('[id]')].map(node => ({ id: node.id, label: node.textContent?.trim().slice(0, 180), routeSupported: !navigation.resolveDocTarget('#' + node.id, catalog.ELEMENT_CATALOG.map(element => element.type)).invalid })),
      referenceCodeBlocks: [...document.querySelectorAll('pre')].map((node, index) => ({ id: `${id}:reference-code:${index + 1}`, language: node.dataset.language, characters: node.textContent.length, sha256: sha(node.textContent), execution: 'not-executed-by-inventory' })),
    };
    dom.window.close(); return record;
  }));
  const designerElements = catalog.ELEMENT_CATALOG.map(element => ({
    type: element.type, label: element.label, category: element.category,
    targets: [`element-${element.type}`, `elements--example-${element.type}`],
    propertyTargets: [...catalog.COMMON_PROPERTIES, ...element.properties, ...catalog.STYLE_KEYS.map(item => ({ ...item, name: `style.${item.name}` }))].map(item => `docs-property-${element.type}-${item.name}`),
    hasJson: true, hasCsharp: Boolean(element.csharpExample), formatSupport: element.formatSupport,
    exampleClassification: 'compact-technical-example-not-a-complete-workflow-demo',
  }));

  const publicPath = 'websites/PVAD.Documentation/src/main.js';
  const tree = source(publicPath), publicSource = read(publicPath);
  const assignment = tree.statements.find(node => ts.isExpressionStatement(node) && ts.isBinaryExpression(node.expression) && node.expression.left.getText(tree) === "document.querySelector('#app').innerHTML");
  if (!assignment) throw new Error('Public markup assignment not found');
  const imports = tree.statements.filter(ts.isImportDeclaration).map(node => [node.getStart(tree), node.end]);
  let declarations = publicSource.slice(0, assignment.getStart(tree));
  for (const [start, end] of imports.reverse()) declarations = declarations.slice(0, start) + declarations.slice(end);
  const names = ['editorSections','editorDocs','designerWorkflowSteps','designerPanelReference','elementLibraryGroups','contentLibraryReference','commonElementAttributes','commonStyleAttributes','elementReferenceDocs','codeSdkExamples','pdfSdkSubgroups','spreadsheetSdkSubgroups','templateSdkSubgroups','codeSdkGroups','exportSdkDocs','migrationGuides','migrationWorkflowSteps','pdfCodeMigrationProviders','reportDesignerProviders','spreadsheetCodeMigrationProviders','taxonomyRows','migrationApiRows','nutrientViewerConfigurationMappings','nutrientCodeMappings','nutrientAnnotationMappings','nutrientFormMappings','nutrientDiagnosticRows','diagnosticRows','cookbook','trackGuides','docEntryPoints','demoExamples','quickstarts','referenceLinks','checklistLinks'];
  const context = {
    sharedElementFacts: json('docs/content/element-facts.json'),
    pdfTrustCatalog: json('websites/PVAD.Documentation/src/pdfTrustCatalog.json'),
    initializeBrowserTelemetry: () => {}, renderSiteHeader: () => '<header></header>', renderSiteFooter: () => '<footer></footer>', icon: () => '', presentRelease: value => value,
    pvadVersion: readFileSync(resolve(root, 'VERSION'), 'utf8').trim(),
    pvadReleaseManifest: json('product-metadata/pvad-releases.json'), designerFeatureManifest: json('product-metadata/designer-features.json'),
    siteLinks: Object.fromEntries(['company','documentation','designer','demo','account','operator'].map(name => [name, `https://${name}.inventory.invalid/`])),
    companyPage: path => `https://company.inventory.invalid/${path}`,
    demoRoute,
  };
  // Only local declarations/render functions execute. No page initializers, events, network or samples run.
  runInNewContext(`${declarations}\n globalThis.inventoryData = {${names.join(',')}}; globalThis.inventoryMarkup = ${assignment.expression.right.getText(tree)};`, context, { timeout: 10000 });
  const publicDom = new JSDOM(context.inventoryMarkup);
  const publicDocument = publicDom.window.document;
  const handbookManifest = json('docs/content/handbook-manifest.json');
  const handbookPaths = handbookManifest.articles.flatMap(article => handbookManifest.locales.map(locale => `docs/content/topics/${article.topicId}/${locale}.json`));
  const handbookSources = Object.fromEntries(handbookManifest.articles.flatMap(article => handbookManifest.locales.map(locale => [`${article.topicId}/${locale}`, json(`docs/content/topics/${article.topicId}/${locale}.json`)])));
  mountHandbookGuides(publicDocument, handbookManifest, handbookSources);
  const ids = [...publicDocument.querySelectorAll('[id]')].map(node => ({
    id: node.id, title: node.querySelector('h2,h3,h4')?.textContent?.trim() ?? '', kind: node.tagName.toLowerCase(),
    proposedDisposition: node.id.startsWith('release-notes') || ['history','designer-feature-status','designer-notifications'].includes(node.id) ? 'preserve-history-or-derived-product-metadata'
      : node.classList.contains('pvad-doc-element-card') || node.classList.contains('pvad-code-sdk-example') ? 'keep-public-and-reuse-technical-data' : 'keep-public-handbook-content',
  }));
  const idCounts = new Map(); ids.forEach(({ id }) => idCounts.set(id, (idCounts.get(id) ?? 0) + 1));
  const anchorLinks = [...publicDocument.querySelectorAll('a[href^="#"]')].map(node => ({ target: node.getAttribute('href').slice(1), label: node.textContent.trim() }));
  const links = [...publicDocument.querySelectorAll('a[href]')].map(node => {
    let target = node.getAttribute('href'); let configuredSite = null;
    if (/^https:\/\/[a-z]+\.inventory\.invalid\//.test(target)) {
      const url = new URL(target); configuredSite = url.hostname.split('.')[0];
      target = '${siteLinks.' + configuredSite + '}' + url.pathname.slice(1) + url.search + url.hash;
    }
    return { label: node.textContent.trim(), target, configuredSite,
      check: target.startsWith('#') ? 'local-anchor-inventory' : 'link-recorded-no-network-check' };
  });
  const unresolvedAnchors = anchorLinks.filter(link => link.target && !idCounts.has(link.target));
  const sdkInit = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'initCodeSdkPlaygrounds')?.getText(tree) ?? '';
  const parser = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'parseCodeExample')?.getText(tree) ?? '';
  const parserPreview = sdkInit.includes('parseCodeExample(example, editor.value)') && !/\b(?:fetch|XMLHttpRequest|Worker)\s*\(/.test(sdkInit + parser);
  const placeholderLanguages = sdkInit.includes('examples are coming soon.');
  const collections = Object.fromEntries(Object.entries(context.inventoryData).map(([name, value]) => {
    const records = Array.isArray(value) ? value : Object.entries(value).map(([key, item]) => ({ key, ...item }));
    return [name, records.map((item, index) => ({
      key: typeof item === 'string' ? item : item.key ?? item.title ?? `row-${index + 1}`,
      sourceLine: tree.statements.find(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(declaration => declaration.name.getText(tree) === name)) ? tree.getLineAndCharacterOfPosition(tree.statements.find(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(declaration => declaration.name.getText(tree) === name)).getStart(tree)).line + 1 : null,
      status: item.status ?? null,
      type: item.type ?? null, category: item.category ?? null,
      compactExampleCharacters: typeof item.example === 'string' ? item.example.length : 0,
      proposedDisposition: ['commonElementAttributes','commonStyleAttributes','elementReferenceDocs'].includes(name) ? 'share-technical-data-keep-public-explanations'
        : name === 'checklistLinks' ? 'preserve-historical-records-not-current-instructions'
        : ['codeSdkExamples','exportSdkDocs'].includes(name) ? 'retain-public-examples-add-compact-designer-reference-as-needed' : 'keep-public-and-reconcile-handbook-content',
      fieldNames: typeof item === 'object' && item !== null ? Object.keys(item) : [],
      examples: (item.examples ?? []).map((example, exampleIndex) => ({ title: example.title ?? `example-${exampleIndex + 1}`, codeLanguages: ['csharp','json','code','http','javascript'].filter(key => typeof example[key] === 'string'), execution: 'not-executed-by-inventory' })),
      classification: name === 'codeSdkExamples' ? (parserPreview ? 'browser-parser-preview-not-sdk-execution' : 'needs-manual-execution-review') : name === 'elementReferenceDocs' ? 'technical-reference-with-browser-json-preview' : name === 'demoExamples' ? 'demo-application-link-not-executed' : 'existing-public-content-review-and-reuse',
    }))];
  }));
  const demos = context.inventoryData.demoExamples.map(item => ({ title: item.title, route: `#demo/${item.route}`, classification: 'linked-demo-not-executed', assets: ['source','input','output','sourceResult'].map(key => { const path = `websites/PVAD.Demo/public${key === 'sourceResult' ? `/examples/${item.route}/source-result.json` : item[key]}`; return { role: key, path, exists: existsSync(resolve(root, path)) }; }) }));
  const sdkExamples = context.inventoryData.codeSdkExamples.map((item, index) => ({ title: item.title, anchor: publicDocument.querySelector(`[data-example-index="${index}"]`)?.id ?? null, languages: { csharp: parserPreview ? 'browser-parser-preview' : 'needs-manual-review', java: placeholderLanguages ? 'coming-soon-placeholder' : 'needs-manual-review', python: placeholderLanguages ? 'coming-soon-placeholder' : 'needs-manual-review' }, sourceCharacters: item.csharp?.length ?? 0, jsonCharacters: item.json?.length ?? 0, actualSdkExecution: 'not-proven-by-browser-preview' }));
  const images = [...publicDocument.querySelectorAll('img')].map(node => ({ source: node.getAttribute('src'), alt: node.getAttribute('alt') }));
  const publicStaticFiles = filesUnder('websites/PVAD.Documentation/public').map(path => ({ path, sha256: sourceHash(path) }));
  publicDom.window.close();
  const publicGuidesTree = source('websites/PVAD.Documentation/publicGuides.js');
  const guidesDeclaration = publicGuidesTree.statements.find(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(item => item.name.getText(publicGuidesTree) === 'publicGuidePaths'));
  const guides = guidesDeclaration.declarationList.declarations.find(item => item.name.getText(publicGuidesTree) === 'publicGuidePaths').initializer.elements.map(node => node.text);
  const publishedFiles = [...guides, ...publicExamplePaths, ...['docs/schema', 'docs/fixtures/native-projects'].flatMap(directory => readdirSync(resolve(root, directory), { withFileTypes: true }).filter(entry => entry.isFile()).map(entry => `${directory}/${entry.name}`))].map(path => ({ path, exists: existsSync(resolve(root, path)) }));
  const sourcePaths = [...new Set([
    'tools/documentation/inventory-current.mjs','pvad-designer/src/features/docs/DocsText.tsx','pvad-designer/src/features/docs/DocsSearch.tsx','pvad-designer/src/features/docs/navigation.ts','pvad-designer/src/features/docs/GuideArticle.tsx','pvad-designer/src/features/docs/handbook-links.ts','pvad-designer/src/features/docs/DocsWorkspace.tsx','pvad-designer/src/features/docs/ElementReference.tsx','pvad-designer/src/features/docs/DocumentationReference.tsx','pvad-designer/src/features/docs/search.ts','pvad-designer/src/features/docs/reference-search.json','pvad-designer/src/docs/elementCatalog.ts',
    ...languages.flatMap(lang => [`pvad-designer/src/locales/${lang}/docs.json`,`pvad-designer/src/locales/${lang}/editor.json`]),
    ...publicStaticFiles.map(item => item.path),
    ...demos.flatMap(item => item.assets.filter(asset => asset.exists).map(asset => asset.path)),
    ...handbookPaths,'docs/content/element-facts.json','docs/content/handbook-manifest.json','websites/PVAD.Documentation/src/handbook.js','websites/PVAD.Documentation/src/handbook-content.js',publicPath,'websites/PVAD.Documentation/index.html','websites/PVAD.Documentation/publicGuides.js','websites/shared/siteLinks.js','websites/shared/demoRoutes.js','product-metadata/pvad-releases.json','product-metadata/designer-features.json', ...publishedFiles.filter(file => file.exists).map(file => file.path),
  ])].sort();
  const sourceFiles = sourcePaths.map(path => ({ path, sha256: sourceHash(path) }));
  return {
    schemaVersion: 1, purpose: 'step-1-inventory-not-a-shared-runtime-model-or-a-maintenance-register',
    collectionSourceLineMeaning: 'line of collection declaration, not individual record',
    captureMethod: 'static-local-render-and-source-inspection-no-network-no-demo-execution',
    limitations: ['Shared footer/telemetry are excluded; release text presentation is not evaluated.', 'Configured site origins are represented symbolically; external target availability is not checked.', 'No browser layout, translation semantics, backend behavior or conformance is certified.', 'Proposed destinations are topic names, not deployed public URLs.', 'Generated component/tab IDs are not compatibility targets.'],
    sourceDigest: sha(JSON.stringify(sourceFiles)), sourceFiles,
    designer: { languages, groups, articles: designerArticles, elements: designerElements,
      indexedTechnicalTargets: json('pvad-designer/src/features/docs/reference-search.json').entries.map(item => item.target),
      additionalTargets: ['overview','elements--catalog','quick-start--guide-4','quick-start-example'],
      instructionsPerLocale: Object.fromEntries(languages.map(lang => [lang, designerArticles.reduce((sum, item) => sum + item.locales[lang].parts.reduce((count, part) => count + part.instructionCount, 0), 0)])),
    },
    publicDocumentation: { language: read('websites/PVAD.Documentation/index.html').match(/<html[^>]+lang="([^"]+)"/)?.[1], collections, renderedIds: ids, duplicateIds: [...idCounts].filter(([, count]) => count > 1).map(([id, count]) => ({ id, count })), unresolvedLocalLinks: unresolvedAnchors, anchorLinks, links, images, publicStaticFiles, demos, sdkExamples, publishedFiles, explicitPublicGuides: guides },
  };
}

const outputPath = 'checklists/documentation-inventory/current.json';
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = collectInventory();
  const content = JSON.stringify(result, null, 2) + '\n';
  if (process.argv.includes('--write')) {
    mkdirSync(dirname(resolve(root, outputPath)), { recursive: true });
    writeFileSync(resolve(root, outputPath), content);
    console.log(`Wrote ${outputPath}`);
  } else if (process.argv.includes('--check')) {
    if (!existsSync(resolve(root, outputPath)) || read(outputPath) !== content) throw new Error('Inventory is stale; inspect changes and regenerate with --write.');
    console.log('Inventory matches current documentation sources.');
  } else console.log(content);
}
