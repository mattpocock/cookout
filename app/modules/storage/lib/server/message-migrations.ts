export { POSTGRES_SCHEDULED_MESSAGES_MIGRATION } from "./scheduled-messages-sqlite.ts";
export { POSTGRES_SEARCH_MIGRATION } from "./search-sqlite.ts";

export const POSTGRES_THREAD_TITLES_MIGRATION: readonly string[] = [
  'ALTER TABLE messages ADD COLUMN title text COLLATE "C"',
  'ALTER TABLE messages ADD COLUMN title_set_by text COLLATE "C"',
  'ALTER TABLE messages ADD COLUMN title_set_at text COLLATE "C"',
];
