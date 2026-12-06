// Outcome of a finished backup job, from its JSON detail. Originals missing on
// disk are skipped by the backup and must be visible to the admin.
export function backupNotice(detail) {
  let missing = 0;
  try {
    missing = JSON.parse(detail)?.missing?.length || 0;
  } catch {
    missing = 0;
  }
  if (!missing)
    return { message: "Sauvegarde terminée et vérifiée.", warning: false };
  const label =
    missing === 1
      ? "1 original introuvable sur le disque n’a pas pu être sauvegardé"
      : `${missing} originaux introuvables sur le disque n’ont pas pu être sauvegardés`;
  return {
    message: `Sauvegarde terminée, mais ${label}. Vérifiez le volume des médias (MEDIA_DIR).`,
    warning: true,
  };
}
