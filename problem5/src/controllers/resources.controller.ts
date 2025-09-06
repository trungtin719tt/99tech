import { Request, Response } from 'express';
import * as service from '../services/resources.service.js';

export async function create(req: Request, res: Response) {
  const { name, description } = req.body as { name?: string; description?: string };
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    const created = await service.create({ name, description });
    res.status(201).json(created);
  } catch {
    res.status(500).json({ error: 'failed to create resource' });
  }
}

export async function list(req: Request, res: Response) {
  const { name, created_from, created_to } = req.query as Record<string, string | undefined>;
  try {
    const items = await service.list({ name, created_from, created_to });
    res.json(items);
  } catch {
    res.status(500).json({ error: 'failed to list resources' });
  }
}

export async function get(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'invalid id' });
  try {
    const item = await service.get(id);
    if (!item) return res.status(404).json({ error: 'not found' });
    res.json(item);
  } catch {
    res.status(500).json({ error: 'failed to get resource' });
  }
}

export async function update(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { name, description } = req.body as { name?: string; description?: string };
  if (Number.isNaN(id)) return res.status(400).json({ error: 'invalid id' });
  if (name === undefined && description === undefined) return res.status(400).json({ error: 'no fields to update' });
  try {
    const item = await service.update(id, { name, description: description ?? null });
    if (!item) return res.status(404).json({ error: 'not found' });
    res.json(item);
  } catch {
    res.status(500).json({ error: 'failed to update resource' });
  }
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'invalid id' });
  try {
    const ok = await service.remove(id);
    if (!ok) return res.status(404).json({ error: 'not found' });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'failed to delete resource' });
  }
}

