// Who may expose an album outside the team: publish it, or share it while
// private. Admins and agents, with their own account only: the refuge network
// account (devices signed in by IP, without password) holds the agent role
// but anyone on the refuge Wi-Fi uses it.
import { settings } from "./db.mjs";

export const PUBLISHERS = ["admin", "agent"];

export function canPublish(db, user) {
  return (
    !!user &&
    PUBLISHERS.includes(user.role) &&
    user.id !== settings(db).refugeAgentId &&
    !(
      user.token_hash &&
      db
        .prepare("SELECT 1 FROM ip_sessions WHERE token_hash=?")
        .get(user.token_hash)
    )
  );
}
