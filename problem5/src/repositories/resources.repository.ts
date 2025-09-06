import { pool } from '../config/db.js';
import type { Resource } from '../types/resource.js';

export async function createResource(name: string, description: string | null): Promise<Resource> {
  const result = await pool.query<Resource>(
    'INSERT INTO resources (name, description) VALUES ($1, $2) RETURNING *',
    [name, description]
  );
  return result.rows[0];
}

export async function listResources(filters: { name?: string; created_from?: string; created_to?: string; }): Promise<Resource[]> {
  const clauses: string[] = [];
  const values: Array<string> = [];
  if (filters.name) {
    values.push(`%${filters.name}%`);
    clauses.push(`name ILIKE $${values.length}`);
  }
  if (filters.created_from) {
    values.push(filters.created_from);
    clauses.push(`created_at >= $${values.length}`);
  }
  if (filters.created_to) {
    values.push(filters.created_to);
    clauses.push(`created_at <= $${values.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const sql = `SELECT * FROM resources ${where} ORDER BY created_at DESC`;
  const result = await pool.query<Resource>(sql, values);
  return result.rows;
}

export async function getResource(id: number): Promise<Resource | null> {
  const result = await pool.query<Resource>('SELECT * FROM resources WHERE id = $1', [id]);
  return result.rows[0] ?? null;
}

export async function updateResource(id: number, patch: { name?: string; description?: string | null; }): Promise<Resource | null> {
  const setClauses: string[] = [];
  const values: Array<string | number | null> = [];
  if (patch.name !== undefined) {
    values.push(patch.name);
    setClauses.push(`name = $${values.length}`);
  }
  if (patch.description !== undefined) {
    values.push(patch.description ?? null);
    setClauses.push(`description = $${values.length}`);
  }
  if (setClauses.length === 0) return null;
  values.push(id);
  const sql = `UPDATE resources SET ${setClauses.join(', ')}, updated_at = NOW() WHERE id = $${values.length} RETURNING *`;
  const result = await pool.query<Resource>(sql, values);
  return result.rows[0] ?? null;
}

export async function deleteResource(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM resources WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

