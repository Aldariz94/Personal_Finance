import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarCheck2, FolderOpen, Gavel, Hourglass, Inbox, PlusCircle } from 'lucide-react';
import { openJointReviews, unreviewedDictamenes } from '../lib/dictamen';
import { navigate, useStore } from '../lib/store';
import { COURSES, NIVELES } from '../lib/courses';
import { ESTADOS, type Estado } from '../types';
import { Button, Card, EmptyState, NoAccess, PageHeader } from '../components/ui';
import { TicketRow } from '../components/TicketRow';
import { cx } from '../lib/utils';

type Tone = 'blue' | 'amber' | 'red' | 'emerald' | 'brand';

const TONES: Record<Tone, { icon: string; alert: string }> = {
  blue: { icon: 'bg-blue-50 text-blue-700', alert: 'border-blue-300 bg-blue-50/60' },
  amber: { icon: 'bg-amber-50 text-amber-700', alert: 'border-amber-300 bg-amber-50/70' },
  red: { icon: 'bg-red-50 text-red-700', alert: 'border-red-300 bg-red-50/60' },
  emerald: { icon: 'bg-emerald-50 text-emerald-700', alert: 'border-emerald-300 bg-emerald-50/60' },
  brand: { icon: 'bg-brand-50 text-brand-700', alert: 'border-brand-300 bg-brand-50/70' },
};

/** Tarjeta compacta para indicadores y alertas. Las alertas se destacan cuando tienen casos pendientes. */
function Tile({
  label,
  value,
  icon,
  tone,
  hint,
  href,
  alert,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: Tone;
  hint: string;
  href?: string;
  alert?: boolean;
}) {
  const active = alert && value > 0;
  const body = (
    <div
      className={cx(
        'flex h-full flex-col rounded-xl border bg-white px-4 py-3 shadow-card transition',
        active ? TONES[tone].alert : 'border-slate-200',
        href && 'hover:border-brand-300 hover:shadow-md',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={cx('text-xs font-medium leading-tight', active ? 'text-slate-800' : 'text-slate-600')}>{label}</p>
        <div className={cx('shrink-0 rounded-md p-1.5', TONES[tone].icon)}>{icon}</div>
      </div>
      <p className={cx('mt-1 text-2xl font-semibold tabular-nums tracking-tight', alert && !active ? 'text-slate-400' : 'text-slate-900')}>{value}</p>
      <p className="mt-auto flex items-center justify-between gap-1 pt-1 text-[11px] text-slate-500">
        <span className="truncate">{alert && !active ? 'Sin pendientes' : hint}</span>
        {href && value > 0 && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
      </p>
    </div>
  );
  return href && value > 0 ? (
    <a href={href} className="block h-full" title={`Ver casos: ${label}`}>
      {body}
    </a>
  ) : (
    body
  );
}

function Bars({ rows, max }: { rows: { label: string; value: number }[]; max: number }) {
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="group grid grid-cols-[minmax(0,8.5rem)_1fr_1.25rem] items-center gap-2" title={`${r.label}: ${r.value} caso(s)`}>
          <span className="truncate text-[11px] text-slate-600">{r.label}</span>
          <div className="h-2.5 rounded bg-slate-100">
            <div
              className="h-full rounded-r bg-brand-600 transition-all group-hover:bg-brand-800"
              style={{ width: max ? `${(r.value / max) * 100}%` : 0, minWidth: r.value ? 4 : 0 }}
            />
          </div>
          <span className="text-right text-[11px] font-medium tabular-nums text-slate-700">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function MiniCard({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">{title}</h3>
        {action}
      </div>
      <div className="px-4 py-3">{children}</div>
    </Card>
  );
}

const ESTADO_BAR: Record<Estado, string> = {
  Abierto: 'bg-blue-600',
  'En seguimiento': 'bg-amber-500',
  Derivado: 'bg-violet-600',
  Cerrado: 'bg-slate-400',
};

export function Dashboard() {
  const { can, visibleTickets, me } = useStore();
  const [dist, setDist] = useState<'nivel' | 'curso'>('nivel');
  const cy = new Date().getFullYear();
  const [scope, setScope] = useState<'actual' | 'todo'>('actual');

  const tickets = useMemo(() => (scope === 'actual' ? visibleTickets.filter((t) => t.year === cy) : visibleTickets), [visibleTickets, scope, cy]);

  const kpis = useMemo(() => {
    const now = new Date();
    const interviewsMonth = visibleTickets
      .flatMap((t) => t.interviews)
      .filter((i) => {
        const d = new Date(i.fecha);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).length;
    return {
      abiertos: tickets.filter((t) => t.estado === 'Abierto').length,
      seguimiento: tickets.filter((t) => t.estado === 'En seguimiento').length,
      criticos: visibleTickets.filter((t) => t.prioridad === 'Crítica' && t.estado !== 'Cerrado').length,
      entrevistas: interviewsMonth,
    };
  }, [tickets, visibleTickets]);

  const byCourse = COURSES.map((c, i) => ({ label: c, value: tickets.filter((t) => t.courseIndex === i).length }));
  const byNivel = NIVELES.map((n) => ({ label: n.nombre, value: tickets.filter((t) => n.indices.includes(t.courseIndex)).length }));
  const rows = dist === 'nivel' ? byNivel : byCourse;
  const max = Math.max(1, ...rows.map((r) => r.value));

  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    tickets.forEach((t) => m.set(t.categoria, (m.get(t.categoria) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({ label, value }));
  }, [tickets]);

  if (!can('dashboard.view')) return <NoAccess />;

  const total = tickets.length || 1;
  const monthName = new Date().toLocaleDateString('es-CL', { month: 'long' });
  const sinNota = visibleTickets.filter((t) => unreviewedDictamenes(t).length > 0).length;
  const conjuntas = visibleTickets.filter((t) => openJointReviews(t).length > 0).length;
  const showConjunta = can('directiva.intervene') || can('convivencia.dictamen');
  const showDictamen = can('directiva.intervene');

  return (
    <div>
      <PageHeader
        title="Dashboard Ejecutivo"
        subtitle={`Bienvenida/o, ${me.nombre.split(' ')[0]}. Resumen de convivencia escolar ${scope === 'actual' ? `del año ${cy}` : 'histórico'}.`}
        actions={
          <>
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-sm">
              {(['actual', 'todo'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setScope(s)}
                  className={cx('rounded-md px-3 py-1.5 font-medium', scope === s ? 'bg-brand-800 text-white' : 'text-slate-600 hover:bg-slate-50')}
                >
                  {s === 'actual' ? `Año ${cy}` : 'Histórico'}
                </button>
              ))}
            </div>
            {can('tickets.create') && (
              <Button onClick={() => navigate('/nuevo')}>
                <PlusCircle className="h-4 w-4" /> Nuevo ticket
              </Button>
            )}
          </>
        }
      />

      {/* Indicadores y alertas en una sola fila */}
      <div className={cx('grid grid-cols-2 gap-3 md:grid-cols-3', showConjunta && showDictamen ? 'xl:grid-cols-6' : showConjunta ? 'xl:grid-cols-5' : 'xl:grid-cols-4')}>
        <Tile label="Casos abiertos" value={kpis.abiertos} icon={<FolderOpen className="h-4 w-4" />} tone="blue" hint="Pendientes de gestión" href="#/tickets?estado=Abierto" />
        <Tile label="En seguimiento" value={kpis.seguimiento} icon={<Hourglass className="h-4 w-4" />} tone="amber" hint="Con acompañamiento" href="#/tickets?estado=En seguimiento" />
        <Tile label="Críticos abiertos" value={kpis.criticos} icon={<AlertTriangle className="h-4 w-4" />} tone="red" hint="Prioridad crítica" href="#/tickets?alerta=criticos" alert />
        <Tile label="Entrevistas" value={kpis.entrevistas} icon={<CalendarCheck2 className="h-4 w-4" />} tone="emerald" hint={`Del mes de ${monthName}`} />
        {showConjunta && (
          <Tile label="Revisión conjunta" value={conjuntas} icon={<AlertTriangle className="h-4 w-4" />} tone="amber" hint="Dirección – Convivencia" href="#/tickets?alerta=conjunta" alert />
        )}
        {showDictamen && <Tile label="Dictámenes" value={sinNota} icon={<Gavel className="h-4 w-4" />} tone="brand" hint="Nuevos, sin nota" href="#/tickets?alerta=dictamen" alert />}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Casos recientes: foco principal */}
        <Card>
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Casos recientes</h2>
              <p className="text-xs text-slate-500">Últimos tickets registrados</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/tickets')}>
              Ver bandeja completa <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {tickets.slice(0, 8).map((t) => (
              <TicketRow key={t.id} t={t} />
            ))}
            {tickets.length === 0 && <EmptyState icon={<Inbox className="h-6 w-6" />} title="No hay casos en este período" />}
          </div>
        </Card>

        {/* Estadísticas compactas */}
        <div className="space-y-4">
          <MiniCard title={`Estado · ${tickets.length} casos`}>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
              {ESTADOS.map((e) => {
                const n = tickets.filter((t) => t.estado === e).length;
                return n ? <div key={e} className={ESTADO_BAR[e]} style={{ width: `${(n / total) * 100}%` }} title={`${e}: ${n}`} /> : null;
              })}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
              {ESTADOS.map((e) => (
                <li key={e} className="flex items-center gap-1.5 text-slate-600">
                  <span className={cx('h-2 w-2 rounded-sm', ESTADO_BAR[e])} />
                  {e}
                  <span className="ml-auto font-semibold tabular-nums text-slate-800">{tickets.filter((t) => t.estado === e).length}</span>
                </li>
              ))}
            </ul>
          </MiniCard>

          <MiniCard
            title="Distribución"
            action={
              <div className="flex rounded-md bg-slate-100 p-0.5 text-[11px] font-medium">
                {(['nivel', 'curso'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => setDist(k)}
                    className={cx('rounded px-2 py-0.5', dist === k ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500 hover:text-slate-700')}
                  >
                    {k === 'nivel' ? 'Nivel' : 'Curso'}
                  </button>
                ))}
              </div>
            }
          >
            <Bars rows={rows} max={max} />
          </MiniCard>

          <MiniCard title="Principales categorías">
            {byCat.length ? <Bars rows={byCat} max={Math.max(1, ...byCat.map((c) => c.value))} /> : <p className="text-xs text-slate-500">Sin datos.</p>}
          </MiniCard>
        </div>
      </div>
    </div>
  );
}
