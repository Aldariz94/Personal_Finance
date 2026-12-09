import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  History,
  Lock,
  MapPin,
  MessageSquareText,
  Plus,
  School,
  User as UserIcon,
} from 'lucide-react';
import { navigate, useStore } from '../lib/store';
import { DictamenSection } from '../components/DictamenSection';
import { ParticipantsPanel } from '../components/ParticipantsPanel';
import { ticketDate, ticketNumber } from '../lib/ticket';
import { courseLabel } from '../lib/courses';
import { ESTADOS, INTERVIEW_TIPOS, PRIORIDADES, type Estado, type InterviewTipo, type Prioridad } from '../types';
import { Badge, Button, Card, CardHeader, EmptyState, EstadoBadge, Field, Input, NoAccess, PrioridadBadge, Select, Textarea } from '../components/ui';
import { fmtDate, fmtDateTime, toLocalInput } from '../lib/utils';

const TIPO_STYLE: Record<InterviewTipo, string> = {
  Alumno: 'bg-brand-50 text-brand-800 ring-brand-200',
  Apoderado: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Docente: 'bg-gold-100 text-gold-700 ring-gold-300',
};

export function TicketDetail({ id }: { id: string }) {
  const { db, can, visibleTickets, student, adult, updateTicketStatus, addInterview, notify } = useStore();
  const ticket = visibleTickets.find((t) => t.id === id);
  const exists = db.tickets.some((t) => t.id === id);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ tipo: 'Alumno' as InterviewTipo, entrevistado: '', fecha: toLocalInput(new Date()), motivo: '', resumen: '', acuerdos: '' });

  const suggestions = useMemo(() => {
    if (!ticket) return [] as string[];
    const st = ticket.students.map((ts) => student(ts.studentId)).filter(Boolean);
    const ad = ticket.adults.map((ta) => adult(ta.adultId)).filter(Boolean);
    if (form.tipo === 'Alumno') return st.map((s) => `${s!.nombres} ${s!.apellidos}`);
    if (form.tipo === 'Apoderado')
      return [
        ...ad.filter((a) => a!.tipo === 'Apoderado/a').map((a) => `${a!.nombre} (Apoderado/a)`),
        ...st.map((s) => `Apoderado/a de ${s!.nombres.split(' ')[0]} ${s!.apellidos.split(' ')[0]}`),
      ];
    return ad.filter((a) => a!.tipo !== 'Apoderado/a').map((a) => `${a!.nombre} (${a!.tipo})`);
  }, [ticket, form.tipo, student, adult]);

  if (!ticket) {
    return exists ? (
      <NoAccess text="Este ticket fue reportado por otro usuario. Su perfil solo permite ver los tickets que usted mismo reportó." />
    ) : (
      <NoAccess text="El ticket solicitado no existe o fue eliminado al restablecer la demo." />
    );
  }

  const canSeeReserved = can('tickets.view_all') || can('directiva.intervene') || can('interviews.manage') || can('convivencia.dictamen');
  const interviews = [...ticket.interviews].sort((a, b) => b.fecha.localeCompare(a.fecha));

  const submitInterview = () => {
    if (!form.entrevistado.trim() || !form.resumen.trim()) return notify('Complete al menos el entrevistado y el resumen.', 'error');
    addInterview(ticket.id, { ...form, fecha: new Date(form.fecha).toISOString(), motivo: form.motivo.trim() || '—', acuerdos: form.acuerdos.trim() || '—' });
    setForm({ tipo: 'Alumno', entrevistado: '', fecha: toLocalInput(new Date()), motivo: '', resumen: '', acuerdos: '' });
    setShowForm(false);
    notify('Entrevista agregada a la bitácora.');
  };

  return (
    <div>
      <button onClick={() => navigate('/tickets')} className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Volver a la bandeja
      </button>

      {/* Encabezado */}
      <Card className="mb-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-brand-800 px-2 py-0.5 text-xs font-semibold text-white">{ticketNumber(ticket)}</span>
          <span className="text-xs text-slate-500">Abierto el {ticketDate(ticket)}</span>
          <PrioridadBadge prioridad={ticket.prioridad} />
          <EstadoBadge estado={ticket.estado} />
          <Badge className="bg-white text-slate-600 ring-slate-200">{ticket.categoria}</Badge>
        </div>
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{ticket.titulo}</h1>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
          <span className="flex items-center gap-1.5">
            <School className="h-4 w-4" /> {courseLabel(ticket.courseIndex, ticket.year)}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" /> Incidente: {fmtDate(ticket.fechaIncidente)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" /> {ticket.lugar}
          </span>
          <span className="flex items-center gap-1.5">
            <UserIcon className="h-4 w-4" /> Reportado por {ticket.createdByName}
          </span>
        </div>
        <p className="mt-4 whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">{ticket.descripcion}</p>
        <ParticipantsPanel ticket={ticket} />
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <DictamenSection ticket={ticket} canSeeReserved={canSeeReserved} />

          {/* Entrevistas */}
          <Card>
            <CardHeader
              icon={<MessageSquareText className="h-5 w-5" />}
              title="Bitácora de Entrevistas"
              subtitle="Registro cronológico con alumnos, apoderados y docentes"
              action={
                can('interviews.manage') && (
                  <Button size="sm" variant={showForm ? 'secondary' : 'primary'} onClick={() => setShowForm((s) => !s)}>
                    <Plus className="h-4 w-4" /> {showForm ? 'Cancelar' : 'Nueva entrevista'}
                  </Button>
                )
              }
            />
            {showForm && (
              <div className="border-b border-slate-100 bg-slate-50 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field label="Tipo de entrevista" required>
                    <Select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as InterviewTipo, entrevistado: '' })}>
                      {INTERVIEW_TIPOS.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Entrevistado/a" required className="sm:col-span-2">
                    <Input list="entrevistados" value={form.entrevistado} onChange={(e) => setForm({ ...form, entrevistado: e.target.value })} placeholder="Seleccione o escriba un nombre" />
                    <datalist id="entrevistados">
                      {suggestions.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </Field>
                  <Field label="Fecha y hora" required>
                    <Input type="datetime-local" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
                  </Field>
                  <Field label="Motivo" className="sm:col-span-2">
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
                  <Button onClick={submitInterview}>Guardar entrevista</Button>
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
                <ol className="relative space-y-5 border-l-2 border-slate-100 pl-6">
                  {interviews.map((iv) => (
                    <li key={iv.id} className="relative">
                      <span className="absolute -left-[33px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-brand-600 ring-2 ring-brand-100" />
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={TIPO_STYLE[iv.tipo]}>Entrevista {iv.tipo}</Badge>
                        <span className="text-xs text-slate-500">{fmtDateTime(iv.fecha)}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-900">{iv.entrevistado}</p>
                      <p className="text-xs text-slate-500">Motivo: {iv.motivo}</p>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">{iv.resumen}</p>
                      {iv.acuerdos && iv.acuerdos !== '—' && (
                        <p className="mt-2 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                          <strong>Acuerdos:</strong> {iv.acuerdos}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs text-slate-400">Responsable: {iv.responsableName}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Gestión */}
          <Card>
            <CardHeader icon={<ClipboardList className="h-5 w-5" />} title="Gestión del caso" />
            <div className="space-y-3 p-5">
              <Field label="Estado">
                <Select
                  value={ticket.estado}
                  disabled={!can('tickets.manage')}
                  onChange={(e) => {
                    updateTicketStatus(ticket.id, { estado: e.target.value as Estado });
                    notify(`Estado actualizado a "${e.target.value}".`);
                  }}
                >
                  {ESTADOS.map((e) => (
                    <option key={e}>{e}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Prioridad">
                <Select
                  value={ticket.prioridad}
                  disabled={!can('tickets.manage')}
                  onChange={(e) => {
                    updateTicketStatus(ticket.id, { prioridad: e.target.value as Prioridad });
                    notify(`Prioridad actualizada a "${e.target.value}".`);
                  }}
                >
                  {PRIORIDADES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </Select>
              </Field>
              {!can('tickets.manage') && (
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5" /> Solo lectura para su perfil.
                </p>
              )}
            </div>
          </Card>

          {/* Actividad */}
          <Card>
            <CardHeader icon={<History className="h-5 w-5" />} title="Historial de actividad" />
            <ul className="space-y-3 p-5">
              {[...ticket.activity].reverse().map((a) => (
                <li key={a.id} className="text-xs">
                  <p className="text-slate-700">{a.text}</p>
                  <p className="text-slate-400">
                    {a.userName} · {fmtDateTime(a.at)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
