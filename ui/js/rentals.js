/* قسم النزلاء والإيجارات: حالة الغرفة من الإيجارات، تفاصيل المستأجر، شاشة الإيجار، المستأجرون السابقون.
   بيانات العميل في db.customers، وبيانات الإيجار في db.rentals، ويربط بينهما customerId. */

/* ---------- القراءة من الجدولين ---------- */
const customerById = id => db.customers.find(c => c.id === id);
const rentalById = id => db.rentals.find(r => r.id === id);
const isActive = r => r.status === 'booked' || r.status === 'staying';
const activeRentals = roomId => db.rentals.filter(r => r.roomId === roomId && isActive(r)).sort((a, b) => a.from.localeCompare(b.from));
const pastRentals = roomId => db.rentals.filter(r => r.roomId === roomId && !isActive(r)).sort((a, b) => b.to.localeCompare(a.to));

// الإيجار الحالي: مستأجر داخل الغرفة، أو حجز حان يوم وصوله.
function currentRental(roomId) {
  const active = activeRentals(roomId);
  return active.find(r => r.status === 'staying') || active.find(r => r.from <= today());
}
const upcomingRentals = roomId => { const current = currentRental(roomId); return activeRentals(roomId).filter(r => r !== current); };

// الغرفة تظهر «محجوزة» من يوم الوصول. قبله تبقى متاحة، ويظهر الحجز القادم على بطاقتها.
function statusOf(room) {
  const current = currentRental(room.id);
  if (current?.status === 'staying') return 'occupied';
  if (room.status !== 'vacant') return room.status;
  return current ? 'reserved' : 'vacant';
}

/* ---------- التواريخ والأرقام ---------- */
const dayMonth = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });
const dayMonthYear = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
const showDate = iso => (iso.slice(0, 4) === today().slice(0, 4) ? dayMonth : dayMonthYear).format(new Date(`${iso}T00:00`));
const period = r => `من ${showDate(r.from)} إلى ${showDate(r.to)}`;
const addDays = (iso, n) => { const d = new Date(`${iso}T00:00`); d.setDate(d.getDate() + n); return isoDate(d); };
const nights = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

function nightsText(n) {
  if (n < 1) return 'أقل من ليلة';
  if (n === 1) return 'ليلة واحدة';
  if (n === 2) return 'ليلتان';
  return n <= 10 ? `${n} ليالٍ` : `${n} ليلة`;
}

// يحول الأرقام ٠١٢ إلى 012 حتى تتطابق مهما كانت لوحة المفاتيح.
const latinDigits = text => text.replace(/[٠-٩۰-۹]/g, c => c.charCodeAt(0) & 15);
const idKey = text => latinDigits(text).replace(/[\s-]/g, '').toLowerCase();
const customerByIdNumber = text => idKey(text) ? db.customers.find(c => idKey(c.idNumber) === idKey(text)) : undefined;

/* ---------- الشريط الأيسر في مخطط الإيجارات ---------- */
const fileLink = file => file
  ? `<button class="link" type="button" data-action="view-file" data-id="${file.id ?? ''}">${esc(file.name)}</button>`
  : '<span class="missing">غير مرفقة</span>';

const fact = (title, body) => `<div><dt>${title}</dt><dd>${body}</dd></div>`;

function rentalNotice(r) {
  if (r.status === 'staying' && r.to < today()) return `تجاوز موعد الخروج (${showDate(r.to)}). سجّل الخروج أو عدّل التاريخ.`;
  if (r.status === 'staying' && r.to === today()) return 'موعد الخروج اليوم.';
  if (r.status === 'booked' && r.from < today()) return `لم يصل في موعده (${showDate(r.from)}).`;
  return '';
}

// بيانات العميل وهويات المرافقين تظهر بنفس الشكل في الشريط الأيسر وفي تفاصيل المستأجر السابق.
const customerFacts = c => `
      ${fact('الاسم', esc(c.name))}
      ${fact('رقم الهوية', c.idNumber ? `<bdi>${esc(c.idNumber)}</bdi>` : '—')}
      ${fact('الهاتف', c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(c.phone)}</bdi></a>` : '—')}
      ${fact('الإيميل', c.email ? `<a href="mailto:${esc(c.email)}"><bdi>${esc(c.email)}</bdi></a>` : '—')}
      ${fact('إثبات الهوية', fileLink(c.idFile))}`;

const guestFacts = r => `
      ${fact('عدد النزلاء', r.guests)}
      ${Array.from({ length: r.guests - 1 }, (_, i) => fact(`هوية المرافق ${i + 1}`, fileLink(r.files[i]))).join('')}`;

function tenantDetails(r, room) {
  const c = customerById(r.customerId);
  const notice = rentalNotice(r);
  const cannotEnter = r.status === 'booked' && room.status !== 'vacant';
  return `
    ${notice ? `<p class="warn">${icon('warn')}${notice}</p>` : ''}
    <h3 class="facts-title">${r.status === 'staying' ? 'المستأجر الحالي' : 'صاحب الحجز'}</h3>
    <dl class="facts">${customerFacts(c)}</dl>
    <h3 class="facts-title">بيانات الإيجار</h3>
    <dl class="facts">
      ${fact('النوع', RENTAL_STATUSES[r.status])}
      ${fact('الدخول', showDate(r.from))}
      ${fact('الخروج', `${showDate(r.to)}<small>${nightsText(nights(r.from, r.to))}</small>`)}
      ${guestFacts(r)}
    </dl>
    ${historyButton(room)}
    <div class="strip-actions">
      ${r.status === 'staying'
        ? `<button class="btn btn-primary" type="button" data-action="check-out" data-id="${r.id}">${icon('exit')}تسجيل الخروج</button>`
        : `<button class="btn btn-primary" type="button" data-action="check-in" data-id="${r.id}" ${cannotEnter ? 'disabled aria-describedby="enterBlock"' : ''}>تسجيل النزول</button>`}
      <button class="btn btn-plain" type="button" data-action="edit-rental" data-id="${r.id}">${icon('edit')}تعديل</button>
      ${r.status === 'booked' ? `<button class="btn btn-danger-line full" type="button" data-action="cancel-booking" data-id="${r.id}">إلغاء الحجز</button>` : ''}
      ${cannotEnter ? `<p id="enterBlock">النزول غير متاح لأن الغرفة في حالة «${STATUSES[room.status].label}».</p>` : ''}
    </div>`;
}

function historyButton(room) {
  const count = pastRentals(room.id).length;
  return `<button class="btn btn-soft block-btn" type="button" data-action="show-history" data-id="${room.id}" data-key="show-history">المستأجرون السابقون (${count})</button>`;
}

function vacancyDetails(room, status) {
  return `
    ${status === 'vacant'
      ? `<p class="strip-note">الغرفة متاحة للإيجار.</p>
         <button class="btn btn-primary block-btn" type="button" data-action="new-rental" data-id="${room.id}" data-key="new-rental">${icon('plus')}إيجار جديد</button>`
      : `<p class="strip-note">الغرفة غير متاحة للنزول الآن.${room.reason ? ` السبب: ${esc(room.reason)}` : ''}</p>`}
    ${historyButton(room)}`;
}

function rentalStrip(room) {
  const status = statusOf(room);
  const current = currentRental(room.id);
  const upcoming = upcomingRentals(room.id);
  // الغرفة الفاضية لها زر «إيجار جديد» بالأعلى، وخارج الخدمة لا تُحجز
  const canBook = room.status !== 'out' && status !== 'vacant';
  return `
    <div class="strip-head">
      <h2 tabindex="-1">غرفة <bdi>${esc(room.name)}</bdi></h2>
      <button class="icon-btn" type="button" data-action="close-strip" aria-label="إغلاق تفاصيل الغرفة">${icon('close')}</button>
    </div>
    <p class="strip-status"><span class="badge is-${status}">${STATUSES[status].label}</span>${esc(typeById(room.typeId).name)}</p>
    ${current ? tenantDetails(current, room) : vacancyDetails(room, status)}
    ${upcoming.length || canBook ? `<div class="strip-section">
      <h3>الحجوزات القادمة</h3>
      ${upcoming.map(r => `<div class="strip-block">
        <p><b>${esc(customerById(r.customerId).name)}</b></p><p>${period(r)}</p>
        <div class="row">
          <button class="link" type="button" data-action="edit-rental" data-id="${r.id}">تعديل</button>
          <button class="link danger" type="button" data-action="cancel-booking" data-id="${r.id}">إلغاء الحجز</button>
        </div></div>`).join('') || '<p>لا توجد.</p>'}
      ${canBook ? `<div class="row"><button class="btn btn-plain" type="button" data-action="new-booking" data-id="${room.id}">${icon('plus')}حجز لتاريخ قادم</button></div>` : ''}
    </div>` : ''}`;
}

/* ---------- الخروج وإلغاء الحجز والسجل ---------- */
function checkOut(r) {
  const name = customerById(r.customerId).name, room = roomById(r.roomId);
  ask({
    title: `تسجيل خروج ${name}؟`, yes: 'تسجيل الخروج', safe: true,
    text: `ينتهي الإيجار اليوم، وتتحول غرفة ${room.name} إلى «تنظيف».${r.to > today() ? ` موعد الخروج المسجّل كان ${showDate(r.to)}.` : ''}`,
    action() {
      r.status = 'left';
      r.to = today();
      room.status = 'cleaning';
      room.reason = '';
      commit();
      toast(`تم تسجيل خروج ${name}.`);
    },
  });
}

function cancelBooking(r) {
  const name = customerById(r.customerId).name;
  ask({
    title: `إلغاء حجز ${name}؟`, yes: 'إلغاء الحجز', no: 'رجوع',
    text: `حجز غرفة ${roomById(r.roomId).name} ${period(r)}. سيبقى في سجل الغرفة كحجز ملغي.`,
    action() { r.status = 'cancelled'; commit(); toast(`تم إلغاء حجز ${name}.`); },
  });
}

function showHistory(roomId) {
  const list = pastRentals(roomId);
  $('#historyTitle').textContent = `المستأجرون السابقون: غرفة ${roomById(roomId).name}`;
  $('#historyBody').innerHTML = list.length ? `<div class="table-wrap"><table>
      <thead><tr><th>المستأجر</th><th>الهاتف</th><th>الدخول</th><th>الخروج</th><th>النزلاء</th><th>إثبات الهوية</th><th>الحالة</th><th><span class="sr">التفاصيل</span></th></tr></thead>
      <tbody>${list.map(r => {
        const c = customerById(r.customerId);
        return `<tr><td>${esc(c.name)}</td><td>${c.phone ? `<bdi dir="ltr">${esc(c.phone)}</bdi>` : '—'}</td><td>${showDate(r.from)}</td><td>${showDate(r.to)}</td>
          <td>${r.guests}</td><td>${fileLink(c.idFile)}</td><td>${RENTAL_STATUSES[r.status]}</td>
          <td><button class="btn btn-soft" type="button" data-action="show-rental" data-id="${r.id}">التفاصيل<span class="sr"> لإيجار ${esc(c.name)}</span></button></td></tr>`;
      }).join('')}</tbody></table></div>`
    : '<p class="confirm-text">لم يستأجر أحد هذه الغرفة من قبل.</p>';
  $('#historyDialog').showModal();
}

// كل تفاصيل إيجار سابق في شاشة أكبر، تفتح فوق الجدول وتُغلق بالرجوع إليه.
function showRental(r) {
  const c = customerById(r.customerId), room = roomById(r.roomId);
  $('#detailsTitle').textContent = `تفاصيل إيجار ${c.name}`;
  $('#detailsBody').innerHTML = `
    <section>
      <h3 class="facts-title">بيانات المستأجر</h3>
      <dl class="facts">${customerFacts(c)}</dl>
    </section>
    <section>
      <h3 class="facts-title">بيانات الإيجار</h3>
      <dl class="facts">
        ${fact('الحالة', RENTAL_STATUSES[r.status])}
        ${fact('الغرفة', `<bdi>${esc(room.name)}</bdi><small>${esc(typeById(room.typeId).name)}، ${floorName(floorById(room.floorId).number)}</small>`)}
        ${fact('الدخول', showDate(r.from))}
        ${fact('الخروج', showDate(r.to))}
        ${fact('المدة', nightsText(nights(r.from, r.to)))}
        ${guestFacts(r)}
      </dl>
    </section>`;
  $('#detailsDialog').showModal();
}

/* ---------- شاشة الإيجار: جديد، أو تعديل، أو تسجيل نزول لحجز ---------- */
// ملف محفوظ: { id, name }. ملف جديد لم يُحفظ بعد: { file, name }.
const draft = { open: false, dirty: false, busy: false, rentalId: null, customerId: null, knownId: null, pickedId: null, typed: null, idFile: null, files: [] };

const rentalStatusInput = () => $('#rentalForm [name="rStatus"]:checked').value;
const guestsCount = () => { const n = $('#rGuests').valueAsNumber; return Number.isInteger(n) && n >= 1 && n <= GUESTS_LIMIT ? n : 0; };

function openRental(roomId, { rental = null, status = rental?.status ?? 'staying' } = {}) {
  const customer = rental && customerById(rental.customerId);
  const arriving = rental?.status === 'booked' && status === 'staying';
  Object.assign(draft, {
    open: true, dirty: false, rentalId: rental?.id ?? null, customerId: customer?.id ?? null,
    knownId: null, pickedId: null, typed: null, files: [...(rental?.files ?? [])],
  });

  const lastTo = activeRentals(roomId).at(-1)?.to;
  let from = rental ? rental.from : status === 'staying' ? today() : lastTo > today() ? lastTo : addDays(today(), 1);
  let to = rental ? rental.to : addDays(from, 1);
  if (arriving) {
    from = today();
    if (to <= from) to = addDays(from, 1);
  }

  $('#rRoom').innerHTML = roomFloors().map(f => `<optgroup label="${floorName(f.number)}">${roomsOf(f.id).map(room =>
    `<option value="${room.id}">${esc(room.name)}، ${esc(typeById(room.typeId).name)}، أقصى عدد ${room.maxGuests}</option>`).join('')}</optgroup>`).join('');
  $('#rIdNumber').value = customer?.idNumber ?? '';
  fillCustomer(customer || {});
  $('#rRoom').value = roomId;
  $(`#rentalForm [name="rStatus"][value="${status}"]`).checked = true;
  $('#rentalForm [name="rStatus"][value="booked"]').disabled = rental?.status === 'staying';
  $('#rFrom').value = from;
  $('#rTo').value = to;
  $('#rGuests').value = rental?.guests ?? 1;

  const roomName = roomById(roomId).name;
  $('#rentalTitle').textContent = arriving ? `تسجيل نزول في غرفة ${roomName}` : rental ? `تعديل إيجار غرفة ${roomName}` : 'إيجار جديد';
  $('#rentalPath').textContent = arriving ? 'تسجيل نزول' : rental ? 'تعديل إيجار' : 'إيجار جديد';
  $('#rentalSaveErr').hidden = true;
  $('#knownCustomer').hidden = true;
  clearErrors($('#rentalForm'));
  syncRental();
  renderFiles();
  location.hash = '#rental-form';
}

// يحدّث النصوص التابعة للنوع والغرفة والتاريخ.
function syncRental() {
  const status = rentalStatusInput(), roomId = $('#rRoom').value, from = $('#rFrom').value, to = $('#rTo').value;
  const saved = rentalById(draft.rentalId), { maxGuests } = roomById(roomId);
  $('#rentalSubmit').textContent = saved?.status === status ? 'حفظ التعديل' : status === 'staying' ? 'تسجيل النزول' : 'حفظ الحجز';
  $('#rIdFileHint').textContent = status === 'staying' ? 'مطلوب لتسجيل النزول.' : 'يمكن إرفاقه الآن أو عند النزول.';
  $('#rToHint').textContent = from && to > from ? `المدة: ${nightsText(nights(from, to))}` : '';
  $('#rGuests').max = maxGuests;
  $('#rGuestsHint').textContent = `الحد الأقصى لهذه الغرفة: ${guestsText(maxGuests)}.`;
  const others = activeRentals(roomId).filter(r => r.id !== draft.rentalId);
  $('#rRoomHint').textContent = others.length ? `إيجارات أخرى لهذه الغرفة: ${others.map(r => `${RENTAL_STATUSES[r.status]} ${period(r)}`).join('، ')}.` : '';
}

/* الملفات */
function fileSlot(key, label, value) {
  return `<div class="file ${value ? 'has-file' : ''}">
      <input type="file" id="${key === 'id' ? 'rIdFile' : `rFile${key}`}" data-file="${key}" data-key="file-${key}" accept="${FILE_TYPES.join(',')}"
        aria-label="${value ? 'تغيير' : 'إرفاق'} ${label}" ${key === 'id' ? 'aria-describedby="rIdFileHint rIdFileErr"' : `aria-describedby="rFile${key}Err"`}>
      ${icon(value ? 'check' : 'clip')}
      <span class="file-text"><b>${label}</b><small>${value ? esc(value.name) : `صورة أو PDF، حتى ${FILE_MAX_MB} ميجابايت`}</small></span>
      ${value ? `<button class="link" type="button" data-action="view-draft-file" data-id="${key}">عرض</button>
        <button class="icon-btn" type="button" data-action="remove-file" data-id="${key}" aria-label="إزالة ${label}">${icon('close')}</button>` : '<span class="file-cta">إرفاق</span>'}
    </div>`;
}

function renderFiles() {
  const key = document.activeElement?.dataset?.key;
  const errors = $$('#rentalForm [data-file][aria-invalid]').map(input => [input.id, $(`#${input.id}Err`).textContent]);
  $('#idFileSlot').innerHTML = fileSlot('id', 'إثبات هوية العميل', draft.idFile);

  const companions = Math.max(guestsCount() - 1, 0);
  const attached = draft.files.slice(0, companions).filter(Boolean).length;
  $('#guestFilesCount').textContent = companions ? `${attached} من ${companions}` : '';
  $('#guestFiles').innerHTML = companions
    ? Array.from({ length: companions }, (_, i) => `<div>${fileSlot(i, `هوية المرافق ${i + 1}`, draft.files[i])}<p class="error" id="rFile${i}Err"></p></div>`).join('') + '<p class="hint">هوية كل مرافق مطلوبة لتأكيد الحجز أو النزول.</p>'
    : '<p class="hint">العميل هو النزيل الأول. زِد عدد النزلاء لإرفاق هوية كل مرافق.</p>';
  // إعادة الرسم تمسح الأخطاء، فنعيدها للخانات التي ما زالت بدون ملف
  errors.forEach(([id, message]) => { const input = $(`#${id}`); if (input) setError(input, draftFile(input.dataset.file) ? '' : message); });
  if (key) $(`#rentalForm [data-key="${key}"]`)?.focus({ preventScroll: true });
}

const draftFile = key => key === 'id' ? draft.idFile : draft.files[key];
function setDraftFile(key, value) {
  if (key === 'id') draft.idFile = value;
  else draft.files[key] = value;
  draft.dirty = true;
  renderFiles();
}

function pickFile(input) {
  const file = input.files[0];
  if (!file) return;
  const message = fileError(file);
  if (message) { input.value = ''; setError(input, message); return; }
  if (input.id === 'rIdFile') setError(input);
  setDraftFile(input.dataset.file, { file, name: file.name });
}

/* رقم الهاتف يُحفظ بالشكل «+249 912345678»، ومعه رمز الدولة لأن بعض الدول لها نفس المفتاح */
const phoneCountry = () => COUNTRIES.find(c => c.id === $('#rCountry').value);

function setPhone(text, countryId) {
  const parsed = parsePhone(latinDigits(text));
  const country = COUNTRIES.find(c => c.id === countryId) || parsed?.country || COUNTRIES[0]; // رقم قديم بدون مفتاح يأخذ الدولة الأولى
  $('#rCountry').value = country.id;
  $('#rPhone').value = parsed ? parsed.number : text;
  syncPhone();
}

// ينظف الرقم حسب الدولة المختارة، ويكتب تحته عدد خاناته. الرقم الدولي الملصوق كاملًا يختار دولته بنفسه.
function syncPhone() {
  const input = $('#rPhone'), country = phoneCountry();
  const pasted = parsePhone(latinDigits(input.value));
  if (pasted) { setPhone(input.value, pasted.country.code === country.code ? country.id : undefined); return; }
  const digits = latinDigits(input.value).replace(/\D/g, '');
  const number = country.keepZero ? digits : digits.replace(/^0+/, '');
  if (number !== input.value) input.value = number;
  $('#rPhoneHint').textContent = `${lengthsText(country)} بعد \u2066+${country.code}\u2069، ${country.keepZero ? 'مع' : 'بدون'} الصفر الأول.`;
}

// يوقف الكتابة عند آخر خانة. النص الملصوق لا يُقص حتى لا يُحفظ رقم ناقص، بل يظهر تحته خطأ.
function limitTyping(input, limit) {
  input.addEventListener('beforeinput', event => {
    if (event.inputType !== 'insertText' || event.data?.length !== 1) return;
    if (input.value.length - (input.selectionEnd - input.selectionStart) >= limit()) event.preventDefault();
  });
}

function phoneError() {
  const country = phoneCountry(), count = $('#rPhone').value.length;
  if (!count) return 'اكتب رقم الهاتف.';
  return country.lengths.includes(count) ? '' : `رقم ${country.name} ${lengthsText(country)}. المكتوب: ${count}.`;
}

function idNumberError() {
  const text = $('#rIdNumber').value.trim();
  return !idKey(text) ? 'اكتب رقم الهوية.' : text.length > ID_NUMBER_MAX ? `رقم الهوية ${ID_NUMBER_MAX} خانة كحد أقصى. المكتوب: ${text.length}.` : '';
}

/* عميل محفوظ: كتابة رقم هويته تملأ باقي بياناته */
function fillCustomer({ name = '', phone = '', phoneCountry, email = '', idFile = null }) {
  $('#rName').value = name;
  setPhone(phone, phoneCountry);
  $('#rEmail').value = email;
  draft.idFile = idFile;
  ['#rName', '#rPhone', '#rEmail'].forEach(id => setError($(id)));
}

function syncCustomer() {
  const match = customerByIdNumber($('#rIdNumber').value) || customerById(draft.pickedId);
  const known = match && match.id !== draft.customerId ? match : null;
  if ((known?.id ?? null) === draft.knownId) return;

  if (known) {
    // نحتفظ بما كتبه الموظف، فقد يطابق الرقم عميلًا آخر قبل أن تكتمل كتابته
    draft.typed ??= { name: $('#rName').value, phone: $('#rPhone').value, phoneCountry: phoneCountry().id, email: $('#rEmail').value, idFile: draft.idFile };
    fillCustomer({ ...known, idFile: known.idFile ?? draft.typed.idFile });
    $('#knownCustomerText').textContent = `${known.name} عميل محفوظ، وهذه بياناته. أي تعديل عليها هنا يُحفظ في سجله.`;
  } else {
    fillCustomer(draft.typed);
    draft.typed = null;
  }
  draft.knownId = known?.id ?? null;
  $('#knownCustomer').hidden = !known;
  renderFiles();
}

/* نافذة اختيار العميل: بحث وجدول، والاختيار يملأ بياناته في شاشة الإيجار */
// أحمد واحمد، وفاطمة وفاطمه، تُعامل في البحث ككتابة واحدة.
const searchKey = text => latinDigits(text).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();

function customerMatches(c, text) {
  const query = searchKey(text), number = idKey(text);
  if (!query || searchKey(c.name).includes(query) || (number && idKey(c.idNumber).includes(number))) return true;
  const digits = number.replace(/^(\+|0+)/, ''); // الهاتف محفوظ بدون الصفر الأول
  return /^\d+$/.test(digits) && c.phone.replace(/\D/g, '').includes(digits);
}

function renderCustomers() {
  const list = db.customers.filter(c => customerMatches(c, $('#customerSearch').value)).sort(byName);
  const number = text => text ? `<bdi dir="ltr">${esc(text)}</bdi>` : '—';
  $('#customerRows').innerHTML = list.map(c => `<tr data-action="pick-customer" data-id="${c.id}">
      <td>${esc(c.name)}</td><td>${number(c.idNumber)}</td><td>${number(c.phone)}</td>
      <td><button class="btn btn-soft" type="button" data-action="pick-customer" data-id="${c.id}">اختيار<span class="sr"> ${esc(c.name)}</span></button></td></tr>`).join('');
  $('#customersMsg').textContent = list.length ? '' : db.customers.length ? 'لا يوجد عميل مطابق للبحث.' : 'لا يوجد عملاء محفوظون بعد.';
}

function openCustomers() {
  $('#customerSearch').value = '';
  renderCustomers();
  $('#customersDialog').showModal();
  $('#customersDialog .table-wrap').scrollTop = 0;
  $('#customerSearch').focus();
}

function pickCustomer(c) {
  $('#customersDialog').close();
  draft.dirty = true;
  draft.pickedId = idKey(c.idNumber) ? null : c.id; // عميل قديم بدون رقم هوية: الرقم الذي يُكتب له يُحفظ في سجله
  $('#rIdNumber').value = c.idNumber;
  setError($('#rIdNumber'));
  syncCustomer();
  fillCustomer({ ...c, idFile: c.idFile ?? draft.idFile }); // الاختيار الصريح يعيد البيانات المحفوظة حتى لو عُدّلت في الشاشة
  renderFiles();
  if (draft.pickedId) $('#rIdNumber').focus();
}

/* الحفظ */
function roomError(room, status, saved) {
  if (status === 'booked') return room.status === 'out' && saved?.roomId !== room.id ? 'هذه الغرفة خارج الخدمة. اختر غرفة أخرى.' : '';
  const tenant = activeRentals(room.id).find(r => r.status === 'staying' && r !== saved);
  if (tenant) return `الغرفة فيها مستأجر الآن: ${customerById(tenant.customerId).name}.`;
  return room.status === 'vacant' ? '' : `الغرفة في حالة «${STATUSES[room.status].label}»، والنزول يحتاج غرفة فاضية.`;
}

function fromError(room, status, from, to, saved) {
  if (!from) return 'اختر تاريخ الدخول.';
  if (status === 'staying' && from > today()) return 'النزول يبدأ اليوم أو قبله. للتاريخ القادم اختر «حجز».';
  if (status === 'booked' && from < today() && from !== saved?.from) return 'تاريخ الحجز لا يكون في الماضي.';
  const clash = to > from && activeRentals(room.id).find(r => r !== saved && from < r.to && r.from < to);
  return clash ? `الفترة تتعارض مع ${RENTAL_STATUSES[clash.status]} ${customerById(clash.customerId).name} ${period(clash)}.` : '';
}

function toError(from, to, saved) {
  if (!to) return 'اختر تاريخ الخروج.';
  if (from && to <= from) return 'تاريخ الخروج يجب أن يكون بعد تاريخ الدخول.';
  return !saved && to < today() ? 'تاريخ الخروج فات. اختر تاريخًا قادمًا.' : '';
}

function guestsError(room) {
  const guests = $('#rGuests').valueAsNumber;
  if (!Number.isInteger(guests) || guests < 1) return 'اكتب عدد النزلاء.';
  return guests > room.maxGuests ? `غرفة ${room.name} حدها الأقصى ${guestsText(room.maxGuests)}. قلّل العدد أو اختر غرفة أكبر.` : '';
}

async function saveRental() {
  if (draft.busy) return;
  const saved = rentalById(draft.rentalId);
  const status = rentalStatusInput(), room = roomById($('#rRoom').value), guests = guestsCount();
  const onlyEdit = saved?.status === status;
  const name = $('#rName'), idNumber = $('#rIdNumber'), phone = $('#rPhone'), email = $('#rEmail'), from = $('#rFrom'), to = $('#rTo');
  const ok = validate($('#rentalForm'), [
    [idNumber, idNumberError()],
    [name, name.value.trim() ? '' : 'اكتب اسم العميل.'],
    [phone, phoneError()],
    [email, email.validity.valid ? '' : 'الإيميل غير صحيح. مثال: name@example.com'],
    [$('#rIdFile'), status === 'staying' && !draft.idFile ? 'أرفق إثبات الهوية لتسجيل النزول.' : ''],
    [$('#rRoom'), roomError(room, status, saved)],
    [from, fromError(room, status, from.value, to.value, saved)],
    [to, toError(from.value, to.value, saved)],
    [$('#rGuests'), guestsError(room)],
    ...Array.from({ length: guestsError(room) ? 0 : guests - 1 }, (_, i) => [$(`#rFile${i}`), draft.files[i] ? '' : `أرفق هوية المرافق ${i + 1}.`]),
  ]);
  if (!ok) return;

  // الملفات أولًا: إذا تعذر حفظها لا يُسجّل إيجار ناقص
  const added = [];
  const keep = value => {
    if (!value?.file) return value ?? null;
    const ref = { id: newId('x'), name: value.name };
    added.push({ id: ref.id, file: value.file });
    return ref;
  };
  const customerData = { name: name.value.trim(), idNumber: latinDigits(idNumber.value).trim(), phone: `+${phoneCountry().code} ${phone.value}`, phoneCountry: phoneCountry().id, email: email.value.trim(), idFile: keep(draft.idFile) };
  const rentalData = { roomId: room.id, from: from.value, to: to.value, guests, status, files: Array.from({ length: guests - 1 }, (_, i) => keep(draft.files[i])) };
  draft.busy = true;
  try {
    if (added.length) await saveFiles(added);
  } catch {
    $('#rentalSaveErr').hidden = false;
    return;
  } finally {
    draft.busy = false;
  }

  // نقرأ من الجدولين مرة أخرى، فقد تتغير البيانات من نافذة أخرى أثناء حفظ الملفات
  let customer = customerByIdNumber(customerData.idNumber) || customerById(draft.pickedId) || customerById(draft.customerId);
  if (customer) Object.assign(customer, customerData);
  else db.customers.push(customer = { id: newId('c'), ...customerData });

  const old = rentalById(draft.rentalId);
  if (old) {
    if (old.status === 'staying' && old.roomId !== room.id) roomById(old.roomId).status = 'cleaning'; // نقل المستأجر إلى غرفة أخرى
    Object.assign(old, rentalData, { customerId: customer.id });
  } else db.rentals.push({ id: newId('n'), customerId: customer.id, ...rentalData });

  draft.dirty = false;
  state.selected = room.id;
  commit();
  cleanFiles();
  location.replace('#rentals');
  toast(onlyEdit ? 'تم حفظ تعديل الإيجار.' : status === 'staying' ? `تم تسجيل نزول ${customer.name} في غرفة ${room.name}.` : `تم حفظ حجز ${customer.name} لغرفة ${room.name}.`);
}

function initRentals() {
  const form = $('#rentalForm');
  form.addEventListener('input', event => {
    draft.dirty = true;
    if (event.target.hasAttribute('aria-invalid')) setError(event.target); // يختفي الخطأ عند بدء تصحيحه
    if (event.target.id === 'rPhone' || event.target.id === 'rCountry') {
      const phone = $('#rPhone');
      setError(phone, phone.value.length > phoneCountry().lengths.at(-1) ? phoneError() : ''); // الأطول من المسموح يظهر فورًا
    }
    if (event.target.id === 'rIdNumber' && event.target.value.trim().length > ID_NUMBER_MAX) setError(event.target, idNumberError());
    if (event.target.id === 'rGuests' || event.target.id === 'rRoom') {
      const room = roomById($('#rRoom').value), guests = $('#rGuests');
      setError(guests, guests.valueAsNumber > room.maxGuests ? guestsError(room) : ''); // يظهر التجاوز فورًا قبل الحفظ
    }
  });
  form.addEventListener('change', event => { if (event.target.dataset.file) pickFile(event.target); });
  const collator = new Intl.Collator('ar');
  $('#rCountry').innerHTML = COUNTRY_GROUPS.map(({ label, countries }, i) => `<optgroup label="${label}">${(i ? [...countries].sort((a, b) => collator.compare(a.name, b.name)) : countries)
    .map(c => `<option value="${c.id}">${c.name} \u2066+${c.code}\u2069</option>`).join('')}</optgroup>`).join('');
  $('#rCountry').addEventListener('input', syncPhone);
  $('#rPhone').addEventListener('input', syncPhone);
  limitTyping($('#rPhone'), () => phoneCountry().lengths.at(-1));
  limitTyping($('#rIdNumber'), () => ID_NUMBER_MAX);
  $('#rIdNumber').addEventListener('input', syncCustomer);
  $('#customerSearch').addEventListener('input', renderCustomers);
  $('#rGuests').addEventListener('input', renderFiles);
  ['#rRoom', '#rFrom', '#rTo'].forEach(id => $(id).addEventListener('input', syncRental));
  $$('[name="rStatus"]', form).forEach(input => input.addEventListener('change', syncRental));
  $('#fileDialog').addEventListener('close', () => { $('#fileImage').removeAttribute('src'); URL.revokeObjectURL(shownUrl); });
  addEventListener('beforeunload', event => { if (draft.dirty) event.preventDefault(); });
}
