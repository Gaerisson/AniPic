// The diagnostic endpoint returns the latest source test. Stop polling once the
// tracked test finished, or when it vanished or a newer test replaced it.
export function sourceTestPollDone(diagnostic, jobId) {
  const job = diagnostic?.job;
  return !job || job.id !== jobId || job.state !== "running";
}
