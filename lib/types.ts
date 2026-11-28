export const STATUSES = [
  'pending', 'queued', 'preparing', 'editing', 'building', 'publishing',
  'action_required', 'failed', 'resolved', 'dismissed',
] as const;
export type Status = (typeof STATUSES)[number];
export const statusLabel = (s: Status) => (s === 'action_required' ? 'action required' : s);
export type Role = 'owner' | 'editor' | 'commenter';

export type Comment = {
  id: string; author_id: string | null; author_name: string; section: string; body: string;
  selected_text: string | null; status: Status; created_at: string; updated_at: string;
};
export type Job = {
  id: string; comment_id: string; status: Status; progress: number; message: string | null;
  error: string | null; attempts: number; max_attempts: number; claimed_by: string | null;
  commit_sha: string | null; deployment_url: string | null; updated_at: string; completed_at: string | null;
};
export type Heartbeat = { runner_id: string; provider: string; last_seen_at: string };

export const MAX_COMMENT = 2000;
export const MAX_SELECTION = 1000;
/** A runner counts as connected only if it reported in within this window. */
export const RUNNER_FRESH_MS = 90_000;
