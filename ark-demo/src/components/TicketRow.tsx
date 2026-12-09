import { ChevronRight, Gavel, MessageSquareText, Stamp } from 'lucide-react';
import { pendingDictamenes } from '../lib/dictamen';
import type { Ticket } from '../types';
import { courseLabel } from '../lib/courses';
import { useStore } from '../lib/store';
import { fmtDate } from '../lib/utils';
import { Badge, EstadoBadge, PrioridadBadge } from './ui';

export function participantsSummary(t: Ticket, studentName: (id: string) => string, adultName: (id: string) => string): string {
  const names = [...t.students.map((s) => studentName(s.studentId)), ...t.adults.map((a) => adultName(a.adultId))];
  if (names.length === 0) return 'Sin participantes';
  return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
}

export function TicketRow({ t }: { t: Ticket }) {
  const { student, adult, can } = useStore();
  const pend = pendingDictamenes(t).length;
  const showReserved = can('tickets.view_all') || can('directiva.intervene') || can('convivencia.dictamen');
  const sName = (id: string) => {
    const s = student(id);
    return s ? `${s.nombres.split(' ')[0]} ${s.apellidos.split(' ')[0]}` : '—';
  };
  const aName = (id: string) => adult(id)?.nombre.split(' ').slice(0, 2).join(' ') ?? '—';
  return (
    <a href={`#/tickets/${t.id}`} className="group flex items-center gap-4 px-5 py-3.5 transition hover:bg-slate-50">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-medium text-slate-500">{t.folio}</span>
          <PrioridadBadge prioridad={t.prioridad} />
          <EstadoBadge estado={t.estado} />
          {showReserved && pend > 0 && (
            <Badge className="bg-amber-50 text-amber-800 ring-amber-300">
              <Gavel className="h-3 w-3" /> Dictamen por revisar
            </Badge>
          )}
        </div>
        <p className="mt-1 truncate text-sm font-medium text-slate-900 group-hover:text-brand-800">{t.titulo}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {courseLabel(t.courseIndex, t.year)} · {t.categoria} · {participantsSummary(t, sName, aName)}
        </p>
      </div>
      <div className="hidden shrink-0 flex-col items-end gap-1 text-xs text-slate-500 sm:flex">
        <span>{fmtDate(t.fechaIncidente)}</span>
        <span className="flex items-center gap-2">
          {t.interventions.length > 0 && (
            <span className="flex items-center gap-0.5 text-gold-700" title="Lineamientos de Dirección">
              <Stamp className="h-3.5 w-3.5" />
              {t.interventions.length}
            </span>
          )}
          {t.interviews.length > 0 && (
            <span className="flex items-center gap-0.5" title="Entrevistas">
              <MessageSquareText className="h-3.5 w-3.5" />
              {t.interviews.length}
            </span>
          )}
        </span>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </a>
  );
}
