import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assessEvidence } from './maintenance-evidence.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
const json = path => JSON.parse(readFileSync(resolve(root,path),'utf8'));
export function gitChanges(repository, base = 'develop') {
  const git = args => execFileSync('git', args, { cwd: repository, encoding:'utf8' });
  if (!base || base.startsWith('-') || /[\0\n\r]/.test(base)) throw new Error('Invalid audit base');
  const baseCommit = git(['rev-parse','--verify','--end-of-options',`${base}^{commit}`]).trim();
  const mergeBase = git(['merge-base','HEAD',baseCommit]).trim();
  const fields = git(['diff','--name-status','-z','--find-renames',mergeBase,'--']).split('\0').filter(Boolean);
  const changes = [];
  for (let index=0; index<fields.length;) {
    const status = fields[index++];
    const first = fields[index++];
    const renamed = /^[RC]/.test(status);
    changes.push({ status, path: renamed ? fields[index++] : first, previousPath: renamed ? first : null });
  }
  for (const path of git(['ls-files','--others','--exclude-standard','-z']).split('\0').filter(Boolean)) changes.push({status:'?',path,previousPath:null});
  return { revision: git(['rev-parse','HEAD']).trim(), mergeBase, requestedBase:base, changes };
}
export function classifyChanges(changes, topics, routing) {
  const ids = new Set(topics.map(topic=>topic.id));
  for (const rule of routing.rules) {
    if (!rule.topics.length || rule.topics.some(id=>!ids.has(id))) throw new Error('Routing rule has an unknown topic');
    new RegExp(rule.pattern);
  }
  return changes.map(change => {
    const paths = [change.path,change.previousPath].filter(Boolean);
    // Classify names only. Do not read protected contents or hash sensitive files.
    if (paths.some(path => /(^|\/)(\.aws|\.codex|\.env(?:\.[^/]*)?|operator|legal-evidence|AdminDocumentation|configuration)(\/|$)|\.(pem|pfx|p12|key)$|TrustedKeys\.json$/i.test(path))) {
      return {...change,classification:'protected-owner-review',topics:[],surfaces:[],review:'Keep private material out of public content.'};
    }
    if (paths.every(path=>/\.(css|scss|png|jpe?g|svg|webp)$/.test(path))) return {...change,classification:'presentation-review',topics:[],surfaces:[],review:'Inspect for user-visible meaning; no automatic chapter rewrite.'};
    if (paths.every(path=>/(^|\/)(__tests__|e2e|tests|artifacts|bin|obj)(\/|$)|\.(test|spec)\.[cm]?[jt]sx?$/.test(path))) return {...change,classification:'verification-only',topics:[],surfaces:[],review:'Check evidence impact; a test change does not establish passing evidence.'};
    const exact = topics.filter(topic=>paths.some(path=>topic.sourcePaths.includes(path) || topic.contentFiles.includes(path))).map(topic=>topic.id);
    const rules = routing.rules.filter(rule=>paths.some(path=>new RegExp(rule.pattern).test(path)));
    const affected = [...new Set([...exact,...rules.flatMap(rule=>rule.topics)])];
    const relevant = paths.some(path=>/^(src\/|PVAD.WebApi\/|pvad-designer\/src\/|websites\/PVAD\.(Documentation|Demo)\/|docs\/(content|examples|schema|guides)\/|product-metadata\/documentation-)/.test(path));
    return {...change,classification:affected.length?'mapped-review':relevant?'unmapped-product-source':'outside-current-doc-scope',topics:affected,
      surfaces:affected.length?['designer-reference','public-handbook']:[],
      review:affected.length ? [...new Set(rules.map(rule=>rule.review))].join('; ') || 'Inspect the actual diff; exact source mapping is not semantic proof.' : relevant?'Add a reviewed mapping or explain non-impact before closing the documentation review.':'No documentation claim inferred from this path.'};
  });
}
export function auditImpact({repository=root,base='develop',topics=json('product-metadata/documentation-topics.json').topics,routing=json('product-metadata/documentation-routing.json')}={}) {
  const diff = gitChanges(repository,base);
  const changes = classifyChanges(diff.changes,topics,routing);
  return {...diff,changes,unmapped:changes.filter(change=>change.classification==='unmapped-product-source'),
    note:'Read-only path-based review aid; mapped changes still require semantic assessment of both surfaces.'};
}
export function reportMaintenance({repository=root,maintenance=json('product-metadata/documentation-maintenance.json')}={}) {
  const current = source => {
    const path = resolve(repository,source.path);
    if (relative(repository,path)==='..' || relative(repository,path).startsWith('..'+sep)) throw new Error('Source outside repository');
    try { return createHash('sha256').update(readFileSync(path)).digest('hex') === source.sha256; } catch { return false; }
  };
  const tasks = maintenance.tasks.map(task => {
    const staleSources = task.sourceFingerprints.filter(source=>!current(source)).map(source=>source.path);
    const evidence = task.evidence.map(item=>({kind:item.kind,recordedAt:item.recordedAt,command:item.command,exitCode:item.exitCode,
      scope:item.summary,currentScope:JSON.stringify(item.sourceFingerprints)===JSON.stringify(task.sourceFingerprints),fresh:item.sourceFingerprints.length>0 && item.sourceFingerprints.every(current),
      artifact:item.artifact,artifactAvailable:item.artifact ? existsSync(resolve(repository,item.artifact)) : null}));
    // The same verdict as the foundation check (see maintenance-evidence.mjs).
    const {effectiveStatus} = assessEvidence(task,{isCurrent:current,artifactExists:artifact=>existsSync(resolve(repository,artifact))});
    return {id:task.id,topicId:task.topicId,recordedStatus:task.status,effectiveStatus,
      finding:task.finding,reason:task.reason,returnCondition:task.returnCondition,staleSources,evidence};
  });
  return {schemaVersion:1,readOnly:true,counts:Object.fromEntries(['open','in-progress','review-required','verified','blocked','deferred'].map(status=>[status,tasks.filter(task=>task.effectiveStatus===status).length])),tasks,
    limits:['Source freshness is not semantic approval.','Missing local artifacts are reported as unavailable; they are not rerun or fabricated.']};
}
