import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CalendarCheck2, FolderOpen, Gavel, Hourglass, Inbox, PlusCircle } from 'lucide-react';
import { openJointReviews, unreviewedDictamenes } from '../lib/dictamen';
import { navigate, useStore } from '../lib/store';
import { COURSES, NIVELES } from '../lib/courses';
import { ESTADOS, type Estado } from '../types';
import { Button, Card, CardHeader, EmptyState, NoAccess, PageHeader, Tabs } from '../components/ui';
import { TicketRow } from '../components/TicketRow';
import { cx } from '../lib/utils';

function Kpi({ label, value, icon, tone, hint, onClick }: { label: string; value: number; icon: React.ReactNode; tone: string; hint: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="text-left">
      <Card className="p-5 transition hover:border-brand-200 hover:shadow-md">
        <div className="flex items-start justify-between">
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <div className={cx('rounded-lg p-2', tone)}>{icon}</div>
        </div>
        <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </Card>
    </button>
  );
}

function Bars({ rows, max }: { rows: { label: string; value: number; sub?: string }[]; max: number }) {
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label} className="group grid grid-cols-[minmax(0,9rem)_1fr_2rem] items-center gap-3" title={`${r.label}: ${r.value} caso(s)${r.sub ? ` · ${r.sub}` : ''}`}>
          <span className="truncate text-xs text-slate-600">{r.label}</span>
          <div className="h-3.5 rounded bg-slate-100">
            <div
              className="h-full rounded-r bg-brand-600 transition-all group-hover:bg-brand-800"
              style={{ width: max ? `${(r.value / max) * 100}%` : 0, minWidth: r.value ? 4 : 0 }}
            />
          </div>
          <span className="text-right text-xs font-medium tabular-nums text-slate-700">{r.value}</span>
        </div>
      ))}
    </div>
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
      criticos: tickets.filter((t) => t.prioridad === 'Crítica' && t.estado !== 'Cerrado').length,
      entrevistas: interviewsMonth,
    };
  }, [tickets, visibleTickets]);

  const byCourse = COURSES.map((c, i) => ({ label: c, value: tickets.filter((t) => t.courseIndex === i).length }));
  const byNivel = NIVELES.map((n) => ({
    label: n.nombre,
    value: tickets.filter((t) => n.indices.includes(t.courseIndex)).length,
  }));
  const rows = dist === 'nivel' ? byNivel : byCourse;
  const max = Math.max(1, ...rows.map((r) => r.value));

  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    tickets.forEach((t) => m.set(t.categoria, (m.get(t.categoria) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  }, [tickets]);

  if (!can('dashboard.view')) return <NoAccess />;

  const total = tickets.length || 1;
  const monthName = new Date().toLocaleDateString('es-CL', { month: 'long' });
  const criticos = tickets.filter((t) => t.prioridad === 'Crítica' && t.estado !== 'Cerrado');
  const sinNota = visibleTickets.filter((t) => unreviewedDictamenes(t).length > 0);
  const conjuntas = visibleTickets.filter((t) => openJointReviews(t).length > 0);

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Casos Abiertos" value={kpis.abiertos} icon={<FolderOpen className="h-5 w-5" />} tone="bg-blue-50 text-blue-700" hint="Pendientes de primera gestión" onClick={() => navigate('/tickets?estado=Abierto')} />
        <Kpi label="En Seguimiento" value={kpis.seguimiento} icon={<Hourglass className="h-5 w-5" />} tone="bg-amber-50 text-amber-700" hint="Con plan de acompañamiento activo" onClick={() => navigate('/tickets?estado=En seguimiento')} />
        <Kpi label="Críticos" value={kpis.criticos} icon={<AlertTriangle className="h-5 w-5" />} tone="bg-red-50 text-red-700" hint="Prioridad crítica no cerrados" onClick={() => navigate('/tickets?prioridad=Crítica')} />
        <Kpi label="Entrevistas del mes" value={kpis.entrevistas} icon={<CalendarCheck2 className="h-5 w-5" />} tone="bg-emerald-50 text-emerald-700" hint={`Registradas en ${monthName}`} />
      </div>

      {(can('directiva.intervene') || can('convivencia.dictamen')) && conjuntas.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span className="font-medium">Revisión conjunta Dirección – Convivencia:</span>
          <span className="flex-1">{conjuntas.length} caso(s) pendiente(s) de revisar en conjunto</span>
          <a href="#/tickets?alerta=conjunta" className="flex items-center gap-1 font-medium underline-offset-2 hover:underline">
            Ver casos <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      )}

      {can('directiva.intervene') && sinNota.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <Gavel className="h-4 w-4 shrink-0 text-brand-600" />
          <span className="font-medium">Nuevos dictámenes de Convivencia:</span>
          <span className="flex-1">{sinNota.length} caso(s) con dictamen reciente</span>
          <a href="#/tickets?alerta=dictamen" className="flex items-center gap-1 font-medium underline-offset-2 hover:underline">
            Ver casos <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      )}

      {criticos.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="font-medium">Casos críticos abiertos:</span>
          <span className="flex-1">
            {criticos.length} caso(s) de prioridad crítica en curso
          </span>
          <a href="#/tickets?alerta=criticos" className="flex items-center gap-1 font-medium underline-offset-2 hover:underline">
            Ver casos <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Distribución de casos"
            subtitle="Según curso en que ocurrió el incidente"
            action={
              <div className="w-56">
                <Tabs
                  tabs={[
                    { key: 'nivel', label: 'Por nivel' },
                    { key: 'curso', label: 'Por curso' },
                  ]}
                  value={dist}
                  onChange={setDist}
                />
              </div>
            }
          />
          <div className="p-5">
            <Bars rows={rows} max={max} />
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Estado de los casos" subtitle={`${tickets.length} casos en el período`} />
            <div className="p-5">
              <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
                {ESTADOS.map((e) => {
                  const n = tickets.filter((t) => t.estado === e).length;
                  return n ? <div key={e} className={ESTADO_BAR[e]} style={{ width: `${(n / total) * 100}%` }} title={`${e}: ${n}`} /> : null;
                })}
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-2 text-xs">
                {ESTADOS.map((e) => (
                  <li key={e} className="flex items-center gap-2 text-slate-600">
                    <span className={cx('h-2.5 w-2.5 rounded-sm', ESTADO_BAR[e])} />
                    {e}
                    <span className="ml-auto font-semibold tabular-nums text-slate-800">{tickets.filter((t) => t.estado === e).length}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card>
            <CardHeader title="Principales categorías" />
            <div className="p-5">
              {byCat.length ? <Bars rows={byCat} max={Math.max(1, ...byCat.map((c) => c.value))} /> : <p className="text-xs text-slate-500">Sin datos.</p>}
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Casos recientes"
          subtitle="Últimos tickets registrados"
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/tickets')}>
              Ver bandeja <ArrowRight className="h-4 w-4" />
            </Button>
          }
        />
        <div className="divide-y divide-slate-100">
          {tickets.slice(0, 6).map((t) => (
            <TicketRow key={t.id} t={t} />
          ))}
          {tickets.length === 0 && <EmptyState icon={<Inbox className="h-6 w-6" />} title="No hay casos en este período" />}
        </div>
      </Card>
    </div>
  );
}
