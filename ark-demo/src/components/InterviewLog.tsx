import { useMemo, useState } from 'react';
import { CalendarClock, Lock, MessageSquareText, Plus, UserRound } from 'lucide-react';
import { useStore } from '../lib/store';
import type { InterviewTipo, Ticket } from '../types';
import { cx, fmtDateTime, toLocalInput } from '../lib/utils';
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, Select, Textarea } from './ui';

export const TIPO_LABEL: Record<InterviewTipo, string> = {
  Alumno: 'Estudiante',
  Apoderado: 'Apoderado/a',
  Docente: 'Docente / Funcionario',
};

const TIPO_STYLE: Record<InterviewTipo, { badge: string; bar: string }> = {
  Alumno: { badge: 'bg-brand-50 text-brand-800 ring-brand-200', bar: 'bg-brand-600' },
  Apoderado: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200', bar: 'bg-emerald-600' },
  Docente: { badge: 'bg-gold-100 text-gold-700 ring-gold-300', bar: 'bg-gold-500' },
};

interface Candidate {
  key: string;
  nombre: string;
  detalle: string;
  tipo: InterviewTipo;
  grupo: 'Estudiantes del caso' | 'Apoderados' | 'Docentes y funcionarios';
}

const OTRA = '__otra__';

const emptyForm = () => ({ who: '', otroNombre: '', otroTipo: 'Apoderado' as InterviewTipo, fecha: toLocalInput(new Date()), motivo: '', resumen: '', acuerdos: '' });

export function InterviewLog({ ticket, canSeeReserved }: { ticket: Ticket; canSeeReserved: boolean }) {
  const { db, can, student, adult, addInterview, notify } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  /** Personas que se pueden entrevistar: participantes del caso y apoderados registrados de los estudiantes. */
  const candidates = useMemo(() => {
    const list: Candidate[] = [];
    const studentIds = ticket.students.map((s) => s.studentId);
    ticket.students.forEach((ts) => {
      const s = student(ts.studentId);
      if (s) list.push({ key: `s:${s.id}`, nombre: `${s.nombres} ${s.apellidos}`, detalle: `${ts.courseLabel} · ${ts.rol}`, tipo: 'Alumno', grupo: 'Estudiantes del caso' });
    });
    const adultIds = new Set<string>();
    ticket.adults.forEach((ta) => {
      const a = adult(ta.adultId);
      if (!a) return;
      adultIds.add(a.id);
      const linked = a.linkedStudentId ? student(a.linkedStudentId) : undefined;
      if (a.tipo === 'Apoderado/a') {
        list.push({
          key: `a:${a.id}`,
          nombre: a.nombre,
          detalle: `${linked ? `Apoderado/a de ${linked.nombres.split(' ')[0]} ${linked.apellidos.split(' ')[0]}` : 'Apoderado/a'} · ${ta.rol}`,
          tipo: 'Apoderado',
          grupo: 'Apoderados',
        });
      } else {
        list.push({ key: `a:${a.id}`, nombre: a.nombre, detalle: `${a.tipo} · ${ta.rol}`, tipo: 'Docente', grupo: 'Docentes y funcionarios' });
      }
    });
    db.adults
      .filter((a) => a.tipo === 'Apoderado/a' && a.linkedStudentId && studentIds.includes(a.linkedStudentId) && !adultIds.has(a.id))
      .forEach((a) => {
        const s = student(a.linkedStudentId!)!;
        list.push({ key: `a:${a.id}`, nombre: a.nombre, detalle: `Apoderado/a de ${s.nombres.split(' ')[0]} ${s.apellidos.split(' ')[0]}`, tipo: 'Apoderado', grupo: 'Apoderados' });
      });
    return list;
  }, [ticket, db.adults, student, adult]);

  const selected = candidates.find((c) => c.key === form.who);
  const isOther = form.who === OTRA;
  const tipo: InterviewTipo | null = selected ? selected.tipo : isOther ? form.otroTipo : null;
  const grupos = ['Estudiantes del caso', 'Apoderados', 'Docentes y funcionarios'] as const;

  const interviews = [...ticket.interviews].sort((a, b) => b.fecha.localeCompare(a.fecha));

  const submit = () => {
    const nombre = selected ? `${selected.nombre}${selected.tipo === 'Alumno' ? '' : ` (${selected.detalle.split(' · ')[0]})`}` : form.otroNombre.trim();
    if (!tipo || !nombre) return notify('Seleccione a la persona entrevistada.', 'error');
    if (!form.resumen.trim()) return notify('Escriba el resumen de la entrevista.', 'error');
    addInterview(ticket.id, {
      tipo,
      entrevistado: nombre,
      fecha: new Date(form.fecha).toISOString(),
      motivo: form.motivo.trim() || '—',
      resumen: form.resumen.trim(),
      acuerdos: form.acuerdos.trim() || '—',
    });
    setForm(emptyForm());
    setShowForm(false);
    notify('Entrevista agregada a la bitácora.');
  };

  return (
    <Card>
      <CardHeader
        icon={<MessageSquareText className="h-5 w-5" />}
        title="Bitácora de Entrevistas"
        subtitle={`${ticket.interviews.length} entrevista(s) · de la más reciente a la más antigua`}
        action={
          can('interviews.manage') &&
          canSeeReserved && (
            <Button
              size="sm"
              variant={showForm ? 'secondary' : 'primary'}
              onClick={() => {
                setShowForm((s) => !s);
                setForm(emptyForm());
              }}
            >
              <Plus className="h-4 w-4" /> {showForm ? 'Cancelar' : 'Nueva entrevista'}
            </Button>
          )
        }
      />

      {showForm && (
        <div className="border-b border-slate-100 bg-slate-50 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="¿A quién se entrevista?" required className="sm:col-span-2">
              <Select value={form.who} onChange={(e) => setForm({ ...form, who: e.target.value })}>
                <option value="">Seleccione a la persona…</option>
                {grupos.map((g) => {
                  const items = candidates.filter((c) => c.grupo === g);
                  return items.length ? (
                    <optgroup key={g} label={g}>
                      {items.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.nombre} — {c.detalle}
                        </option>
                      ))}
                    </optgroup>
                  ) : null;
                })}
                <optgroup label="Otra persona">
                  <option value={OTRA}>Otra persona (no registrada en el caso)…</option>
                </optgroup>
              </Select>
            </Field>
            <Field label="Fecha y hora" required>
              <Input type="datetime-local" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
            </Field>

            {isOther && (
              <>
                <Field label="Nombre de la persona" required className="sm:col-span-2">
                  <Input value={form.otroNombre} onChange={(e) => setForm({ ...form, otroNombre: e.target.value })} placeholder="Ej: Padre de la estudiante afectada" />
                </Field>
                <Field label="Calidad" required>
                  <Select value={form.otroTipo} onChange={(e) => setForm({ ...form, otroTipo: e.target.value as InterviewTipo })}>
                    {(Object.keys(TIPO_LABEL) as InterviewTipo[]).map((t) => (
                      <option key={t} value={t}>
                        {TIPO_LABEL[t]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </>
            )}

            {tipo && (
              <p className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-3">
                Se registrará como <Badge className={TIPO_STYLE[tipo].badge}>Entrevista a {TIPO_LABEL[tipo]}</Badge>
              </p>
            )}

            <Field label="Motivo" className="sm:col-span-3">
              <Input value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="Ej: Relato de los hechos, contención, información de medidas…" />
            </Field>
            <Field label="Resumen de la entrevista" required className="sm:col-span-3">
              <Textarea value={form.resumen} onChange={(e) => setForm({ ...form, resumen: e.target.value })} />
            </Field>
            <Field label="Acuerdos y compromisos" className="sm:col-span-3">
              <Textarea className="min-h-[60px]" value={form.acuerdos} onChange={(e) => setForm({ ...form, acuerdos: e.target.value })} />
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={submit}>Guardar entrevista</Button>
          </div>
        </div>
      )}

      <div className="p-5">
        {!canSeeReserved ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Lock className="h-4 w-4" /> {ticket.interviews.length} entrevista(s) registrada(s). Contenido reservado.
          </p>
        ) : interviews.length === 0 ? (
          <EmptyState icon={<MessageSquareText className="h-6 w-6" />} title="Sin entrevistas registradas" />
        ) : (
          <ol className="relative space-y-4 pl-7 before:absolute before:bottom-3 before:left-[9px] before:top-3 before:w-0.5 before:bg-slate-200">
            {interviews.map((iv, i) => {
              const st = TIPO_STYLE[iv.tipo];
              return (
                <li key={iv.id} className="relative">
                  <span className={cx('absolute -left-7 top-4 h-[18px] w-[18px] rounded-full border-[3px] border-white ring-1 ring-slate-200', st.bar)} />
                  <article className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                      <span className="text-xs font-semibold text-slate-400">#{interviews.length - i}</span>
                      <Badge className={st.badge}>Entrevista a {TIPO_LABEL[iv.tipo]}</Badge>
                      <span className="flex items-center gap-1 text-xs text-slate-600">
                        <CalendarClock className="h-3.5 w-3.5" /> {fmtDateTime(iv.fecha)}
                      </span>
                      <span className="ml-auto text-xs text-slate-500">Responsable: {iv.responsableName}</span>
                    </header>
                    <div className="px-4 py-3">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <UserRound className="h-4 w-4 text-slate-400" /> {iv.entrevistado}
                      </p>
                      {iv.motivo && iv.motivo !== '—' && <p className="mt-0.5 text-xs text-slate-500">Motivo: {iv.motivo}</p>}
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">{iv.resumen}</p>
                      {iv.acuerdos && iv.acuerdos !== '—' && (
                        <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                          <strong>Acuerdos:</strong> {iv.acuerdos}
                        </p>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
