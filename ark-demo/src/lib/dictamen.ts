import type { Dictamen, Ticket } from '../types';

export type DictamenEstado = 'Pendiente de revisión de Dirección' | 'Ratificado por Dirección' | 'Con recomendaciones de Dirección' | 'Con observaciones de Dirección';

export function responsesFor(t: Ticket, dc: Dictamen) {
  return t.interventions.filter((i) => i.dictamenId === dc.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function dictamenEstado(t: Ticket, dc: Dictamen): DictamenEstado {
  const r = responsesFor(t, dc);
  if (r.length === 0) return 'Pendiente de revisión de Dirección';
  const last = r[r.length - 1].tipo;
  if (last === 'Ratifica') return 'Ratificado por Dirección';
  if (last === 'Recomienda ajustes') return 'Con recomendaciones de Dirección';
  return 'Con observaciones de Dirección';
}

export function pendingDictamenes(t: Ticket): Dictamen[] {
  return t.dictamenes.filter((dc) => !t.interventions.some((i) => i.dictamenId === dc.id));
}
