/* الواجهة العامة وقسم الغرف والطوابق: مخطط الفندق، النماذج، الشريط الأيسر، أنواع الغرف، التنقل */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- الأيقونات ---------- */
const ICONS = {
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  download: '<path d="M12 4v11M8 11l4 4 4-4M4 20h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  edit: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="M13 20h7"/>',
  trash: '<path d="M4 6h16M9 6V4h6v2M18 6l-1 14H7L6 6M10 11v5M14 11v5"/>',
  lift: '<path d="M8 10l4-4 4 4M8 14l4 4 4-4"/>',
  exit: '<path d="M13 4H5v16h8M10 12h11M18 9l3 3-3 3"/>',
  warn: '<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>',
  building: '<path d="M5 21V4h14v17M3 21h18M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-4h4v4"/>',
  tag: '<path d="M20 13l-7 7-9-9V4h7z"/><circle cx="8" cy="8" r="1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="1"/><path d="M3 10h18M15 15h3"/>',
  bed: '<path d="M3 19V7M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11.5" r="1.5"/>',
  utensils: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 14v7M17 14V3c-2 1-3 4-3 7v4z"/>',
  dumbbell: '<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
  clip: '<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L14.500 7"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  users: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.100.9 3.500 2.900 3.500 5.500"/>',
  box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

/* ---------- الحالة والدوال المساعدة ---------- */
const state = { view: 'plan', selected: null, filter: null, query: '' };

// الوقت داخل المعرّف يمنع تكراره مع عناصر محفوظة من مرة سابقة.
let idCounter = 0;
const newId = prefix => `${prefix}-${Date.now().toString(36)}-${++idCounter}`;

const floorById = id => db.floors.find(f => f.id === id);
const roomById = id => db.rooms.find(r => r.id === id);
const typeById = id => db.roomTypes.find(t => t.id === id);
const byName = (a, b) => a.name.localeCompare(b.name, 'ar', { numeric: true });
const roomsOf = floorId => db.rooms.filter(r => r.floorId === floorId).sort(byName);
const roomFloors = () => db.floors.filter(f => f.type === 'rooms').sort((a, b) => a.number - b.number);
const priceOf = room => room.price ?? typeById(room.typeId).price;
const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

const floorName = n => n === 0 ? 'الطابق الأرضي' : n < 0 ? `القبو ${-n}` : `الطابق ${n}`;
const floorTypeName = f => f.type === 'other' ? f.customType : FLOOR_TYPES[f.type].label;

const money = value => `<bdi>${value.toLocaleString('en-US')}${CURRENCY ? ' ' + esc(CURRENCY) : ''}</bdi>`;

function roomsCount(n) {
  if (n === 0) return 'لا توجد غرف';
  if (n === 1) return 'غرفة واحدة';
  if (n === 2) return 'غرفتان';
  return n <= 10 ? `${n} غرف` : `${n} غرفة`;
}

function guestsText(n) {
  if (n === 1) return 'نزيل واحد';
  if (n === 2) return 'نزيلان';
  return n <= 10 ? `${n} نزلاء` : `${n} نزيلًا`;
}

// سبب منع حذف الغرفة، أو نص فارغ إذا كان الحذف مسموحًا.
function deleteBlock(room) {
  if (statusOf(room) === 'occupied') return 'لا يمكن حذف الغرفة لأن فيها مستأجرًا الآن.';
  if (currentRental(room.id)) return 'لا يمكن حذف الغرفة لأنها محجوزة.';
  if (upcomingRentals(room.id).length) return 'لا يمكن حذف الغرفة لأن لها حجزًا قادمًا.';
  return '';
}

// تُستدعى بعد كل إضافة أو تعديل أو حذف: تحفظ على الجهاز ثم تعيد الرسم.
function commit() {
  $('#saveWarn').hidden = writeStore();
  render();
}

function resetData() {
  ask({
    title: 'استرجاع البيانات التجريبية؟', text: 'سيُحذف كل ما أضفته أو عدلته أو أرفقته على هذا الجهاز، ولا يمكن التراجع.', yes: 'حذف واسترجاع',
    action() {
      clearStore();
      cleanFiles();
      state.selected = null;
      clearFilters();
      render();
      toast('تم استرجاع البيانات التجريبية.');
    },
  });
}

/* ---------- الرسم ---------- */
function render() {
  const key = document.activeElement?.dataset?.key;

  const renting = state.view === 'rentals';
  document.body.dataset.view = state.view;
  document.title = `${state.view === 'rental-form' ? $('#rentalTitle').textContent : VIEWS[state.view].title} | إدارة الفندق`;
  $$('[data-views]').forEach(el => { el.hidden = !el.dataset.views.split(' ').includes(state.view); });
  $$('[data-nav]').forEach(a => a.dataset.nav === VIEWS[state.view].nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));

  // مخطط الفندق ومخطط الإيجارات لهما نفس الشكل، ويختلفان في العنوان والأزرار ومحتوى البطاقات
  $('#planTitle').textContent = VIEWS[renting ? 'rentals' : 'plan'].title;
  $('#planPath').textContent = renting ? 'النزلاء والإيجارات / مخطط الإيجارات' : 'الغرف والطوابق / مخطط الفندق';
  $('#searchInput').placeholder = renting ? 'ابحث بالغرفة أو المستأجر' : 'ابحث باسم الغرفة';
  $('#searchInput').setAttribute('aria-label', $('#searchInput').placeholder);

  const canAddRoom = roomFloors().length > 0;
  $('#addRoomBtn').disabled = !canAddRoom;
  $('#addRoomHint').hidden = renting || canAddRoom || db.floors.length === 0;
  $('#resetBtn').hidden = !hasSavedData;

  renderStats();
  renderBuilding();
  renderStrip();
  renderTypes();

  // إعادة التركيز على نفس العنصر بعد إعادة الرسم
  if (key) ($(`[data-key="${CSS.escape(key)}"]`) || $('#strip h2'))?.focus({ preventScroll: true });
}

function renderStats() {
  $('#stats').innerHTML = Object.entries(STATUSES).map(([id, s]) => {
    const count = db.rooms.filter(r => statusOf(r) === id).length;
    return `<button type="button" class="stat is-${id}" data-action="filter" data-id="${id}" data-key="stat-${id}" aria-pressed="${state.filter === id}">
      <b>${count}</b><span>${s.label}</span><i></i></button>`;
  }).join('');
}

const tenantName = room => { const r = currentRental(room.id); return r ? customerById(r.customerId).name : ''; };
const found = room => room.name.toLowerCase().includes(state.query) ||
  (state.view === 'rentals' && tenantName(room).toLowerCase().includes(state.query));
const matches = room => (!state.filter || statusOf(room) === state.filter) && (!state.query || found(room));

function renderBuilding() {
  const box = $('#building');
  if (!db.floors.length) {
    box.innerHTML = `<div class="empty">${icon('building')}<h2>لا توجد طوابق بعد</h2><p>ابدأ بإضافة طابق، ثم أضف الغرف داخله.</p>
      <button class="btn btn-primary" type="button" data-action="add-floor" data-key="add-first-floor">${icon('plus')}أضف أول طابق</button></div>`;
    return;
  }

  const floors = [...db.floors].sort((a, b) => b.number - a.number);
  const hasBasement = floors.some(f => f.number < 0);
  const lowestAboveGround = floors.filter(f => f.number >= 0).pop();

  box.innerHTML = `<div class="building">${floors.map(f => {
    const cls = f.number < 0 ? 'below' : hasBasement && f === lowestAboveGround ? 'ground' : '';
    return `<section class="floor ${cls}" id="floor-${f.id}" aria-label="${floorName(f.number)}">
      <div class="floor-label">
        <div class="floor-top">
          <h2>${floorName(f.number)}</h2>
          <div class="floor-tools" ${state.view === 'rentals' ? 'hidden' : ''}>
            <button class="icon-btn" type="button" data-action="edit-floor" data-id="${f.id}" data-key="edit-${f.id}" aria-label="تعديل ${floorName(f.number)}" title="تعديل الطابق">${icon('edit')}</button>
            <button class="icon-btn" type="button" data-action="delete-floor" data-id="${f.id}" data-key="delete-${f.id}" aria-label="حذف ${floorName(f.number)}" title="حذف الطابق">${icon('trash')}</button>
          </div>
        </div>
        <p>${f.type === 'rooms' ? roomsCount(roomsOf(f.id).length) : esc(floorTypeName(f))}</p>
        <p class="exit ${f.exit ? '' : 'none'}">${icon(f.exit ? 'exit' : 'warn')}${f.exit ? 'مخرج طوارئ' : 'بدون مخرج طوارئ'}</p>
      </div>
      <div class="shaft ${f.elevator ? 'served' : ''}" title="${f.elevator ? 'المصعد يصل إلى هذا الطابق' : 'المصعد لا يصل إلى هذا الطابق'}">
        ${f.elevator ? icon('lift') : ''}<span class="sr">${f.elevator ? 'المصعد يصل إلى هذا الطابق' : 'المصعد لا يصل إلى هذا الطابق'}</span>
      </div>
      <div class="floor-body">${f.type === 'rooms' ? floorRooms(f) : `<div class="facility">${icon(FLOOR_TYPES[f.type].icon)}${esc(floorTypeName(f))}</div>`}</div>
    </section>`;
  }).join('')}</div>
  <div class="legend">
    <span><i class="shaft served">${icon('lift')}</i>المصعد يصل إلى الطابق</span>
    <span><i class="shaft"></i>المصعد لا يصل</span>
  </div>`;
}

function floorRooms(floor) {
  const rooms = roomsOf(floor.id);
  const renting = state.view === 'rentals';
  if (!rooms.length) {
    return `<div class="floor-empty">لا توجد غرف في هذا الطابق.
      ${renting ? '' : `<button class="btn btn-soft" type="button" data-action="add-room" data-floor="${floor.id}" data-key="add-in-${floor.id}">${icon('plus')}إضافة غرفة</button>`}</div>`;
  }
  return rooms.map(r => {
    const status = statusOf(r);
    return `<button type="button" class="room is-${status} ${matches(r) ? '' : 'dim'}" id="room-${r.id}" data-action="select-room" data-id="${r.id}" data-key="room-${r.id}" aria-pressed="${state.selected === r.id}">
      <b><bdi>${esc(r.name)}</bdi></b><span>${esc(renting ? rentalLine(r) : typeById(r.typeId).name)}</span><span class="state">${STATUSES[status].label}</span></button>`;
  }).join('') + (renting ? '' : `<button type="button" class="add-tile" data-action="add-room" data-floor="${floor.id}" data-key="add-in-${floor.id}">${icon('plus')}إضافة غرفة</button>`);
}

// السطر الثاني في بطاقة مخطط الإيجارات: اسم المستأجر، أو أقرب حجز قادم، أو نوع الغرفة.
function rentalLine(room) {
  const next = upcomingRentals(room.id)[0];
  return tenantName(room) || (next ? `حجز ${showDate(next.from)}` : typeById(room.typeId).name);
}

function renderStrip() {
  const strip = $('#strip');
  const room = roomById(state.selected);
  strip.classList.toggle('open', !!room);

  if (!room) {
    strip.innerHTML = `<div class="strip-empty">${icon('bed')}<p>${state.view === 'rentals' ? 'اختر غرفة مستأجرة لعرض تفاصيلها، أو غرفة فاضية لإضافة إيجار.' : 'اختر غرفة من المخطط لعرض تفاصيلها.'}</p></div>`;
    return;
  }
  if (state.view === 'rentals') { strip.innerHTML = rentalStrip(room); return; }

  const type = typeById(room.typeId);
  const floor = floorById(room.floorId);
  const statusId = statusOf(room), status = STATUSES[statusId];
  const current = currentRental(room.id);
  const blocked = deleteBlock(room);
  const block = (title, body) => `<div class="strip-block"><h3>${title}</h3>${body}</div>`;

  strip.innerHTML = `
    <div class="strip-head">
      <h2 tabindex="-1">غرفة <bdi>${esc(room.name)}</bdi></h2>
      <button class="icon-btn" type="button" data-action="close-strip" aria-label="إغلاق تفاصيل الغرفة">${icon('close')}</button>
    </div>
    <dl class="facts">
      <div><dt>الحالة</dt><dd><span class="badge is-${statusId}">${status.label}</span></dd></div>
      <div><dt>النوع</dt><dd>${esc(type.name)}</dd></div>
      <div><dt>الطابق</dt><dd>${floorName(floor.number)}</dd></div>
      <div><dt>السعر</dt><dd>${money(priceOf(room))}${room.price === null ? '' : `<small>معدّل. سعر النوع: ${money(type.price)}</small>`}</dd></div>
      <div><dt>الحد الأقصى للنزلاء</dt><dd>${room.maxGuests}</dd></div>
      <div><dt>الميزة</dt><dd>${room.feature ? esc(room.feature) : '—'}</dd></div>
    </dl>
    ${current ? block(statusId === 'occupied' ? 'المستأجر الحالي' : 'صاحب الحجز', `<p>${esc(tenantName(room))}</p><p>${period(current)}</p>`) : ''}
    ${upcomingRentals(room.id).map(r => block('حجز قادم', `<p>${esc(customerById(r.customerId).name)}</p><p>${period(r)}</p>`)).join('')}
    ${room.reason ? block(room.status === 'out' ? 'سبب الخروج من الخدمة' : 'سبب الصيانة', `<p>${esc(room.reason)}</p>`) : ''}
    <div class="strip-section">
      ${status.manual.length
        ? `<h3>تغيير الحالة إلى</h3><div class="row">${status.manual.map(s => `<button class="btn btn-plain is-${s}" type="button" data-action="set-status" data-id="${s}"><i class="dot"></i>${STATUSES[s].label}</button>`).join('')}</div>`
        : `<p>حالة هذه الغرفة تتغير من قسم الإيجارات.</p><div class="row"><a class="btn btn-soft" href="#rentals">عرض الإيجار</a></div>`}
    </div>
    <div class="strip-actions">
      <button class="btn btn-primary" type="button" data-action="edit-room" data-key="edit-room">${icon('edit')}تعديل</button>
      <button class="btn btn-danger-line" type="button" data-action="delete-room" data-key="delete-room" ${blocked ? 'disabled aria-describedby="deleteBlock"' : ''}>${icon('trash')}حذف</button>
      ${blocked ? `<p id="deleteBlock">${blocked}</p>` : ''}
    </div>`;
}

function renderTypes() {
  $('#typesBody').innerHTML = db.roomTypes.map(t => {
    const rooms = db.rooms.filter(r => r.typeId === t.id);
    return `<tr>
      <td>${esc(t.name)}</td><td>${money(t.price)}</td><td>${rooms.length}</td><td>${rooms.filter(r => r.price !== null).length}</td>
      <td><div class="row">
        <button class="icon-btn" type="button" data-action="edit-type" data-id="${t.id}" data-key="edit-${t.id}" aria-label="تعديل ${esc(t.name)}" title="تعديل">${icon('edit')}</button>
        <button class="icon-btn" type="button" data-action="delete-type" data-id="${t.id}" data-key="delete-${t.id}" aria-label="حذف ${esc(t.name)}" title="حذف">${icon('trash')}</button>
      </div></td></tr>`;
  }).join('') || '<tr><td colspan="5">لا توجد أنواع بعد. أضف نوعًا لتحديد سعره.</td></tr>';
}

/* ---------- أدوات النماذج ---------- */
let toastTimer;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

function setError(input, message = '') {
  $(`#${input.id}Err`).textContent = message;
  message ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
}
const clearErrors = form => $$('[aria-describedby]', form).forEach(el => $(`#${el.id}Err`) && setError(el));

// يعرض الأخطاء تحت حقولها وينقل التركيز لأول خطأ. يرجع true إذا كان النموذج سليمًا.
function validate(form, checks) {
  clearErrors(form);
  const failed = checks.filter(([, message]) => message);
  failed.forEach(([input, message]) => setError(input, message));
  failed[0]?.[0].focus();
  return !failed.length;
}

const priceError = input => input.value.trim() === '' ? 'اكتب السعر.' : !(input.valueAsNumber > 0) ? 'السعر يجب أن يكون أكبر من صفر.' : '';

let onConfirm = null;
// safe: إجراء عادي وليس حذفًا، فيظهر زره بالأزرق بدل الأحمر.
function ask({ title, text, yes, no = 'إلغاء', action, safe = false }) {
  $('#confirmTitle').textContent = title;
  $('#confirmText').textContent = text;
  $('#confirmYes').hidden = !action;
  $('#confirmYes').textContent = yes || '';
  $('#confirmYes').className = `btn ${safe ? 'btn-primary' : 'btn-danger'}`;
  $('#confirmNo').textContent = action ? no : 'حسنًا';
  onConfirm = action;
  if (!$('#confirmDialog').open) $('#confirmDialog').showModal();
  $('#confirmNo').focus();
}

/* ---------- الطوابق ---------- */
let editingFloor = null;

function openFloorForm(floor = null) {
  editingFloor = floor;
  const count = floor ? roomsOf(floor.id).length : 0;
  clearErrors($('#floorForm'));
  $('#floorTitle').textContent = floor ? `تعديل ${floorName(floor.number)}` : 'إضافة طابق';
  $('#floorSubmit').textContent = floor ? 'حفظ التعديل' : 'إضافة الطابق';
  $('#floorNumber').value = floor ? floor.number : db.floors.length ? Math.max(...db.floors.map(f => f.number)) + 1 : 0;
  $('#floorType').value = floor ? floor.type : 'rooms';
  $('#floorType').disabled = count > 0;
  $('#floorTypeHint').textContent = count > 0 ? `لا يمكن تغيير النوع لأن الطابق فيه ${roomsCount(count)}.` : '';
  $('#floorCustom').value = floor ? floor.customType : '';
  $('#floorElevator').checked = floor ? floor.elevator : true;
  $('#floorExit').checked = floor ? floor.exit : true;
  syncFloorForm();
  $('#floorDialog').showModal();
  $('#floorNumber').select();
}

function syncFloorForm() {
  $('#floorCustomField').hidden = $('#floorType').value !== 'other';
  $('#exitWarn').hidden = $('#floorExit').checked;
}

function saveFloor() {
  const number = $('#floorNumber'), type = $('#floorType'), custom = $('#floorCustom');
  const value = number.valueAsNumber;
  const duplicate = db.floors.some(f => f !== editingFloor && f.number === value);
  const ok = validate($('#floorForm'), [
    [number, !Number.isInteger(value) ? 'اكتب رقمًا صحيحًا للطابق.' : duplicate ? `${floorName(value)} موجود بالفعل. اختر رقمًا آخر.` : ''],
    [custom, type.value === 'other' && !custom.value.trim() ? 'اكتب اسم النوع.' : ''],
  ]);
  if (!ok) return;

  const data = {
    number: value,
    type: type.value,
    customType: type.value === 'other' ? custom.value.trim() : '',
    elevator: $('#floorElevator').checked,
    exit: $('#floorExit').checked,
  };
  let floor = editingFloor;
  if (floor) Object.assign(floor, data);
  else db.floors.push(floor = { id: newId('f'), ...data });

  $('#floorDialog').close();
  commit();
  $(`#floor-${floor.id}`).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  toast(editingFloor ? 'تم حفظ تعديل الطابق.' : `تمت إضافة ${floorName(value)}.`);
}

function deleteFloor(floor) {
  const count = roomsOf(floor.id).length;
  const name = floorName(floor.number);
  if (count) {
    ask({ title: `لا يمكن حذف ${name}`, text: `الطابق فيه ${roomsCount(count)}. انقل الغرف إلى طابق آخر أو احذفها أولًا.` });
    return;
  }
  ask({
    title: `حذف ${name}؟`, text: `سيُحذف ${name} (${floorTypeName(floor)}) من المخطط.`, yes: 'حذف الطابق',
    action() { db.floors.splice(db.floors.indexOf(floor), 1); commit(); toast(`تم حذف ${name}.`); },
  });
}

/* ---------- الغرف ---------- */
const NEW_TYPE = '__new';
let editingRoom = null;
let basePrice = null;

// يقترح الاسم التالي في الطابق، مثل 305 بعد 304.
function suggestRoomName(floorId) {
  const numbers = roomsOf(floorId).map(r => Number(r.name)).filter(Number.isInteger);
  const floorNumber = floorById(floorId).number;
  let next = numbers.length ? Math.max(...numbers) + 1 : floorNumber > 0 ? floorNumber * 100 + 1 : null;
  if (next === null) return '';
  while (db.rooms.some(r => r.name === String(next))) next++;
  return String(next);
}

function openRoomForm(room = null, floorId = null) {
  editingRoom = room;
  clearErrors($('#roomForm'));
  $('#roomFloor').innerHTML = roomFloors().map(f => `<option value="${f.id}">${floorName(f.number)}</option>`).join('');
  fillRoomTypes();

  $('#roomTitle').textContent = room ? `تعديل غرفة ${room.name}` : 'إضافة غرفة';
  $('#roomSubmit').textContent = room ? 'حفظ التعديل' : 'إضافة الغرفة';
  $('#roomAgain').hidden = !!room;
  if (room || floorId) $('#roomFloor').value = room ? room.floorId : floorId;
  $('#roomName').value = room ? room.name : suggestRoomName($('#roomFloor').value);
  $('#roomGuests').value = room ? room.maxGuests : ''; // يكتبه الموظف بنفسه لكل غرفة جديدة
  $('#roomFeature').value = room ? room.feature : '';
  if (room) $('#roomType').value = room.typeId;
  basePrice = null;
  $('#roomPrice').value = room && room.price !== null ? room.price : '';
  syncRoomType();
  $('#roomDialog').showModal();
  $('#roomName').select();
}

function fillRoomTypes() {
  $('#roomType').innerHTML = db.roomTypes.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('') + `<option value="${NEW_TYPE}">نوع آخر…</option>`;
}

// عند تغيير النوع: السعر يتبع النوع الجديد، إلا إذا كان الموظف قد عدّله.
function syncRoomType() {
  const price = $('#roomPrice');
  const type = typeById($('#roomType').value);
  const untouched = price.value === '' || price.valueAsNumber === basePrice;
  basePrice = type ? type.price : null;
  if (untouched) price.value = type ? type.price : '';
  $('#roomNewTypeField').hidden = !!type;
  $('#roomNewType').value = '';
  syncPriceHint();
}

function syncPriceHint() {
  const value = $('#roomPrice').valueAsNumber;
  $('#roomPriceHint').innerHTML = basePrice === null ? 'سيُحفظ كسعر أساسي للنوع الجديد.'
    : value === basePrice ? 'السعر الأساسي للنوع.'
    : `سعر النوع: ${money(basePrice)}. <button type="button" class="link" data-action="reset-price">استخدمه</button>`;
}

// الحد لا يقل عن عدد النزلاء في إيجار أو حجز قائم لنفس الغرفة.
function maxGuestsError(input) {
  const value = input.valueAsNumber;
  const needed = editingRoom ? Math.max(0, ...activeRentals(editingRoom.id).map(r => r.guests)) : 0;
  if (input.value.trim() === '') return 'اكتب الحد الأقصى للنزلاء.';
  if (!Number.isInteger(value) || value < 1 || value > GUESTS_LIMIT) return `اكتب عددًا من 1 إلى ${GUESTS_LIMIT}.`;
  return value < needed ? `لا يقل عن ${needed}، لأن الغرفة عليها إيجار أو حجز بهذا العدد.` : '';
}

function saveRoom(again) {
  const name = $('#roomName'), price = $('#roomPrice'), newType = $('#roomNewType'), maxGuests = $('#roomGuests');
  const isNewType = $('#roomType').value === NEW_TYPE;
  const duplicate = db.rooms.some(r => r !== editingRoom && sameText(r.name, name.value));
  const ok = validate($('#roomForm'), [
    [name, !name.value.trim() ? 'اكتب اسم الغرفة أو رقمها.' : duplicate ? 'توجد غرفة بهذا الاسم. اختر اسمًا آخر.' : ''],
    [price, priceError(price)],
    [newType, !isNewType ? '' : !newType.value.trim() ? 'اكتب اسم النوع الجديد.' : db.roomTypes.some(t => sameText(t.name, newType.value)) ? 'هذا النوع موجود في القائمة.' : ''],
    [maxGuests, maxGuestsError(maxGuests)],
  ]);
  if (!ok) return;

  const value = price.valueAsNumber;
  let typeId = $('#roomType').value;
  if (isNewType) db.roomTypes.push({ id: typeId = newId('t'), name: newType.value.trim(), price: value });

  const data = {
    name: name.value.trim(),
    floorId: $('#roomFloor').value,
    typeId,
    price: value === typeById(typeId).price ? null : value,
    maxGuests: maxGuests.valueAsNumber,
    feature: $('#roomFeature').value.trim(),
  };
  let room = editingRoom;
  if (room) Object.assign(room, data);
  else {
    db.rooms.push(room = { id: newId('r'), status: 'vacant', ...data });
    clearFilters();
  }
  state.selected = room.id;
  toast(editingRoom ? 'تم حفظ تعديل الغرفة.' : `تمت إضافة غرفة ${room.name}.`);

  if (again) {
    commit();
    fillRoomTypes();
    $('#roomType').value = typeId;
    basePrice = null;
    price.value = room.price ?? '';
    syncRoomType();
    name.value = suggestRoomName(data.floorId);
    $('#roomFeature').value = '';
    name.select();
    return;
  }
  $('#roomDialog').close();
  commit();
  showRoom(room.id);
}

// في الشاشات الصغيرة تفتح التفاصيل أسفل الشاشة، فتُرفع الغرفة لأعلى حتى لا تغطيها.
const smallScreen = matchMedia('(max-width: 1000px)');
function showRoom(id) {
  $(`#room-${id}`)?.scrollIntoView({ block: smallScreen.matches ? 'start' : 'center', behavior: 'smooth' });
}

function deleteRoom(room) {
  const past = pastRentals(room.id).length;
  ask({
    title: `حذف غرفة ${room.name}؟`, yes: 'حذف الغرفة',
    text: `ستُحذف غرفة ${room.name} من ${floorName(floorById(room.floorId).number)}${past ? `، ومعها سجل مستأجريها السابقين (${past})` : ''}.`,
    action() {
      db.rooms.splice(db.rooms.indexOf(room), 1);
      db.rentals = db.rentals.filter(r => r.roomId !== room.id);
      state.selected = null;
      commit();
      cleanFiles();
      toast(`تم حذف غرفة ${room.name}.`);
    },
  });
}

let pendingStatus = null;
function changeStatus(status) {
  if (status === 'maintenance' || status === 'out') {
    pendingStatus = status;
    $('#reasonTitle').textContent = `تحويل غرفة ${roomById(state.selected).name} إلى «${STATUSES[status].label}»`;
    $('#reasonSubmit').textContent = 'تحويل الغرفة';
    $('#reasonText').value = '';
    $('#reasonDialog').showModal();
    $('#reasonText').focus();
    return;
  }
  applyStatus(status, '');
}

function applyStatus(status, reason) {
  const room = roomById(state.selected);
  room.status = status;
  room.reason = reason;
  commit();
  $('#strip h2').focus({ preventScroll: true });
  toast(`غرفة ${room.name} أصبحت «${STATUSES[status].label}».`);
}

/* ---------- أنواع الغرف ---------- */
let editingType = null;

function openTypeForm(type = null) {
  editingType = type;
  clearErrors($('#typeForm'));
  $('#typeTitle').textContent = type ? `تعديل نوع «${type.name}»` : 'إضافة نوع غرفة';
  $('#typeSubmit').textContent = type ? 'حفظ التعديل' : 'إضافة النوع';
  $('#typeName').value = type ? type.name : '';
  $('#typePrice').value = type ? type.price : '';
  $('#typeDialog').showModal();
  (type ? $('#typePrice') : $('#typeName')).select();
}

function saveType() {
  const name = $('#typeName'), price = $('#typePrice');
  const duplicate = db.roomTypes.some(t => t !== editingType && sameText(t.name, name.value));
  const ok = validate($('#typeForm'), [
    [name, !name.value.trim() ? 'اكتب اسم النوع.' : duplicate ? 'هذا النوع موجود بالفعل.' : ''],
    [price, priceError(price)],
  ]);
  if (!ok) return;

  const data = { name: name.value.trim(), price: price.valueAsNumber };
  if (editingType) {
    Object.assign(editingType, data);
    // غرفة سعرها المعدل أصبح مساويًا للأساسي لم تعد معدلة
    db.rooms.filter(r => r.typeId === editingType.id && r.price === data.price).forEach(r => { r.price = null; });
  } else db.roomTypes.push({ id: newId('t'), ...data });

  $('#typeDialog').close();
  commit();
  toast(editingType ? 'تم حفظ تعديل النوع.' : `تمت إضافة نوع «${data.name}».`);
}

function deleteType(type) {
  const count = db.rooms.filter(r => r.typeId === type.id).length;
  if (count) {
    ask({ title: `لا يمكن حذف نوع «${type.name}»`, text: `هذا النوع مستخدم في ${roomsCount(count)}. غيّر نوع هذه الغرف أولًا.` });
    return;
  }
  ask({
    title: `حذف نوع «${type.name}»؟`, text: 'لن يظهر هذا النوع عند إضافة غرفة جديدة.', yes: 'حذف النوع',
    action() { db.roomTypes.splice(db.roomTypes.indexOf(type), 1); commit(); toast(`تم حذف نوع «${type.name}».`); },
  });
}

/* ---------- البحث والقائمة والتنقل ---------- */
function clearFilters() {
  state.filter = null;
  state.query = '';
  $('#searchInput').value = '';
  $('#searchMsg').textContent = '';
}

/* القائمة الجانبية تفتح بوصول الماوس إلى حافة الشاشة أو زر القائمة، وتُغلق بابتعاده أو باختيار عنصر.
   وفي اللمس ولوحة المفاتيح تفتح بالزر، ومعها خلفية معتمة تُغلقها. */
const menu = $('#sidebar');
let menuTimer;

function toggleMenu(open, withScrim = open) {
  clearTimeout(menuTimer);
  if (!open && menu.contains(document.activeElement)) $('#main').focus({ preventScroll: true });
  menu.classList.toggle('open', open);
  $('#scrim').hidden = !withScrim;
}

const onMouse = (el, type, run) => el.addEventListener(type, event => { if (event.pointerType === 'mouse') run(); });
// مهلة قصيرة، حتى لا تُغلق القائمة إذا خرج الماوس منها بالخطأ
const closeMenuSoon = () => { clearTimeout(menuTimer); menuTimer = setTimeout(toggleMenu, 250, false); };

[$('#menuEdge'), ...$$('.menu-btn')].forEach(el => {
  onMouse(el, 'pointerenter', () => toggleMenu(true, false));
  onMouse(el, 'pointerleave', closeMenuSoon);
});
onMouse(menu, 'pointerenter', () => clearTimeout(menuTimer));
onMouse(menu, 'pointerleave', closeMenuSoon);
menu.addEventListener('click', event => { if (event.target.closest('a, button')) toggleMenu(false); });

function closeMenu() {
  toggleMenu(false);
  $$('.menu-btn').find(button => button.offsetParent)?.focus({ preventScroll: true });
}

const VIEWS = {
  plan:          { title: 'مخطط الفندق', nav: 'plan' },
  types:         { title: 'أنواع الغرف والأسعار', nav: 'types' },
  rentals:       { title: 'مخطط الإيجارات', nav: 'rentals' },
  'rental-form': { title: 'الإيجار', nav: 'rentals' },
};

function route() {
  const hash = location.hash.slice(1);
  const view = Object.hasOwn(VIEWS, hash) ? hash : 'plan';
  const before = state.view;
  if (view === 'rental-form' && !draft.open) { location.replace('#rentals'); return; } // الشاشة تُفتح من غرفة فقط

  if (before === 'rental-form' && view !== before) {
    if (draft.dirty) {
      history.pushState(null, '', '#rental-form');
      ask({
        title: 'الخروج بدون حفظ؟', text: 'ما كتبته أو أرفقته في هذه الشاشة لم يُحفظ بعد.', yes: 'خروج بدون حفظ', no: 'متابعة الكتابة',
        action() { draft.dirty = false; location.hash = view; },
      });
      return;
    }
    draft.open = false;
  }

  state.view = view;
  if (view !== before) clearFilters();
  toggleMenu(false);
  render();
  $('#main').scrollTop = 0;
  scrollTo(0, 0);
  if (before === 'rental-form') showRoom(state.selected);
  if (view === 'rental-form' && !smallScreen.matches) $('#rIdNumber').focus({ preventScroll: true });
}

/* ---------- الأحداث ---------- */
const actions = {
  'open-menu': () => {
    if (menu.classList.contains('open')) return; // فتحها الماوس قبل الضغط
    toggleMenu(true);
    $('#sidebar a').focus();
  },
  'close-menu': () => closeMenu(),
  'filter': id => { state.filter = state.filter === id ? null : id; render(); },
  'select-room': id => {
    if (state.view === 'rentals' && statusOf(roomById(id)) === 'vacant') { state.selected = id; openRental(id); return; }
    state.selected = state.selected === id ? null : id;
    render();
    if (state.selected && smallScreen.matches) showRoom(id);
  },
  'close-strip': () => { const id = state.selected; state.selected = null; render(); $(`#room-${id}`)?.focus({ preventScroll: true }); },
  'add-floor': () => openFloorForm(),
  'edit-floor': id => openFloorForm(floorById(id)),
  'delete-floor': id => deleteFloor(floorById(id)),
  'add-room': (id, el) => openRoomForm(null, el.dataset.floor),
  'edit-room': () => openRoomForm(roomById(state.selected)),
  'delete-room': () => deleteRoom(roomById(state.selected)),
  'set-status': id => changeStatus(id),
  'reset-price': () => { $('#roomPrice').value = basePrice; syncPriceHint(); $('#roomPrice').focus(); },
  'add-type': () => openTypeForm(),
  'edit-type': id => openTypeForm(typeById(id)),
  'delete-type': id => deleteType(typeById(id)),
  'reset-data': () => resetData(),
  'new-rental': id => openRental(id),
  'new-booking': id => openRental(id, { status: 'booked' }),
  'edit-rental': id => openRental(rentalById(id).roomId, { rental: rentalById(id) }),
  'check-in': id => openRental(rentalById(id).roomId, { rental: rentalById(id), status: 'staying' }),
  'check-out': id => checkOut(rentalById(id)),
  'cancel-booking': id => cancelBooking(rentalById(id)),
  'find-customer': () => openCustomers(),
  'pick-customer': id => pickCustomer(customerById(id)),
  'show-history': id => showHistory(id || $('#rRoom').value),
  'show-rental': id => showRental(rentalById(id)),
  'view-file': (id, el) => openFile(id, el.textContent),
  'view-draft-file': key => { const { file, id, name } = draftFile(key); if (file) showFile(file, name); else openFile(id, name); },
  'remove-file': key => { setDraftFile(key, null); $(`[data-file="${key}"]`).focus(); },
};

document.addEventListener('click', event => {
  const closer = event.target.closest('[data-close]');
  if (closer) { closer.closest('dialog').close(); return; }
  const el = event.target.closest('[data-action]');
  if (el && !el.disabled) actions[el.dataset.action](el.dataset.id, el);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) closeMenu();
});
smallScreen.addEventListener('change', () => toggleMenu(false));
$('#scrim').addEventListener('click', closeMenu);

$('#searchInput').addEventListener('input', event => {
  state.query = event.target.value.trim().toLowerCase();
  $('#searchMsg').textContent = '';
  renderBuilding();
});
$('#searchForm').addEventListener('submit', event => {
  event.preventDefault();
  if (!state.query) return;
  const results = db.rooms.filter(found).sort(byName);
  const room = results.find(r => r.name.toLowerCase() === state.query) || results[0];
  if (!room) { $('#searchMsg').textContent = state.view === 'rentals' ? 'لا توجد غرفة أو مستأجر بهذا الاسم.' : 'لا توجد غرفة بهذا الاسم.'; return; }
  state.filter = null;
  state.selected = room.id;
  render();
  showRoom(room.id);
});

$('#floorType').innerHTML = Object.entries(FLOOR_TYPES).map(([id, t]) => `<option value="${id}">${t.label}</option>`).join('');
$('#floorType').addEventListener('change', syncFloorForm);
$('#floorExit').addEventListener('change', syncFloorForm);
$('#roomType').addEventListener('change', syncRoomType);
$('#roomPrice').addEventListener('input', syncPriceHint);

// عند تغيير الطابق في غرفة جديدة، يتغير الاسم المقترح إذا لم يعدله الموظف.
let suggested = '';
$('#roomFloor').addEventListener('focus', () => { suggested = suggestRoomName($('#roomFloor').value); });
$('#roomFloor').addEventListener('change', () => {
  const name = $('#roomName');
  if (!editingRoom && (name.value === '' || name.value === suggested)) name.value = suggestRoomName($('#roomFloor').value);
  suggested = suggestRoomName($('#roomFloor').value);
});

const onSubmit = (id, save) => $(id).addEventListener('submit', event => { event.preventDefault(); save(event); });
onSubmit('#floorForm', saveFloor);
onSubmit('#roomForm', event => saveRoom(event.submitter?.value === 'again'));
onSubmit('#typeForm', saveType);
onSubmit('#rentalForm', saveRental);
onSubmit('#reasonForm', () => { $('#reasonDialog').close(); applyStatus(pendingStatus, $('#reasonText').value.trim()); });
$('#confirmYes').addEventListener('click', () => { const run = onConfirm; $('#confirmDialog').close(); run(); });

// تعديل من نافذة أخرى على نفس الجهاز (مثل المتصفح والتطبيق المثبت): نعرض آخر نسخة محفوظة.
addEventListener('storage', event => {
  if (event.key !== STORE_KEY && event.key !== null) return;
  $$('dialog[open]').forEach(dialog => dialog.close());
  loadStore();
  if (!roomById(state.selected)) state.selected = null;
  render();
  toast('تم تحديث البيانات من نافذة أخرى.');
});

// الحجوزات تتغير حالتها مع بداية اليوم، فنعيد الرسم عند الرجوع إلى نافذة تُركت مفتوحة.
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

initRentals();
addEventListener('hashchange', route);
$$('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon); });
route();
$('#main').focus({ preventScroll: true }); // حتى تعمل أسهم الكيبورد في تحريك الصفحة من البداية
