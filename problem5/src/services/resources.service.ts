import type { Resource } from '../types/resource.js';
import * as repo from '../repositories/resources.repository.js';

export function create(params: { name: string; description?: string }): Promise<Resource> {
  return repo.createResource(params.name, params.description ?? null);
}

export function list(filters: { name?: string; created_from?: string; created_to?: string; }): Promise<Resource[]> {
  return repo.listResources(filters);
}

export function get(id: number): Promise<Resource | null> {
  return repo.getResource(id);
}

export function update(id: number, patch: { name?: string; description?: string | null; }): Promise<Resource | null> {
  return repo.updateResource(id, patch);
}

export function remove(id: number): Promise<boolean> {
  return repo.deleteResource(id);
}

