/* تثبيت الموقع كتطبيق مستقل.
   التثبيت متاح فقط عند فتح الموقع من رابط https أو من localhost، وليس من ملف على الجهاز. */

const installBtn = $('#installBtn');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installPrompt = null;

if (location.protocol.startsWith('http') && 'serviceWorker' in navigator) {
  // بعض المتصفحات تمنعه (مثل التصفح الخاص). التطبيق يعمل بدونه، لكن بدون دعم انقطاع الإنترنت.
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// يظهر الزر عندما يؤكد المتصفح أن التثبيت متاح.
addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  installBtn.hidden = false;
});

addEventListener('appinstalled', () => {
  installPrompt = null;
  installBtn.hidden = true;
  toast('تم تثبيت التطبيق.');
});

// متصفحات iPhone وiPad لا تدعم زر التثبيت، فنعرض الخطوات بدلًا منه.
if (isIOS && !installed) installBtn.hidden = false;

installBtn.addEventListener('click', async () => {
  toggleMenu(false);
  if (!installPrompt) {
    ask({ title: 'تثبيت التطبيق', text: 'اضغط زر المشاركة في المتصفح، ثم اختر «إضافة إلى الشاشة الرئيسية».' });
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice;
  // طلب التثبيت يُستخدم مرة واحدة، والمتصفح يرسل طلبًا جديدًا إذا ظل التثبيت متاحًا
  installPrompt = null;
  installBtn.hidden = true;
});
