export type Rol = 'Afectado/a' | 'Involucrado/a' | 'Testigo';
export const ROLES: Rol[] = ['Afectado/a', 'Involucrado/a', 'Testigo'];

export type AdultTipo = 'Docente' | 'Asistente de la Educación' | 'Directivo' | 'Apoderado/a' | 'Otro personal';
export const ADULT_TIPOS: AdultTipo[] = ['Docente', 'Asistente de la Educación', 'Directivo', 'Apoderado/a', 'Otro personal'];

export type Estado = 'Abierto' | 'En seguimiento' | 'Derivado' | 'Cerrado';
export const ESTADOS: Estado[] = ['Abierto', 'En seguimiento', 'Derivado', 'Cerrado'];

export type Prioridad = 'Baja' | 'Media' | 'Alta' | 'Crítica';
export const PRIORIDADES: Prioridad[] = ['Baja', 'Media', 'Alta', 'Crítica'];

export type InterviewTipo = 'Alumno' | 'Apoderado' | 'Docente';
export const INTERVIEW_TIPOS: InterviewTipo[] = ['Alumno', 'Apoderado', 'Docente'];

export type RespuestaTipo = 'Visto bueno' | 'Revisar en conjunto' | 'Observación';
export const RESPUESTA_TIPOS: RespuestaTipo[] = ['Visto bueno', 'Revisar en conjunto', 'Observación'];

export type Permission =
  | 'dashboard.view'
  | 'tickets.create'
  | 'tickets.view_own'
  | 'tickets.view_all'
  | 'tickets.manage'
  | 'interviews.manage'
  | 'convivencia.dictamen'
  | 'directiva.intervene'
  | 'students.view'
  | 'students.promote'
  | 'users.view'
  | 'users.manage'
  | 'users.delete'
  | 'permissions.manage';

export type Perfil = 'Directora' | 'Encargada de Convivencia' | 'Inspector General' | 'Inspector / Informante' | 'Personalizado';

export interface CourseYear {
  year: number;
  courseIndex: number;
  situacion: 'Matriculado/a' | 'Promovido/a' | 'Repitente' | 'Egresado/a';
}

export interface Student {
  id: string;
  rut: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento: string;
  history: CourseYear[];
  egresado: boolean;
}

export interface Adult {
  id: string;
  nombre: string;
  tipo: AdultTipo;
  rut?: string;
  telefono?: string;
  detalle?: string;
  linkedStudentId?: string;
}

export interface TicketStudent {
  studentId: string;
  rol: Rol;
  /** Curso histórico al momento del incidente, ej. "6° Básico A - 2025" */
  courseLabel: string;
}

export interface TicketAdult {
  adultId: string;
  rol: Rol;
}

/** Dictamen emitido por el/la Encargado/a de Convivencia Escolar. */
export interface Dictamen {
  id: string;
  conclusion: string;
  medidas: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  authorCargo: string;
}

/** Nota de Dirección sobre un dictamen de Convivencia (no modifica el dictamen). */
export interface Intervention {
  id: string;
  dictamenId: string;
  tipo: RespuestaTipo;
  text: string;
  /** Para 'Revisar en conjunto': cuándo y quién marcó la revisión como realizada. */
  resueltaAt?: string;
  resueltaPor?: string;
  /** Acuerdo alcanzado en la revisión conjunta. */
  acuerdo?: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  authorCargo: string;
}

export interface Interview {
  id: string;
  tipo: InterviewTipo;
  entrevistado: string;
  fecha: string;
  responsableId: string;
  responsableName: string;
  motivo: string;
  resumen: string;
  acuerdos: string;
  /** Rol de la persona entrevistada en el caso (si participa). */
  rolEnCaso?: Rol;
  /** Cómo cambió su participación a raíz de la entrevista. */
  cambio?: 'nuevo' | 'rol';
  rolAnterior?: Rol;
}

export interface ActivityEntry {
  id: string;
  at: string;
  userName: string;
  text: string;
}

export interface Ticket {
  id: string;
  /** Número correlativo único del caso. */
  numero: number;
  /** Cómo se cerró el caso, cuando no es un cierre normal. */
  cierre?: { tipo: 'Revisión conjunta'; at: string; por: string };
  titulo: string;
  categoria: string;
  descripcion: string;
  lugar: string;
  prioridad: Prioridad;
  estado: Estado;
  fechaIncidente: string;
  createdAt: string;
  createdById: string;
  createdByName: string;
  courseIndex: number;
  year: number;
  students: TicketStudent[];
  adults: TicketAdult[];
  dictamenes: Dictamen[];
  interventions: Intervention[];
  interviews: Interview[];
  activity: ActivityEntry[];
}

export interface User {
  id: string;
  nombre: string;
  cargo: string;
  email: string;
  perfil: Perfil;
  permissions: Permission[];
  activo: boolean;
}

export interface DB {
  version: number;
  students: Student[];
  adults: Adult[];
  tickets: Ticket[];
  users: User[];
  currentUserId: string;
}
