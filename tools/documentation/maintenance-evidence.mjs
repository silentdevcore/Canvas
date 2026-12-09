// One rule for the foundation check and the maintenance report: when does recorded evidence carry a
// task's status?
//
// - Evidence carries "verified" only if it succeeded (exit code 0), covers exactly the task's current
//   source scope, is fresh (each of its source fingerprints still matches), and – when it names an
//   artifact – that artifact exists. Evidence without an artifact (inline evidence) needs no file.
// - Historical evidence (failed, older scope, or with a missing old artifact) neither carries nor
//   invalidates the status; one current valid proof is enough.
// - Stale task sources always require review, whatever the recorded status.

const sameScope = (item, task) => JSON.stringify(item.sourceFingerprints) === JSON.stringify(task.sourceFingerprints);

/**
 * @param task maintenance task ({ status, sourceFingerprints, evidence })
 * @param isCurrent (fingerprint) => whether the source still matches
 * @param artifactExists (path) => whether a referenced artifact is present
 */
export function assessEvidence(task, { isCurrent, artifactExists }) {
  const staleSources = task.sourceFingerprints.filter(source => !isCurrent(source)).map(source => source.path);
  const carries = item => item.exitCode === 0
    && sameScope(item, task)
    && item.sourceFingerprints.length > 0
    && item.sourceFingerprints.every(isCurrent)
    && (item.artifact ? artifactExists(item.artifact) : true);
  const carried = task.evidence.some(carries);
  const effectiveStatus = staleSources.length || (task.status === 'verified' && !carried) ? 'review-required' : task.status;
  return { staleSources, carried, effectiveStatus };
}
