import { useEffect, useMemo, useState } from 'react';
import { FilterX, Inbox, Lock, PlusCircle, Search } from 'lucide-react';
import { getQuery, navigate, useStore } from '../lib/store';
import { COURSES } from '../lib/courses';
import { ESTADOS, PRIORIDADES } from '../types';
import { Button, Card, EmptyState, Input, NoAccess, PageHeader, Select } from '../components/ui';
import { TicketRow } from '../components/TicketRow';
import { normalizeRut, normalizeText } from '../lib/utils';
import { ticketDate } from '../lib/ticket';

export function Tickets() {
  const { can, visibleTickets, student, adult } = useStore();
  const q0 = getQuery();
  const [q, setQ] = useState('');
  const [curso, setCurso] = useState('');
  const [estado, setEstado] = useState(q0.get('estado') ?? '');
  const [prioridad, setPrioridad] = useState(q0.get('prioridad') ?? '');
  const [anio, setAnio] = useState('');

  useEffect(() => {
    const on = () => {
      const qq = getQuery();
      setEstado(qq.get('estado') ?? '');
      setPrioridad(qq.get('prioridad') ?? '');
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const years = useMemo(() => [...new Set(visibleTickets.map((t) => t.year))].sort((a, b) => b - a), [visibleTickets]);

  const filtered = useMemo(() => {
    const nq = normalizeText(q.trim());
    const nr = normalizeRut(q);
    return visibleTickets.filter((t) => {
      if (curso !== '' && t.courseIndex !== Number(curso)) return false;
      if (estado && t.estado !== estado) return false;
      if (prioridad && t.prioridad !== prioridad) return false;
      if (anio && t.year !== Number(anio)) return false;
      if (!nq) return true;
      if (/^(n°?\s*)?\d+$/.test(nq) && t.numero === Number(nq.replace(/\D/g, ''))) return true;
      if (ticketDate(t).includes(q.trim()) || normalizeText(t.titulo).includes(nq) || normalizeText(t.categoria).includes(nq)) return true;
      const studentHit = t.students.some((ts) => {
        const s = student(ts.studentId);
        if (!s) return false;
        return normalizeText(`${s.nombres} ${s.apellidos}`).includes(nq) || (nr.length >= 3 && normalizeRut(s.rut).includes(nr));
      });
      if (studentHit) return true;
      return t.adults.some((ta) => {
        const a = adult(ta.adultId);
        return !!a && (normalizeText(a.nombre).includes(nq) || (!!a.rut && nr.length >= 3 && normalizeRut(a.rut).includes(nr)));
      });
    });
  }, [visibleTickets, q, curso, estado, prioridad, anio, student, adult]);

  if (!can('tickets.view_all') && !can('tickets.view_own')) return <NoAccess />;

  const hasFilters = q || curso !== '' || estado || prioridad || anio;
  const clear = () => {
    setQ('');
    setCurso('');
    setEstado('');
    setPrioridad('');
    setAnio('');
    if (window.location.hash.includes('?')) navigate('/tickets');
  };

  return (
    <div>
      <PageHeader
        title="Bandeja de Tickets"
        subtitle={
          can('tickets.view_all') ? (
            `${visibleTickets.length} casos registrados en el establecimiento`
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> Mostrando solo los {visibleTickets.length} tickets que usted reportó
            </span>
          )
        }
        actions={
          can('tickets.create') && (
            <Button onClick={() => navigate('/nuevo')}>
              <PlusCircle className="h-4 w-4" /> Nuevo ticket
            </Button>
          )
        }
      />

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Alumno, RUT, N° de caso o título…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={curso} onChange={(e) => setCurso(e.target.value)} aria-label="Curso">
            <option value="">Curso: todos</option>
            {COURSES.map((c, i) => (
              <option key={c} value={i}>
                {c}
              </option>
            ))}
          </Select>
          <Select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado">
            <option value="">Estado: todos</option>
            {ESTADOS.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </Select>
          <Select value={prioridad} onChange={(e) => setPrioridad(e.target.value)} aria-label="Prioridad">
            <option value="">Prioridad: todas</option>
            {PRIORIDADES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
          <Select value={anio} onChange={(e) => setAnio(e.target.value)} aria-label="Año">
            <option value="">Año: todos</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </Select>
          <Button variant="ghost" onClick={clear} disabled={!hasFilters}>
            <FilterX className="h-4 w-4" /> Limpiar
          </Button>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {filtered.length} resultado{filtered.length === 1 ? '' : 's'}
          </span>
          <span className="hidden sm:inline">Ordenado por fecha de registro (más reciente primero)</span>
        </div>
        <div className="divide-y divide-slate-100">
          {filtered.map((t) => (
            <TicketRow key={t.id} t={t} />
          ))}
          {filtered.length === 0 && (
            <EmptyState icon={<Inbox className="h-6 w-6" />} title="No se encontraron tickets" text="Ajuste los filtros o el texto de búsqueda." />
          )}
        </div>
      </Card>
    </div>
  );
}
