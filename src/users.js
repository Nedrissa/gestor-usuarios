export const ROLES = { administrador: 'Administrador', gestor: 'Gestor', agente: 'Agente', lector: 'Lector' };
export const STATUSES = { activo: 'Activo', inactivo: 'Inactivo' };
export const DEPARTMENTS = ['Atención al cliente', 'Soporte técnico', 'Administración', 'Operaciones'];
export const STORAGE_KEY = 'nexo-users:v1';
const MAX_USERS = 500;
const LOG_LIMIT = 100;
const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const validDate = date => typeof date === 'string' && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString() === date;
const validId = id => typeof id === 'string' && /^USR-[A-Z0-9-]{3,36}$/.test(id);

function text(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error(`${label}: escribe entre 1 y ${max} caracteres.`);
  return value.trim();
}
export function validateInput(input) {
  if (!input || typeof input !== 'object') throw new Error('Datos de usuario no válidos.');
  const name = text(input.name, 'Nombre', 80);
  const email = text(input.email, 'Correo electrónico', 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Introduce un correo electrónico válido.');
  if (!Object.hasOwn(ROLES, input.role)) throw new Error('Selecciona un rol válido.');
  if (!Object.hasOwn(STATUSES, input.status)) throw new Error('Selecciona un estado válido.');
  if (!DEPARTMENTS.includes(input.department)) throw new Error('Selecciona un departamento válido.');
  return { name, email, role: input.role, status: input.status, department: input.department };
}
function uniqueEmail(users, email, exceptId) {
  if (users.some(user => user.id !== exceptId && user.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('Ya existe un usuario con ese correo electrónico.');
  }
}
function ensureAdmin(users) {
  if (!users.some(user => user.role === 'administrador' && user.status === 'activo')) {
    throw new Error('Debe permanecer al menos un administrador activo.');
  }
}
function stamp(now, previous) {
  if (!validDate(now) || (previous && Date.parse(now) < Date.parse(previous))) throw new Error('Fecha de operación no válida.');
}
function record(state, users, action, detail, now) {
  stamp(now, state.activity.at(-1)?.at);
  return { users, activity: [...state.activity, { action, detail, at: now }].slice(-LOG_LIMIT) };
}
export function createUser(state, input, { id = `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, now = new Date().toISOString() } = {}) {
  if (state.users.length >= MAX_USERS) throw new Error('La demo admite un máximo de 500 usuarios.');
  const data = validateInput(input);
  uniqueEmail(state.users, data.email);
  if (!validId(id) || state.users.some(user => user.id === id)) throw new Error('Identificador de usuario no válido o repetido.');
  stamp(now);
  const user = { ...data, id, createdAt: now, updatedAt: now };
  const users = [user, ...state.users];
  ensureAdmin(users);
  return record(state, users, 'alta', `Se ha añadido a ${user.name}.`, now);
}
export function editUser(state, id, input, now = new Date().toISOString()) {
  const previous = state.users.find(user => user.id === id);
  if (!previous) throw new Error('El usuario ya no está disponible.');
  const data = validateInput(input);
  uniqueEmail(state.users, data.email, id);
  stamp(now, previous.updatedAt);
  const changed = Object.keys(data).filter(key => data[key] !== previous[key]);
  if (!changed.length) return state;
  const users = state.users.map(user => user.id === id ? { ...user, ...data, updatedAt: now } : user);
  ensureAdmin(users);
  const labels = { name: 'nombre', email: 'correo', role: 'rol', status: 'estado', department: 'departamento' };
  return record(state, users, 'edicion', `Se ha actualizado a ${data.name}: ${changed.map(key => labels[key]).join(', ')}.`, now);
}
export function deleteUser(state, id, now = new Date().toISOString()) {
  const user = state.users.find(item => item.id === id);
  if (!user) throw new Error('El usuario ya no está disponible.');
  stamp(now, user.updatedAt);
  const users = state.users.filter(item => item.id !== id);
  ensureAdmin(users);
  return { state: record(state, users, 'baja', `Se ha eliminado a ${user.name}.`, now), deleted: user };
}
export function restoreUser(state, user, now = new Date().toISOString()) {
  if (!user || !validId(user.id)) throw new Error('No se puede restaurar este usuario.');
  if (state.users.length >= MAX_USERS) throw new Error('Se ha alcanzado el límite de usuarios.');
  const data = validateInput(user);
  uniqueEmail(state.users, data.email);
  if (state.users.some(item => item.id === user.id)) throw new Error('Ese identificador ya existe.');
  if (!validDate(user.createdAt) || !validDate(user.updatedAt) || Date.parse(user.updatedAt) < Date.parse(user.createdAt)) throw new Error('Fechas del perfil no válidas.');
  stamp(now, user.updatedAt);
  const restored = { ...data, id: user.id, createdAt: user.createdAt, updatedAt: now };
  return record(state, [restored, ...state.users], 'restauracion', `Se ha restaurado a ${user.name}.`, now);
}
export function queryUsers(users, { query = '', role = '', status = '', sort = 'name', page = 1, pageSize = 6 } = {}) {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) throw new Error('Tamaño de página no válido.');
  const term = normalize(query.trim());
  const filtered = users.filter(user => (!role || user.role === role) && (!status || user.status === status)
    && (!term || normalize(`${user.name} ${user.email} ${user.id} ${user.department}`).includes(term)))
    .sort((a, b) => sort === 'recent' ? Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.name.localeCompare(b.name, 'es') : a.name.localeCompare(b.name, 'es'));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Number.isInteger(page) ? Math.min(Math.max(1, page), pages) : 1;
  return { users: filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize), total: filtered.length, page: currentPage, pages };
}
export function summarize(users) {
  return { total: users.length, active: users.filter(u => u.status === 'activo').length,
    inactive: users.filter(u => u.status === 'inactivo').length,
    admins: users.filter(u => u.role === 'administrador' && u.status === 'activo').length };
}
export function serializeState(state) { return JSON.stringify({ version: 1, ...state }, null, 2); }
export function parseState(raw) {
  if (typeof raw !== 'string' || raw.length > 2_000_000) throw new Error('La copia supera el límite de 2 MB.');
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error('El archivo no contiene un JSON válido.'); }
  if (data?.version !== 1 || !Array.isArray(data.users) || data.users.length > MAX_USERS || !Array.isArray(data.activity) || data.activity.length > LOG_LIMIT) {
    throw new Error('Formato de copia no compatible.');
  }
  const ids = new Set(), emails = new Set();
  const users = data.users.map(user => {
    const clean = validateInput(user);
    if (!validId(user.id) || ids.has(user.id) || emails.has(clean.email)) throw new Error('La copia contiene identificadores o correos repetidos o no válidos.');
    ids.add(user.id); emails.add(clean.email);
    if (!validDate(user.createdAt) || !validDate(user.updatedAt) || Date.parse(user.updatedAt) < Date.parse(user.createdAt)) throw new Error('Fechas de usuario no válidas.');
    return { ...clean, id: user.id, createdAt: user.createdAt, updatedAt: user.updatedAt };
  });
  ensureAdmin(users);
  let previous = -Infinity;
  const activity = data.activity.map(entry => {
    if (!entry || !['alta', 'edicion', 'baja', 'restauracion'].includes(entry.action) || !validDate(entry.at) || Date.parse(entry.at) < previous) throw new Error('Registro de actividad no válido.');
    previous = Date.parse(entry.at);
    return { action: entry.action, detail: text(entry.detail, 'Detalle de actividad', 300), at: entry.at };
  });
  return { users, activity };
}
export function readState(storage, fallback) {
  try { const raw = storage.getItem(STORAGE_KEY); return { state: raw === null ? fallback : parseState(raw), warning: '' }; }
  catch { return { state: fallback, warning: 'No se han podido recuperar los datos guardados. Se muestran ejemplos; exporta tu trabajo antes de cerrar.' }; }
}
export function saveState(storage, state) {
  try { storage.setItem(STORAGE_KEY, serializeState(state)); return true; } catch { return false; }
}
export function demoState(reference = new Date()) {
  const examples = [
    ['USR-1001', 'Alicia Moreno', 'alicia', 'administrador', 'activo', 'Administración', 14],
    ['USR-1002', 'Marcos Ruiz', 'marcos', 'agente', 'activo', 'Atención al cliente', 12],
    ['USR-1003', 'Elena Vega', 'elena', 'lector', 'activo', 'Operaciones', 10],
    ['USR-1004', 'Pablo León', 'pablo', 'gestor', 'inactivo', 'Soporte técnico', 8],
    ['USR-1005', 'Clara Martín', 'clara', 'administrador', 'activo', 'Soporte técnico', 6],
    ['USR-1006', 'Noelia Santos', 'noelia', 'agente', 'activo', 'Atención al cliente', 4],
    ['USR-1007', 'Daniel Torres', 'daniel', 'lector', 'inactivo', 'Administración', 2],
    ['USR-1008', 'Lucía Ramos', 'lucia', 'gestor', 'activo', 'Operaciones', 1]
  ];
  const users = examples.map(([id, name, local, role, status, department, days]) => {
    const at = new Date(reference.getTime() - days * 86400000).toISOString();
    return { id, name, email: `${local}@example.invalid`, role, status, department, createdAt: at, updatedAt: at };
  });
  return { users, activity: [] };
}
