import setupSql from '../../supabase/migrations/001_sahs_6_7_schema.sql?raw';

export const SAHS_SETUP_SQL = setupSql;

export function isSchemaMissingError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('schema cache') ||
    lower.includes('could not find the function') ||
    lower.includes('pgrst202') ||
    lower.includes('permission denied') ||
    lower.includes('relationship') ||
    lower.includes('does not exist')
  );
}
