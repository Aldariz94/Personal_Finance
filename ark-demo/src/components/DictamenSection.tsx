import { useState } from 'react';
import { Gavel, Lock, Plus, Stamp } from 'lucide-react';
import { useStore } from '../lib/store';
import { dictamenEstado, responsesFor, type DictamenEstado } from '../lib/dictamen';
import { RESPUESTA_TIPOS, type RespuestaTipo, type Ticket } from '../types';
import { cx, fmtDateTime } from '../lib/utils';
import { Avatar, Badge, Button, Field, Textarea } from './ui';

const ESTADO_STYLE: Record<DictamenEstado, string> = {
  'Pendiente de revisión de Dirección': 'bg-amber-50 text-amber-800 ring-amber-300',
  'Ratificado por Dirección': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'Con recomendaciones de Dirección': 'bg-gold-100 text-gold-700 ring-gold-300',
  'Con observaciones de Dirección': 'bg-sky-50 text-sky-800 ring-sky-200',
};

const RESP_STYLE: Record<RespuestaTipo, string> = {
  Ratifica: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'Recomienda ajustes': 'bg-gold-100 text-gold-700 ring-gold-300',
  Observación: 'bg-sky-50 text-sky-800 ring-sky-200',
};

const RESP_HELP: Record<RespuestaTipo, string> = {
  Ratifica: 'Dirección aprueba el dictamen y las medidas propuestas.',
  'Recomienda ajustes': 'Dirección recomienda modificar o complementar las medidas.',
  Observación: 'Dirección deja una observación o seguimiento sobre el dictamen.',
};

function Signature({ name, cargo, at, label }: { name: string; cargo: string; at: string; label: string }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-3">
      <div className="flex items-center gap-2">
        <Avatar name={name} size="sm" tone="gold" />
        <div className="text-xs">
          <p className="font-semibold italic text-brand-900" style={{ fontFamily: 'Georgia, serif' }}>
            {name}
          </p>
          <p className="text-slate-500">{cargo}</p>
        </div>
      </div>
      <span className="text-xs text-slate-500">
        {label} el {fmtDateTime(at)}
      </span>
    </div>
  );
}

export function DictamenSection({ ticket, canSeeReserved }: { ticket: Ticket; canSeeReserved: boolean }) {
  const { can, me, addDictamen, addIntervention, notify } = useStore();
  const [showDictForm, setShowDictForm] = useState(false);
  const [conclusion, setConclusion] = useState('');
  const [medidas, setMedidas] = useState('');
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [respTipo, setRespTipo] = useState<RespuestaTipo>('Ratifica');
  const [respText, setRespText] = useState('');

  const dictamenes = [...ticket.dictamenes].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const canDictar = can('convivencia.dictamen');
  const canDirigir = can('directiva.intervene');

  const submitDictamen = () => {
    if (conclusion.trim().length < 10) return notify('Escriba la conclusión del dictamen (mínimo 10 caracteres).', 'error');
    addDictamen(ticket.id, conclusion, medidas);
    setConclusion('');
    setMedidas('');
    setShowDictForm(false);
    notify('Dictamen emitido. Queda pendiente de revisión de Dirección.');
  };

  const submitResp = (dictamenId: string) => {
    if (respText.trim().length < 5) return notify('Escriba el lineamiento de Dirección antes de firmar.', 'error');
    addIntervention(ticket.id, dictamenId, respTipo, respText);
    setRespText('');
    setRespTipo('Ratifica');
    setOpenFor(null);
    notify('Lineamiento de Dirección firmado y registrado.');
  };

  return (
    <section className="overflow-hidden rounded-xl border-2 border-gold-300 bg-gradient-to-b from-gold-100/70 to-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gold-300/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-gold-500 p-2 text-brand-950">
            <Stamp className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-900">Dictamen de Convivencia y Lineamiento de Dirección</h2>
            <p className="text-xs text-gold-700">Convivencia Escolar dictamina · Dirección ratifica o recomienda, con firma automática</p>
          </div>
        </div>
        {canSeeReserved && canDictar && !showDictForm && (
          <Button size="sm" onClick={() => setShowDictForm(true)}>
            <Gavel className="h-4 w-4" /> Emitir dictamen
          </Button>
        )}
      </div>

      <div className="space-y-5 p-5">
        {!canSeeReserved ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Lock className="h-4 w-4" /> Contenido reservado al equipo directivo y de convivencia.
          </p>
        ) : (
          <>
            {showDictForm && (
              <div className="rounded-lg border border-brand-200 bg-white p-4">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-900">
                  <Gavel className="h-4 w-4" /> Nuevo dictamen de Convivencia Escolar
                </p>
                <div className="space-y-3">
                  <Field label="Conclusión / análisis del caso" required>
                    <Textarea value={conclusion} onChange={(e) => setConclusion(e.target.value)} placeholder="Ej: Se acredita falta grave según el Reglamento Interno…" />
                  </Field>
                  <Field label="Medidas propuestas">
                    <Textarea className="min-h-[70px]" value={medidas} onChange={(e) => setMedidas(e.target.value)} placeholder="Ej: Medida formativa, derivación a Psicología, citación de apoderados…" />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Se firmará como <strong className="text-slate-700">{me.nombre}</strong> · {me.cargo}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setShowDictForm(false)}>
                      Cancelar
                    </Button>
                    <Button size="sm" onClick={submitDictamen}>
                      Emitir y enviar a Dirección
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {dictamenes.length === 0 && !showDictForm && (
              <p className="text-sm text-slate-500">
                Aún no hay dictamen de Convivencia Escolar para este caso.
                {canDirigir && !canDictar && ' Dirección podrá dejar su lineamiento una vez emitido el dictamen.'}
              </p>
            )}

            {dictamenes.map((dc, idx) => {
              const estado = dictamenEstado(ticket, dc);
              const responses = responsesFor(ticket, dc);
              const pending = responses.length === 0;
              const formOpen = openFor === dc.id;
              return (
                <div key={dc.id} className="space-y-3">
                  {/* Dictamen */}
                  <article className={cx('rounded-lg border bg-white p-4', pending ? 'border-amber-300' : 'border-slate-200')}>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-800">
                        <Gavel className="h-3.5 w-3.5" /> Dictamen de Convivencia {dictamenes.length > 1 && `N° ${idx + 1}`}
                      </span>
                      <Badge className={ESTADO_STYLE[estado]}>{estado}</Badge>
                    </div>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">{dc.conclusion}</p>
                    {dc.medidas && dc.medidas !== '—' && (
                      <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <strong>Medidas propuestas:</strong> {dc.medidas}
                      </p>
                    )}
                    <Signature name={dc.authorName} cargo={dc.authorCargo} at={dc.createdAt} label="Emitido" />
                  </article>

                  {/* Lineamientos de Dirección sobre el dictamen */}
                  {responses.map((r) => (
                    <article key={r.id} className="ml-4 rounded-lg border border-gold-300/70 bg-white p-4 sm:ml-8">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gold-700">
                          <Stamp className="h-3.5 w-3.5" /> Lineamiento de Dirección
                        </span>
                        <Badge className={RESP_STYLE[r.tipo]}>{r.tipo}</Badge>
                      </div>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">{r.text}</p>
                      <Signature name={r.authorName} cargo={r.authorCargo} at={r.createdAt} label="Firmado" />
                    </article>
                  ))}

                  {canDirigir &&
                    (formOpen ? (
                      <div className="ml-4 rounded-lg border border-gold-300 bg-white p-4 sm:ml-8">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gold-700">Lineamiento de Dirección sobre este dictamen</p>
                        <div className="grid grid-cols-3 gap-2">
                          {RESPUESTA_TIPOS.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setRespTipo(t)}
                              className={cx(
                                'rounded-lg border px-2 py-2 text-xs font-medium transition sm:text-sm',
                                respTipo === t ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                              )}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-xs text-slate-500">{RESP_HELP[respTipo]}</p>
                        <Textarea
                          className="mt-3"
                          value={respText}
                          onChange={(e) => setRespText(e.target.value)}
                          placeholder={
                            respTipo === 'Ratifica'
                              ? 'Ej: Se ratifica lo propuesto por Convivencia…'
                              : respTipo === 'Recomienda ajustes'
                                ? 'Ej: Se recomienda complementar las medidas con…'
                                : 'Ej: Informar a Dirección el resultado de…'
                          }
                        />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-slate-500">
                            Se firmará como <strong className="text-slate-700">{me.nombre}</strong> · {me.cargo}
                          </span>
                          <div className="flex gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setOpenFor(null)}>
                              Cancelar
                            </Button>
                            <Button variant="gold" size="sm" onClick={() => submitResp(dc.id)}>
                              <Stamp className="h-4 w-4" /> Firmar lineamiento
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="ml-4 sm:ml-8">
                        <Button
                          variant={pending ? 'gold' : 'ghost'}
                          size="sm"
                          onClick={() => {
                            setOpenFor(dc.id);
                            setRespText('');
                            setRespTipo('Ratifica');
                          }}
                        >
                          <Plus className="h-4 w-4" /> {pending ? 'Revisar y dejar lineamiento de Dirección' : 'Agregar otro lineamiento'}
                        </Button>
                      </div>
                    ))}
                </div>
              );
            })}

            {!canDirigir && dictamenes.length > 0 && (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <Lock className="h-3.5 w-3.5" /> Solo Dirección (permiso <code className="rounded bg-slate-100 px-1">directiva.intervene</code>) puede ratificar o recomendar sobre los dictámenes.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
