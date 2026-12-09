import { Fragment, useState } from 'react';
import { Lock, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { PERFILES, PERMISSIONS, templateFor } from '../lib/permissions';
import type { Perfil, Permission, User } from '../types';
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Modal, NoAccess, PageHeader, Select } from '../components/ui';
import { cx, uid } from '../lib/utils';

const EMPTY: User = { id: '', nombre: '', cargo: '', email: '', perfil: 'Inspector / Informante', permissions: templateFor('Inspector / Informante')!, activo: true };

export function Users() {
  const { db, me, can, saveUser, deleteUser, togglePermission, notify } = useStore();
  const [editing, setEditing] = useState<User | null>(null);
  const [toDelete, setToDelete] = useState<User | null>(null);

  if (!can('users.view') && !can('users.manage') && !can('permissions.manage')) return <NoAccess />;

  const canManage = can('users.manage');
  const canPerms = can('permissions.manage');
  const canDelete = can('users.delete');
  const groups = [...new Set(PERMISSIONS.map((p) => p.grupo))];

  const onToggle = (u: User, p: Permission) => {
    if (!canPerms) return;
    if (u.id === me.id && p === 'permissions.manage' && u.permissions.includes(p)) {
      notify('No puede quitarse a sí misma el permiso de cambiar permisos (evita perder el acceso).', 'error');
      return;
    }
    togglePermission(u.id, p);
  };

  const save = () => {
    if (!editing) return;
    if (editing.nombre.trim().length < 3 || !/^\S+@\S+\.\S+$/.test(editing.email)) {
      notify('Ingrese nombre y un correo válido.', 'error');
      return;
    }
    const isNew = !editing.id;
    saveUser({ ...editing, id: editing.id || uid('u'), nombre: editing.nombre.trim(), cargo: editing.cargo.trim() || '—' });
    setEditing(null);
    notify(isNew ? 'Usuario creado correctamente.' : 'Usuario actualizado.');
  };

  return (
    <div>
      <PageHeader
        title="Gestión de Usuarios y Permisos"
        subtitle="Alta, edición y control granular de accesos"
        actions={
          canManage && (
            <Button onClick={() => setEditing({ ...EMPTY, permissions: [...EMPTY.permissions] })}>
              <Plus className="h-4 w-4" /> Nuevo usuario
            </Button>
          )
        }
      />

      {(!canManage || !canPerms || !canDelete) && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <span>
            Su perfil tiene acceso limitado en esta sección:
            {!canManage && ' no puede crear ni editar usuarios;'}
            {!canDelete && ' no puede eliminar usuarios;'}
            {!canPerms && ' no puede cambiar permisos.'}
          </span>
        </div>
      )}

      <Card>
        <CardHeader title="Usuarios del sistema" subtitle={`${db.users.length} usuarios`} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Usuario</th>
                <th className="px-5 py-3 font-medium">Cargo</th>
                <th className="px-5 py-3 font-medium">Perfil</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.users.map((u) => (
                <tr key={u.id} className={cx(u.id === me.id && 'bg-brand-50/40')}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.nombre} size="sm" />
                      <div>
                        <p className="font-medium text-slate-900">
                          {u.nombre} {u.id === me.id && <span className="text-xs font-normal text-brand-600">(sesión actual)</span>}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{u.cargo}</td>
                  <td className="px-5 py-3">
                    <Badge className={u.perfil === 'Personalizado' ? 'bg-violet-50 text-violet-800 ring-violet-200' : 'bg-brand-50 text-brand-800 ring-brand-200'}>{u.perfil}</Badge>
                  </td>
                  <td className="px-5 py-3">
                    <Badge className={u.activo ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-slate-200'}>{u.activo ? 'Activo' : 'Inactivo'}</Badge>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" disabled={!canManage} onClick={() => setEditing({ ...u, permissions: [...u.permissions] })} title="Editar">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!canDelete || u.id === me.id}
                        onClick={() => setToDelete(u)}
                        title={u.id === me.id ? 'No puede eliminar su propio usuario' : 'Eliminar'}
                        className="hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader
          icon={<ShieldCheck className="h-5 w-5" />}
          title="Matriz de permisos granulares"
          subtitle={canPerms ? 'Marque o desmarque para aplicar al instante. Los cambios se reflejan en tiempo real al cambiar de usuario.' : 'Solo lectura para su perfil.'}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50">
                <th className="sticky left-0 z-10 min-w-[260px] bg-slate-50 px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-slate-500">Permiso</th>
                {db.users.map((u) => (
                  <th key={u.id} className="min-w-[110px] px-3 py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Avatar name={u.nombre} size="sm" tone={u.id === me.id ? 'gold' : 'brand'} />
                      <span className="max-w-[110px] truncate text-[11px] font-medium text-slate-700">{u.nombre.split(' ').slice(0, 2).join(' ')}</span>
                      <span className="max-w-[110px] truncate text-[10px] font-normal text-slate-400">{u.perfil}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <Fragment key={g}>
                  <tr>
                    <td colSpan={db.users.length + 1} className="sticky left-0 bg-white px-5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                      {g}
                    </td>
                  </tr>
                  {PERMISSIONS.filter((p) => p.grupo === g).map((p) => (
                    <tr key={p.key} className="border-t border-slate-100 hover:bg-slate-50/60">
                      <td className="sticky left-0 z-10 bg-white px-5 py-2.5">
                        <p className="font-medium text-slate-800">{p.label}</p>
                        <p className="text-xs text-slate-500">
                          <code className="rounded bg-slate-100 px-1 text-[11px] text-slate-600">{p.key}</code> · {p.descripcion}
                        </p>
                      </td>
                      {db.users.map((u) => (
                        <td key={u.id} className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            className="h-4 w-4 cursor-pointer rounded border-slate-300 text-brand-700 focus:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-60"
                            checked={u.permissions.includes(p.key)}
                            disabled={!canPerms}
                            onChange={() => onToggle(u, p.key)}
                            aria-label={`${p.key} para ${u.nombre}`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Editar usuario' : 'Nuevo usuario'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button onClick={save}>Guardar</Button>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nombre completo" required className="sm:col-span-2">
              <Input value={editing.nombre} onChange={(e) => setEditing({ ...editing, nombre: e.target.value })} />
            </Field>
            <Field label="Cargo">
              <Input value={editing.cargo} onChange={(e) => setEditing({ ...editing, cargo: e.target.value })} placeholder="Ej: Profesor Jefe 3° Básico A" />
            </Field>
            <Field label="Correo institucional" required>
              <Input type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            </Field>
            <Field label="Perfil" hint={canPerms ? 'Al elegir un perfil se aplican sus permisos base.' : 'Requiere permiso permissions.manage para cambiarlo.'}>
              <Select
                value={editing.perfil}
                disabled={!canPerms || (editing.id === me.id)}
                onChange={(e) => {
                  const perfil = e.target.value as Perfil;
                  const tpl = templateFor(perfil);
                  setEditing({ ...editing, perfil, permissions: tpl ?? editing.permissions });
                }}
              >
                {PERFILES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={editing.activo ? '1' : '0'} disabled={editing.id === me.id} onChange={(e) => setEditing({ ...editing, activo: e.target.value === '1' })}>
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <p className="mb-2 text-xs font-medium text-slate-700">Permisos ({editing.permissions.length})</p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {PERMISSIONS.map((p) => (
                  <label key={p.key} className={cx('flex items-center gap-2 rounded-md px-2 py-1 text-xs', canPerms ? 'cursor-pointer hover:bg-slate-50' : 'opacity-70')}>
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-brand-700"
                      disabled={!canPerms || (editing.id === me.id && p.key === 'permissions.manage')}
                      checked={editing.permissions.includes(p.key)}
                      onChange={() =>
                        setEditing({
                          ...editing,
                          perfil: 'Personalizado',
                          permissions: editing.permissions.includes(p.key) ? editing.permissions.filter((x) => x !== p.key) : [...editing.permissions, p.key],
                        })
                      }
                    />
                    <code className="text-[11px] text-slate-700">{p.key}</code>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Eliminar usuario"
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (toDelete) {
                  deleteUser(toDelete.id);
                  notify(`Usuario ${toDelete.nombre} eliminado.`);
                }
                setToDelete(null);
              }}
            >
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          ¿Confirma que desea eliminar a <strong>{toDelete?.nombre}</strong>? Los tickets que reportó se conservan en el historial.
        </p>
      </Modal>
    </div>
  );
}
