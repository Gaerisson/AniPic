import { sourceWasDeleted } from "./permanent-animal.mjs";
import { settings } from "./db.mjs";
import { readPresence } from "./source-presence.mjs";
import { automaticAdoption } from "./source-adoption.mjs";
export function sourceHealth(db, cfg = settings(db), clock = Date.now()) {
  if (!cfg.sourceMode || cfg.sourceMode === "disabled")
    return { state: "disabled" };
  const scope = cfg.sourceScope || "spa:moree",
    inventory = readPresence(db, scope);
  const candidate = cfg.sourceLastDiagnostic;
  const matches =
    candidate?.mode === cfg.sourceMode &&
    (candidate.configuration?.scope
      ? candidate.configuration.scope === scope
      : scope === "spa:moree") &&
    (cfg.sourceMode !== "spa" ||
      candidate.configuration?.refugeSlug === cfg.spaRefugeSlug) &&
    candidate.configuration?.species?.length === 3;
  const report = matches ? candidate : null;
  const safeReport =
    report?.status === "complete" && report.archiveSafe === true;
  const useReport =
    safeReport &&
    (!inventory ||
      Date.parse(report.testedAt) > Date.parse(inventory.appliedAt));
  const reference = useReport ? report : inventory;
  const at = useReport ? report.testedAt : inventory?.fetchedAt;
  const ids = useReport
    ? Array.isArray(report.sourceIds)
      ? new Set(report.sourceIds)
      : null
    : inventory?.ids;
  const rawExpected = useReport
    ? (report.animalsKept ?? report.animalsFound)
    : inventory?.sourceIds.length;
  const ignored = ids
    ? [...ids].filter((id) => sourceWasDeleted(db, scope, id))
    : [];
  if (ids) for (const id of ignored) ids.delete(id);
  const expected = Number.isInteger(rawExpected)
    ? Math.max(0, rawExpected - ignored.length)
    : rawExpected;
  const rows = db
    .prepare(
      "SELECT id,name,source_id,status FROM animals WHERE source_scope=? AND archived_at IS NULL AND NOT EXISTS(SELECT 1 FROM settings s WHERE s.key='animalTrash:'||animals.id)",
    )
    .all(scope);
  const locals = new Set(rows.map((a) => a.source_id));
  const missing = ids ? rows.filter((a) => !ids.has(a.source_id)) : [],
    incoming = ids ? [...ids].filter((id) => !locals.has(id)) : [];
  const latest = db
    .prepare(
      "SELECT state,detail,created_at,finished_at FROM jobs WHERE kind='sync' ORDER BY created_at DESC,rowid DESC LIMIT 1",
    )
    .get();
  let partialSync = false;
  let jobDetail = {};
  try {
    jobDetail = JSON.parse(latest?.detail || "{}");
    partialSync = latest?.state === "done" && jobDetail?.complete === false;
  } catch {
    /* Legacy jobs may not contain JSON. */
  }
  const failure =
    (latest?.state === "failed" || partialSync) &&
    (!inventory?.appliedAt ||
      Date.parse(latest.created_at) >= Date.parse(inventory.appliedAt));
  const testFailed =
    report &&
    ["blocked", "error", "partial"].includes(report.status) &&
    (!at || Date.parse(report.testedAt) >= Date.parse(at));
  const mismatch =
    Number.isInteger(expected) &&
    (expected !== rows.length || missing.length > 0 || incoming.length > 0);
  const stale =
    at && clock - Date.parse(at) > (cfg.sourceStaleHours || 24) * 3600000;
  // A gap that the scheduled syncs will close on their own is not an alert:
  // either the next sync applies a newer diagnostic, or automatic archiving
  // confirms the departures. Anything else needs a person.
  const scheduled =
    cfg.syncScheduleMode === "cron" ||
    (cfg.syncScheduleMode !== "manual" && cfg.syncIntervalHours > 0);
  // Only animals the absence pass can archive (see source.mjs) resolve, and
  // an old inventory may mean the scheduled syncs have stopped.
  const archivable = (a) =>
    !["adopted", "deceased", "transferred"].includes(a.status) &&
    !automaticAdoption(db, a.id);
  const resolving =
    !mismatch || !scheduled || stale
      ? null
      : useReport
        ? "La prochaine synchronisation programmée appliquera ce relevé."
        : incoming.length === 0 &&
            missing.length > 0 &&
            missing.every(archivable) &&
            expected + missing.length === rows.length &&
            cfg.archiveMissing
          ? `${missing.length} fiche(s) seront archivées automatiquement après ${cfg.missingThreshold} confirmation(s) espacée(s) d’au moins ${cfg.sourceAbsenceIntervalHours} h.`
          : null;
  return {
    resolving,
    state:
      failure || testFailed
        ? "error"
        : mismatch
          ? resolving
            ? "pending"
            : "mismatch"
          : stale
            ? "stale"
            : reference
              ? "ok"
              : "unverified",
    checkedAt: at || null,
    lastAttemptAt:
      latest?.finished_at || latest?.created_at || report?.testedAt || null,
    lastAttemptState: latest?.state || report?.status || null,
    referenceAt: at || null,
    countsMatch: !mismatch && Number.isInteger(expected),
    reason: failure
      ? partialSync
        ? "Le dernier passage a récupéré des fiches, mais n’a pas confirmé toutes les pages et espèces. Les départs automatiques sont suspendus pour ce passage."
        : "Le dernier passage s’est interrompu avant de valider l’inventaire. Les effectifs ci-dessous proviennent du dernier relevé fiable, pas de cette tentative. Consultez le journal ou relancez le diagnostic."
      : testFailed
        ? "Le dernier diagnostic n’a pas confirmé un relevé complet. Une égalité des effectifs précédents ne suffit pas à valider ce nouveau passage."
        : null,
    localCount: rows.length,
    intentionallyRemoved: ignored.length,
    sourceCount: Number.isInteger(expected) ? expected : null,
    missingCount: ids ? missing.length : null,
    newCount: ids ? incoming.length : null,
    missing: missing
      .slice(0, 8)
      .map((a) => ({ id: a.id, name: a.name, sourceId: a.source_id })),
    basedOn: useReport ? "diagnostic" : "synchronization",
    refreshing: latest?.state === "running",
    canInferAdoption: Boolean(
      cfg.archiveMissing &&
      ["adopted", "automatic", "after24h", "manual"].includes(
        cfg.sourceMissingOutcome,
      ),
    ),
    absencePolicy: {
      outcome: cfg.archiveMissing ? cfg.sourceMissingOutcome : "review",
      confirmations: cfg.missingThreshold,
      intervalHours: cfg.sourceAbsenceIntervalHours,
    },
  };
}
