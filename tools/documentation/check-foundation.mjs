import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { assessEvidence } from './maintenance-evidence.mjs';
const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path));
export const fingerprint = bytes => createHash('sha256').update(bytes).digest('hex');
// Deliberately limited local JSON Schema interpreter; reject unknown keywords.
export function validateShape(value, schema, at = '$') {
  const supported = ['$schema','$id','type','required','properties','additionalProperties','items','enum','const','minLength','pattern'];
  for (const key of Object.keys(schema)) if (!supported.includes(key)) throw new Error(`Unsupported schema keyword ${key}`);
  const fail = message => { throw new Error(`${at}: ${message}`); };
  if (schema.type) {
    const kinds = Array.isArray(schema.type) ? schema.type : [schema.type];
    const matches = kind => kind === 'null' ? value === null : kind === 'array' ? Array.isArray(value) : kind === 'integer' ? Number.isInteger(value) : kind === 'object' ? value !== null && typeof value === 'object' && !Array.isArray(value) : typeof value === kind;
    if (!kinds.some(matches)) fail(`expected ${kinds.join('|')}`);
  }
  if ('const' in schema && value !== schema.const) fail('constant mismatch');
  if (schema.enum && !schema.enum.includes(value)) fail('invalid enum');
  if (typeof value === 'string') {
    if (schema.minLength && value.length < schema.minLength) fail('empty string');
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) fail('pattern mismatch');
  }
  if (schema.type === 'object') {
    for (const key of schema.required ?? []) if (!Object.hasOwn(value, key)) fail(`missing ${key}`);
    for (const [key, child] of Object.entries(value)) {
      if (!schema.properties?.[key] && schema.additionalProperties === false) fail(`unknown ${key}`);
      if (schema.properties?.[key]) validateShape(child, schema.properties[key], `${at}.${key}`);
    }
  }
  if (schema.items) value.forEach((child, index) => validateShape(child, schema.items, `${at}[${index}]`));
}
export function checkFoundation({ topics = json('product-metadata/documentation-topics.json'), maintenance = json('product-metadata/documentation-maintenance.json'), readSource = read } = {}) {
  validateShape(topics, json('product-metadata/documentation-topics.schema.json'));
  validateShape(maintenance, json('product-metadata/documentation-maintenance.schema.json'));
  const allocation = json(topics.allocationPath);
  const ensure = (condition, message) => { if (!condition) throw new Error(message); };
  const unique = (values, label) => ensure(new Set(values).size === values.length, `Duplicate ${label}`);
  unique(topics.topics.map(item => item.id), 'topic');
  unique(topics.topics.flatMap(item => [item.technicalTopicId, item.handbookTopicId]), 'content identity');
  unique(maintenance.tasks.map(item => item.id), 'task');
  ensure(topics.topics.length === allocation.articles.length, 'Topic coverage incomplete');
  const reports = [];
  for (const topic of topics.topics) {
    const original = allocation.articles.find(item => item.id === topic.id);
    ensure(original && original.technicalTopicId === topic.technicalTopicId && original.handbookTopicId === topic.handbookTopicId, `Unallocated topic ${topic.id}`);
    ensure(JSON.stringify(topic.locales) === JSON.stringify(allocation.existingLocales), `Locale loss ${topic.id}`);
    ensure(JSON.stringify(topic.sectionIds) === JSON.stringify(original.sections.map(item => item.id)), `Section loss ${topic.id}`);
    ensure(JSON.stringify(topic.handbookTargets) === JSON.stringify([...new Set([...original.sections.map(item => item.publicDestination.anchor), ...original.relatedPublicDestinations])]), `Destination drift ${topic.id}`);
    for (const path of topic.sourcePaths) readSource(path);
    const seen = new Set();
    for (const path of topic.contentFiles) {
      const content = JSON.parse(readSource(path));
      validateShape(content, json('product-metadata/documentation-content.schema.json'));
      ensure(content.topicId === topic.handbookTopicId && topic.locales.includes(content.locale) && !seen.has(content.locale), `Pilot identity/locale mismatch ${path}`);
      seen.add(content.locale);
      const source = readSource(content.source.path);
      ensure(content.source.sha256 === fingerprint(source), `Pilot source stale ${path}`);
      const originalContent = content.source.pointer.split('/').slice(1).reduce((value, key) => value[key], JSON.parse(source));
      ensure(JSON.stringify(originalContent) === JSON.stringify(content.handbook), `Pilot content loss ${path}`);
    }
    if (['staged-pilot','handbook-integrated'].includes(topic.implementationStatus)) ensure(seen.size === topic.locales.length, `Incomplete pilot locales ${topic.id}`);
    ensure(maintenance.tasks.some(task => task.topicId === topic.id), `Untracked topic ${topic.id}`);
  }
  const taskIds = new Set(maintenance.tasks.map(task => task.id));
  for (const task of maintenance.tasks) {
    const topic = topics.topics.find(item => item.id === task.topicId);
    ensure(topic, `Unknown task topic ${task.topicId}`);
    ensure(task.dependencies.every(id => taskIds.has(id) && id !== task.id), `Invalid dependency ${task.id}`);
    if (['blocked','deferred'].includes(task.status)) ensure(task.reason?.trim() && task.returnCondition?.trim(), `Missing reason/return condition ${task.id}`);
    const expectedPaths = [...topic.sourcePaths, ...topic.contentFiles];
    unique(task.sourceFingerprints.map(item => item.path), 'source fingerprint');
    ensure(JSON.stringify(task.sourceFingerprints.map(item => item.path)) === JSON.stringify(expectedPaths), `Incomplete source scope ${task.id}`);
    const stale = task.sourceFingerprints.filter(item => fingerprint(readSource(item.path)) !== item.sha256).map(item => item.path);
    if (task.status === 'verified') {
      ensure(!stale.length && task.evidence.length > 0, `Unproven verified task ${task.id}`);
      ensure(task.evidence.some(item => item.exitCode === 0 && JSON.stringify(item.sourceFingerprints) === JSON.stringify(task.sourceFingerprints)), `Failed or stale evidence ${task.id}`);
    }
    // The same verdict as the maintenance report (see maintenance-evidence.mjs).
    const { effectiveStatus } = assessEvidence(task, {
      isCurrent: item => fingerprint(readSource(item.path)) === item.sha256,
      artifactExists: path => existsSync(fileURLToPath(new URL(path, root))),
    });
    reports.push({ id: task.id, recordedStatus: task.status, effectiveStatus, staleSources: stale });
  }
  function visit(id, ancestors = new Set()) {
    ensure(!ancestors.has(id), `Dependency cycle ${id}`);
    const next = new Set([...ancestors, id]);
    for (const dependency of maintenance.tasks.find(task => task.id === id).dependencies) visit(dependency, next);
  }
  maintenance.tasks.forEach(task => visit(task.id));
  return { topics: topics.topics.length, pilotLocales: topics.topics.reduce((count, topic) => count + topic.contentFiles.length, 0), tasks: reports };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = checkFoundation();
  console.log(JSON.stringify(report, null, 2));
  if (report.tasks.some(task => task.staleSources.length)) process.exitCode = 1;
}
