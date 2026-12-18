import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInput, createUser, editUser, deleteUser, restoreUser, queryUsers, summarize,
  parseState, serializeState, readState, saveState, demoState, STORAGE_KEY } from '../src/users.js';

const now = '2026-12-18T10:00:00.000Z';
const later = '2026-12-18T11:00:00.000Z';
const data = { name: ' Laura García ', email: ' LAURA@EXAMPLE.INVALID ', role: 'agente', status: 'activo', department: 'Soporte técnico' };
const fixture = () => demoState(new Date(now));
const singleAdmin = () => ({ ...fixture(), users: fixture().users.filter(user => user.role !== 'administrador' || user.id === 'USR-1001') });

test('normaliza nombre y correo y valida los campos', () => {
  assert.deepEqual(validateInput(data), { ...data, name: 'Laura García', email: 'laura@example.invalid' });
  for (const patch of [{ name: ' ' }, { name: 'a'.repeat(81) }, { email: 'sin-arroba' }, { email: 'a b@example.invalid' }, { role: 'root' }, { role: 'toString' }, { status: 'pendiente' }, { department: 'Otro' }]) {
    assert.throws(() => validateInput({ ...data, ...patch }));
  }
  assert.throws(() => validateInput(null));
});
test('crea un usuario y registra el alta sin modificar el original', () => {
  const original = fixture();
  const next = createUser(original, data, { id: 'USR-TEST', now });
  assert.equal(next.users.length, 9); assert.equal(original.users.length, 8);
  assert.equal(next.users[0].email, 'laura@example.invalid');
  assert.equal(next.activity[0].action, 'alta');
  assert.equal(next.users[0].createdAt, now);
});
test('rechaza correo duplicado incluso con espacios o mayúsculas', () => {
  assert.throws(() => createUser(fixture(), { ...data, email: ' ALICIA@EXAMPLE.INVALID ' }, { id: 'USR-TEST', now }), /Ya existe/);
});
test('edita su propio correo, conserva el alta y registra campos modificados', () => {
  const original = fixture(), user = original.users[0];
  const next = editUser(original, user.id, { ...user, name: 'Alicia de ejemplo' }, now);
  assert.equal(next.users[0].name, 'Alicia de ejemplo');
  assert.equal(next.users[0].createdAt, user.createdAt);
  assert.equal(next.activity.at(-1).detail, 'Se ha actualizado a Alicia de ejemplo: nombre.');
  assert.equal(original.users[0].name, 'Alicia Moreno');
});
test('editar con el correo de otra persona falla sin alterar el estado', () => {
  const original = fixture();
  assert.throws(() => editUser(original, original.users[0].id, { ...original.users[0], email: original.users[1].email }, now), /Ya existe/);
  assert.equal(original.activity.length, 0);
});
test('guardar sin cambios no añade actividad', () => {
  const original = fixture(); assert.equal(editUser(original, original.users[0].id, original.users[0], now), original);
});
test('no se puede eliminar, desactivar ni degradar al último administrador activo', () => {
  const original = singleAdmin(), admin = original.users.find(user => user.id === 'USR-1001');
  assert.throws(() => deleteUser(original, admin.id, now), /administrador activo/);
  assert.throws(() => editUser(original, admin.id, { ...admin, status: 'inactivo' }, now), /administrador activo/);
  assert.throws(() => editUser(original, admin.id, { ...admin, role: 'lector' }, now), /administrador activo/);
});
test('un administrador inactivo no sustituye al último activo', () => {
  const original = fixture(); original.users.find(u => u.id === 'USR-1005').status = 'inactivo';
  assert.throws(() => deleteUser(original, 'USR-1001', now), /administrador activo/);
});
test('se permite dar de baja a un administrador si permanece otro activo', () => {
  const result = deleteUser(fixture(), 'USR-1001', now);
  assert.equal(result.state.users.length, 7); assert.equal(result.deleted.id, 'USR-1001');
  assert.equal(summarize(result.state.users).admins, 1);
});
test('deshacer restaura solo el perfil eliminado y conserva cambios intermedios', () => {
  const removed = deleteUser(fixture(), 'USR-1002', now);
  const changed = createUser(removed.state, data, { id: 'USR-TEST', now: later });
  const restored = restoreUser(changed, removed.deleted, later);
  assert.equal(restored.users.length, 9);
  assert.ok(restored.users.some(u => u.id === 'USR-TEST'));
  assert.ok(restored.users.some(u => u.id === 'USR-1002'));
  assert.equal(restored.activity.at(-1).action, 'restauracion');
});
test('restaurar no sobrescribe un ID o correo que ya exista', () => {
  const original = fixture();
  assert.throws(() => restoreUser(original, original.users[0], now));
  const removed = deleteUser(original, 'USR-1002', now);
  const changed = createUser(removed.state, { ...data, email: removed.deleted.email }, { id: 'USR-TEST', now: later });
  assert.throws(() => restoreUser(changed, removed.deleted, later), /Ya existe/);
  assert.equal(changed.users.find(u => u.id === 'USR-TEST').name, 'Laura García');
});
test('búsqueda sin tildes y filtros combinados', () => {
  const users = fixture().users;
  assert.equal(queryUsers(users, { query: 'LUCIA', role: 'gestor', status: 'activo' }).users[0].name, 'Lucía Ramos');
  assert.equal(queryUsers(users, { query: 'administracion' }).total, 2);
  assert.equal(queryUsers(users, { role: 'lector', status: 'activo' }).total, 1);
  assert.equal(queryUsers(users, { query: 'zzinexistente' }).total, 0);
});
test('paginación acotada y ordenación sin mutar el origen', () => {
  const users = fixture().users, original = users.map(u => u.id);
  assert.equal(queryUsers(users).users.length, 6);
  assert.equal(queryUsers(users, { page: 2 }).users.length, 2);
  assert.equal(queryUsers(users, { page: 99 }).page, 2);
  assert.equal(queryUsers(users, { page: -1 }).page, 1);
  assert.equal(queryUsers(users, { query: 'nadie', page: 99 }).pages, 1);
  assert.equal(queryUsers(users, { sort: 'recent' }).users[0].id, 'USR-1008');
  assert.deepEqual(users.map(u => u.id), original);
  assert.throws(() => queryUsers(users, { pageSize: 0 }));
});
test('indicadores globales de los ocho ejemplos', () => {
  assert.deepEqual(summarize(fixture().users), { total: 8, active: 6, inactive: 2, admins: 2 });
});
test('exportación e importación conservan los datos y eliminan propiedades ajenas', () => {
  const original = createUser(fixture(), data, { id: 'USR-TEST', now });
  const raw = JSON.parse(serializeState(original)); raw.users[0].unexpected = 'no importar';
  assert.deepEqual(parseState(JSON.stringify(raw)), original);
});
test('copia inválida o duplicada se rechaza antes de modificar el estado', () => {
  const original = fixture(), user = original.users[0];
  const invalid = [ {}, { version: 2, ...original }, { version: 1, users: [user, user], activity: [] },
    { version: 1, users: [{ ...user, role: 'lector' }], activity: [] },
    { version: 1, users: [{ ...user, updatedAt: '2020-01-01T00:00:00.000Z' }], activity: [] },
    { version: 1, ...original, activity: [{ action: 'falso', detail: 'x', at: now }] } ];
  for (const value of invalid) assert.throws(() => parseState(JSON.stringify(value)));
  assert.throws(() => parseState('{ roto'));
  assert.throws(() => parseState('x'.repeat(2_000_001)));
  assert.equal(original.users.length, 8);
});
test('el texto HTML se conserva como texto de datos, no se transforma', () => {
  const name = '<script>alert(1)</script>';
  const next = createUser(fixture(), { ...data, name }, { id: 'USR-XSS', now });
  assert.equal(parseState(serializeState(next)).users[0].name, name);
});
test('el registro de actividad se limita a cien eventos', () => {
  let state = fixture();
  for (let i = 0; i < 105; i++) state = editUser(state, 'USR-1002', { ...state.users.find(u => u.id === 'USR-1002'), name: `Ejemplo ${i}` }, now);
  assert.equal(state.activity.length, 100);
});
test('rechaza IDs, fechas y usuarios inexistentes', () => {
  assert.throws(() => createUser(fixture(), data, { id: 'invalid', now }));
  assert.throws(() => createUser(fixture(), data, { id: 'USR-1001', now }));
  assert.throws(() => editUser(fixture(), 'USR-NOEXISTE', data, now));
  assert.throws(() => deleteUser(fixture(), 'USR-NOEXISTE', now));
  assert.throws(() => editUser(fixture(), 'USR-1002', data, '2000-01-01T00:00:00.000Z'));
});
test('el límite de perfiles impide nuevas altas e importaciones excesivas', () => {
  const state = fixture();
  state.users = Array.from({ length: 500 }, (_, i) => ({ ...state.users[0], id: `USR-${i + 1000}`, email: `demo${i}@example.invalid` }));
  assert.throws(() => createUser(state, data, { id: 'USR-TEST', now }), /500 usuarios/);
  state.users.push({ ...state.users[0], id: 'USR-EXTRA', email: 'extra@example.invalid' });
  assert.throws(() => parseState(serializeState(state)));
});
test('datos corruptos y almacenamiento bloqueado producen un aviso recuperable', () => {
  const fallback = fixture();
  assert.ok(readState({ getItem: () => 'roto' }, fallback).warning);
  assert.equal(readState({ getItem() { throw new Error(); } }, fallback).state, fallback);
  assert.equal(saveState({ setItem() { throw new Error(); } }, fallback), false);
});
test('la persistencia permite recuperar el estado tras una segunda lectura', () => {
  const memory = new Map(), storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const state = createUser(fixture(), data, { id: 'USR-TEST', now });
  assert.equal(saveState(storage, state), true);
  assert.ok(memory.has(STORAGE_KEY));
  assert.deepEqual(readState(storage, fixture()).state, state);
});
