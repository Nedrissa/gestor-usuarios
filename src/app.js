import { ROLES, STATUSES, DEPARTMENTS, createUser, editUser, deleteUser, restoreUser, queryUsers, summarize,
  serializeState, parseState, readState, saveState, demoState } from './users.js';

const $ = selector => document.querySelector(selector);
const paths = {
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3c3 0 4 3 4 6"/>',
  book: '<path d="M3 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H3zM12 7a3 3 0 0 1 3-3h6v15h-5a4 4 0 0 0-4 2"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/>',
  spark: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M9 8v8m6-8v8"/>',
  shield: '<path d="m12 2 8 3v7c0 5-8 10-8 10S4 17 4 12V5z"/><path d="m8 11 3 3 5-5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
  edit: '<path d="m16 3 5 5L9 20l-6 1 1-6zM13 6l5 5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>'
};
function icon(name) {
  const span = document.createElement('span');
  // Only developer-owned constant SVG paths are interpreted as HTML.
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
  return span;
}
document.querySelectorAll('[data-icon]').forEach(element => element.replaceChildren(icon(element.dataset.icon)));
function node(tag, className = '', value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}
const storage = { getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) };
const initial = readState(storage, demoState());
let state = initial.state;
let filters = { query: '', role: '', status: '', sort: 'name', page: 1 };
let editingId = null, selectedId = null, undoUser = null, toastTimer;
const fullDate = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
const shortDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const initials = name => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
const userDialog = $('#user-dialog'), profileDialog = $('#profile-dialog');

function notify(message, { error = false, undo = null } = {}) {
  clearTimeout(toastTimer);
  undoUser = undo;
  $('#toast-text').textContent = message;
  $('#toast').classList.toggle('error-toast', error);
  $('#undo').hidden = !undo;
  $('#toast').hidden = false;
  toastTimer = setTimeout(hideToast, undo ? 15000 : 6000);
}
function hideToast() { clearTimeout(toastTimer); $('#toast').hidden = true; undoUser = null; }
function warn(message) { $('#storage-warning').textContent = message; $('#storage-warning').hidden = !message; }
function persist(next) {
  state = next;
  const saved = saveState(storage, next);
  warn(saved ? '' : 'El navegador no ha permitido guardar los cambios. Exporta una copia antes de cerrar esta pestaña.');
  render(); return saved;
}
function roleBadge(role) { return node('span', `role-badge role-${role}`, ROLES[role]); }
function statusBadge(status) { return node('span', `status-badge status-${status}`, STATUSES[status]); }
function render() {
  const stats = summarize(state.users);
  for (const [selector, value] of [['#stat-total', stats.total], ['#stat-active', stats.active], ['#stat-inactive', stats.inactive], ['#stat-admins', stats.admins], ['#total-count', stats.total], ['#nav-count', stats.total]]) $(selector).textContent = value;
  const result = queryUsers(state.users, filters); filters.page = result.page;
  $('#results').textContent = `${result.total} de ${state.users.length} usuarios`;
  $('#page-number').textContent = `${result.page} / ${result.pages}`;
  $('#previous').disabled = result.page <= 1;
  $('#next').disabled = result.page >= result.pages;
  $('#empty').hidden = result.total > 0;
  $('.table-scroll').hidden = result.total === 0;
  const rows = result.users.map(user => {
    const row = node('tr');
    const personCell = node('td');
    const person = node('div', 'person');
    const avatar = node('span', `user-avatar avatar-${user.role}`, initials(user.name)); avatar.setAttribute('aria-hidden', 'true');
    const info = node('div');
    const name = node('button', 'person-name', user.name); name.type = 'button'; name.addEventListener('click', () => openProfile(user.id));
    info.append(name, node('div', 'person-email', user.email)); person.append(avatar, info); personCell.append(person);
    const role = node('td'); role.append(roleBadge(user.role));
    const status = node('td'); status.append(statusBadge(user.status));
    const actions = node('td'); const buttons = node('div', 'row-actions');
    const edit = node('button', 'action-button'); edit.type = 'button'; edit.setAttribute('aria-label', `Editar a ${user.name}`); edit.title = 'Editar usuario'; edit.append(icon('edit')); edit.addEventListener('click', () => openForm(user.id));
    const remove = node('button', 'action-button'); remove.type = 'button'; remove.setAttribute('aria-label', `Eliminar a ${user.name}`); remove.title = 'Eliminar usuario'; remove.append(icon('trash')); remove.addEventListener('click', () => requestDeletion(user));
    buttons.append(edit, remove); actions.append(buttons); row.append(personCell, role, status, actions); return row;
  });
  $('#user-rows').replaceChildren(...rows);
  $('#activity').replaceChildren(...state.activity.slice(-5).reverse().map(entry => {
    const item = node('li', '', entry.detail); const time = node('time', '', shortDate.format(new Date(entry.at))); time.dateTime = entry.at; item.append(time); return item;
  }));
  $('#no-activity').hidden = state.activity.length > 0;
}
function clearFilters() {
  filters = { query: '', role: '', status: '', sort: 'name', page: 1 };
  $('#search').value = ''; $('#role-filter').value = ''; $('#status-filter').value = ''; $('#sort').value = 'name'; render();
}
function openForm(id = null) {
  const user = id ? state.users.find(item => item.id === id) : null;
  if (id && !user) return notify('El usuario ya no está disponible.', { error: true });
  if (!id && state.users.length >= 500) return notify('Se ha alcanzado el límite de 500 usuarios.', { error: true });
  editingId = id;
  $('#user-form').reset(); $('#form-error').textContent = '';
  $('#user-dialog-title').textContent = id ? 'Editar usuario' : 'Añadir usuario';
  $('#save-user').textContent = id ? 'Guardar cambios' : 'Crear usuario';
  const data = user || { name: '', email: '', role: 'agente', status: 'activo', department: DEPARTMENTS[0] };
  for (const key of ['name', 'email', 'role', 'status', 'department']) $('#user-form').elements.namedItem(key).value = data[key];
  userDialog.showModal();
}
function openProfile(id) {
  const user = state.users.find(item => item.id === id);
  if (!user) return;
  selectedId = id;
  $('#profile-avatar').textContent = initials(user.name);
  $('#profile-name').textContent = user.name; $('#profile-email').textContent = user.email;
  const entries = [['Identificador', user.id], ['Departamento', user.department], ['Rol', ROLES[user.role]], ['Estado', STATUSES[user.status]], ['Alta', fullDate.format(new Date(user.createdAt))], ['Último cambio', fullDate.format(new Date(user.updatedAt))]];
  $('#profile-details').replaceChildren(...entries.map(([key, value]) => { const row = node('div'); row.append(node('dt', '', key), node('dd', '', value)); return row; }));
  profileDialog.showModal();
}
function confirmAction(title, message, acceptText = 'Confirmar') {
  return new Promise(resolve => {
    const dialog = $('#confirm-dialog');
    $('#confirm-title').textContent = title; $('#confirm-text').textContent = message; $('#accept-confirm').textContent = acceptText;
    function finish(answer) { dialog.close(); $('#accept-confirm').onclick = null; $('#cancel-confirm').onclick = null; dialog.oncancel = null; resolve(answer); }
    $('#accept-confirm').onclick = () => finish(true);
    $('#cancel-confirm').onclick = () => finish(false);
    dialog.oncancel = event => { event.preventDefault(); finish(false); };
    dialog.showModal(); $('#cancel-confirm').focus();
  });
}
async function requestDeletion(user) {
  if (!await confirmAction(`¿Eliminar a ${user.name}?`, 'Se eliminará este perfil del directorio. Después tendrás 15 segundos para deshacer la acción.', 'Eliminar usuario')) return;
  try {
    const result = deleteUser(state, user.id);
    const saved = persist(result.state);
    notify(saved ? `${user.name}: perfil eliminado.` : 'Perfil eliminado en esta pestaña. Exporta una copia para conservar los cambios.', { undo: result.deleted });
  } catch (error) { notify(error.message, { error: true }); }
}
for (const [value, label] of Object.entries(ROLES)) { $('#role').append(new Option(label, value)); $('#role-filter').append(new Option(label, value)); }
DEPARTMENTS.forEach(value => $('#department').append(new Option(value, value)));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$('#new-user').addEventListener('click', () => openForm());
$('#profile-edit').addEventListener('click', () => { profileDialog.close(); openForm(selectedId); });
$('#user-form').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const input = Object.fromEntries(new FormData(event.currentTarget));
    const editing = Boolean(editingId);
    const next = editing ? editUser(state, editingId, input) : createUser(state, input);
    if (next === state) { userDialog.close(); return notify('No hay cambios que guardar.'); }
    const saved = persist(next);
    if (!editing) { clearFilters(); filters.sort = 'recent'; $('#sort').value = 'recent'; render(); }
    userDialog.close(); notify(`${editing ? 'Perfil actualizado.' : 'Usuario añadido.'}${saved ? '' : ' Exporta una copia para conservar los cambios.'}`);
  } catch (error) { $('#form-error').textContent = error.message; }
});
$('#search').addEventListener('input', event => { filters.query = event.target.value; filters.page = 1; render(); });
for (const [selector, key] of [['#role-filter', 'role'], ['#status-filter', 'status'], ['#sort', 'sort']]) $(selector).addEventListener('change', event => { filters[key] = event.target.value; filters.page = 1; render(); });
$('#previous').addEventListener('click', () => { filters.page -= 1; render(); });
$('#next').addEventListener('click', () => { filters.page += 1; render(); });
$('#clear-filters').addEventListener('click', clearFilters);
$('#dismiss-toast').addEventListener('click', hideToast);
$('#undo').addEventListener('click', () => {
  if (!undoUser) return;
  try { const saved = persist(restoreUser(state, undoUser)); notify(saved ? 'Usuario restaurado.' : 'Usuario restaurado en esta pestaña. Exporta una copia.'); }
  catch (error) { notify(error.message, { error: true }); }
});
for (const selector of ['#open-help', '#demo-info']) $(selector).addEventListener('click', () => $('#help-dialog').showModal());
$('#export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([serializeState(state)], { type: 'application/json;charset=utf-8' }));
  const link = node('a'); link.href = url; link.download = `nexo-usuarios-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify('Copia JSON exportada.');
});
$('#import').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async event => {
  try {
    const file = event.target.files[0]; if (!file) return;
    if (file.size > 2_000_000) throw new Error('El archivo supera el límite de 2 MB.');
    const incoming = parseState(await file.text());
    if (!await confirmAction('¿Restaurar esta copia?', `Se sustituirán los ${state.users.length} perfiles y su actividad por ${incoming.users.length} perfiles de la copia. Exporta los datos actuales si quieres conservarlos.`, 'Restaurar copia')) return;
    const saved = persist(incoming); clearFilters();
    notify(saved ? 'Copia restaurada.' : 'Copia cargada en esta pestaña. El navegador no ha permitido guardarla.');
  } catch (error) { notify(error.message, { error: true }); }
  finally { event.target.value = ''; }
});
$('#reset').addEventListener('click', async () => {
  if (!await confirmAction('¿Restablecer la demo?', 'Se recuperarán los ocho perfiles de ejemplo y se vaciará su actividad. Exporta antes una copia si quieres conservar los cambios.', 'Restablecer demo')) return;
  const saved = persist(demoState()); clearFilters();
  notify(saved ? 'Demo restablecida.' : 'Demo restablecida en esta pestaña. No se ha podido guardar.');
});
warn(initial.warning); render();
