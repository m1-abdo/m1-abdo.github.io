/* ملاك خيري — الموقع ولوحة التحكم
   يشتغل بدون أي build: ملف واحد، ويقرأ الإعدادات من config.js
   - وضع التجربة (بدون Firebase): البيانات في متصفحك فقط (IndexedDB)
   - الوضع الحقيقي: Firestore للبيانات + Firebase Auth للدخول + Cloudinary للصور والفيديو */
{
'use strict';

/* ---------------- إعدادات وأدوات ---------------- */
const OVR_KEY = 'malakSiteConfig';
const FILE_CFG = window.SITE_CONFIG || {};
const hasFb = c => !!(c && c.firebase && c.firebase.apiKey && c.firebase.projectId);
let OVR = null;
try { OVR = JSON.parse(localStorage.getItem(OVR_KEY) || 'null'); } catch (e) { OVR = null; }
/* config.js هو الأساس. لو فاضي، ممكن يكون فيه ربط تجريبي محفوظ في متصفح صاحبة الموقع بس (من تبويب «الربط») */
const USING_OVR = !hasFb(FILE_CFG) && hasFb(OVR);
const CFG = USING_OVR ? OVR : FILE_CFG;
const LIVE = hasFb(CFG);
const CLD = CFG.cloudinary || {};
const HAS_CLD = !!(CLD.cloudName && CLD.uploadPreset);
const FB_VERSION = '13.2.0';
const GENERIC_FB = 'https://www.facebook.com/';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const icon = (n, c = 'i') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const isHttps = u => typeof u === 'string' && /^https:\/\/\S+$/i.test(u.trim());
/* ملف محلي في مجلد الموقع (مثل "wedding.jpg" أو "images/wedding.jpg") */
const LOCAL_RE = /^(?![\/.])(?!.*\.\.)[^:\\<>"|?*]+\.(webp|jpe?g|png|gif|svg|avif|mp4|webm|mov|m4v)$/i;
const isLocal = u => typeof u === 'string' && LOCAL_RE.test(u.trim());
const isVideoFile = u => isLocal(u) && /\.(mp4|webm|mov|m4v)$/i.test(u);
/* صورة محفوظة في قاعدة البيانات نفسها (Firestore): "fs:<id>" */
const isFs = u => typeof u === 'string' && /^fs:[\w-]+$/.test(u);
const mediaOk = u => typeof u === 'string' && (isHttps(u) || isLocal(u) || isFs(u) || /^data:(image|video)\/[\w.+-]+;base64,/.test(u));
const PREVIEW = {};
const srcOf = u => PREVIEW[u] || (isLocal(u) ? encodeURI(u.trim()) : u);
const num = v => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const norm = s => String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const byOrder = (a, b) => a.order - b.order;
const upsert = (arr, x) => { const i = arr.findIndex(y => y.id === x.id); if (i < 0) arr.push(x); else arr[i] = x; };
const photosTxt = n => n === 1 ? 'صورة واحدة' : n === 2 ? 'صورتين' : n <= 10 ? `${n} صور` : `${n} صورة`;
const countTxt = n => n === 0 ? 'قريباً' : n === 1 ? 'عمل واحد' : n === 2 ? 'عملين' : n <= 10 ? `${n} أعمال` : `${n} عمل`;

const CAT_ICONS = ['video', 'envelope', 'slides', 'diamond', 'phone', 'gift', 'pen', 'camera', 'print', 'star'];
const ICON_NAMES = { video: 'فيديو', envelope: 'دعوة', slides: 'عرض', diamond: 'هوية', phone: 'سوشيال', gift: 'هدية', pen: 'قلم', camera: 'تصوير', print: 'طباعة', star: 'نجمة' };

/* Cloudinary: تصغير وتحسين الصور تلقائياً عند العرض */
const isCld = u => isHttps(u) && /res\.cloudinary\.com\/[^/]+\/(image|video)\/upload\//.test(u);
const cldT = (u, t) => isCld(u) ? u.replace('/upload/', `/upload/${t}/`) : u;
const isCldVideo = u => isHttps(u) && /res\.cloudinary\.com\/[^/]+\/video\/upload\//.test(u);
const cldPoster = u => u.replace('/upload/', '/upload/so_1,w_900,c_limit/').replace(/\.\w+(\?.*)?$/, '.jpg');
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/* خاصية src لأي صورة: رابط، ملف في المجلد، أو صورة من Firestore (تتحمّل بعدين) */
const srcAttr = (u, w) => isFs(u)
  ? `src="${PIXEL}" data-fs="${esc(u.slice(3))}" data-full="${w > 700 ? 1 : 0}"`
  : `src="${esc(srcOf(cldT(u, `f_auto,q_auto,c_limit,w_${w}`)))}"`;
const MEDIA = new Map();
const mediaGet = id => { if (!MEDIA.has(id)) MEDIA.set(id, (store && store.getMedia ? store.getMedia(id) : Promise.resolve(null)).catch(() => null)); return MEDIA.get(id); };
function loadFs(im) {
  const id = im.dataset.fs, full = im.dataset.full === '1';
  mediaGet(full ? id : id + '_t').then(d => d ? d : (full ? null : mediaGet(id))).then(d => { if (d) im.src = d; });
}
const mediaIO = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { mediaIO.unobserve(e.target); loadFs(e.target); } }), { rootMargin: '400px' }) : null;
function hydrateMedia(root = document, eager = false) {
  root.querySelectorAll('img[data-fs]:not([data-fs-on])').forEach(im => { im.dataset.fsOn = '1'; if (mediaIO && !eager) mediaIO.observe(im); else loadFs(im); });
}
function setImg(el, u, w) {
  if (isFs(u)) { el.removeAttribute('data-fs-on'); el.src = PIXEL; el.dataset.fs = u.slice(3); el.dataset.full = w > 700 ? '1' : '0'; hydrateMedia(el.parentElement, true); }
  else { el.removeAttribute('data-fs'); el.src = srcOf(cldT(u, `f_auto,q_auto,c_limit,w_${w}`)); }
}

/* ---------------- المحتوى المبدئي ---------------- */
const DEFAULT_SETTINGS = {
  name: 'ملاك خيري',
  role: 'مصممة جرافيك وهوية بصرية',
  heroTitle: 'دعوات وهويات وعروض تقديمية، بتصميم خاص لك',
  heroText: 'اختار التصميم اللي يعجبك من المعرض وشوف سعره، وتواصل مباشرة على واتساب لتبدأ طلبك.',
  about: 'مصممة جرافيك وهوية بصرية من الزاوية، ليبيا.\nنصمم دعوات الفيديو والدعوات المخصصة والعروض التقديمية والهويات البصرية، بلمسة هادية وتفاصيل مدروسة تخلي كل تصميم يشبه صاحبه.',
  whatsapp: '218934376576',
  waMessage: 'السلام عليكم، حاب نسأل على التصاميم',
  phone: '+218 93 4376576',
  facebook: 'https://www.facebook.com/share/196qrGo4mJ/',
  instagram: '',
  tiktok: '',
  email: 'mlakjynt370@gmail.com',
  location: 'الزاوية، ليبيا',
  currency: 'د.ل'
};
const SEED_CATS = [
  { id: 'video-invites', name: 'دعوات فيديو', icon: 'video', desc: 'فيديو دعوة متحرك بالأسماء والتاريخ والمكان، جاهز للإرسال على واتساب والسوشيال.', order: 1 },
  { id: 'custom-invites', name: 'دعوات مخصصة', icon: 'envelope', desc: 'بطاقات دعوة رقمية أو للطباعة، مصممة خصيصاً لمناسبتك.', order: 2 },
  { id: 'presentations', name: 'عروض تقديمية', icon: 'slides', desc: 'عروض للمشاريع والتخرج والشركات، مرتبة وواضحة وبهوية موحدة.', order: 3 },
  { id: 'identity', name: 'هوية بصرية', icon: 'diamond', desc: 'شعار وألوان وخطوط، وتطبيقها على الكروت والتغليف والسوشيال.', order: 4 },
  { id: 'social', name: 'سوشيال ميديا', icon: 'phone', desc: 'منشورات وستوريات وتجهيز صفحات بنفس هوية مشروعك.', order: 5 }
];
const W = n => `${n}.webp`;
const SEED_ITEMS = [
  { id: 'identity-malak', hint: 'اسم المشروع ونشاطه، الألوان أو الستايل اللي يعجبك، والتطبيقات اللي تحتاجها (كروت، تغليف، سوشيال).', title: 'هوية بصرية متكاملة', cat: 'identity', desc: 'هوية «ملاك خيري»: شعار بالخط العربي الحر، ألوان دافئة، وتطبيقات على الكروت والأكياس وورق التغليف.', feats: ['شعار رئيسي ونسخة مختصرة', 'لوحة ألوان وخطوط معتمدة', 'كرت شخصي وتطبيقات على التغليف', 'ملفات جاهزة للطباعة والسوشيال'], price: 350, from: true, images: [W('logo-caramel'), W('business-cards'), W('paper-bags'), W('wrapping-paper'), W('gift-box'), W('facebook-profile'), W('logo-white'), W('collage')], featured: true },
  { id: 'video-wedding', hint: 'أسماء العرسان، تاريخ ومكان الحفل، رابط القاعة على الخريطة، والموسيقى اللي تحبوها.', title: 'دعوة زفاف فيديو', cat: 'video-invites', desc: 'فيديو دعوة أنيق بالأسماء والتاريخ والمكان، بنسخة طولية للستوري والواتساب.', feats: ['مدة من 30 إلى 60 ثانية', 'موسيقى من اختيارك', 'رابط موقع القاعة على الخريطة', 'تعديلين مجاناً'], price: 80, from: true, featured: true },
  { id: 'invite-card', hint: 'نوع المناسبة، الأسماء، التاريخ والوقت والمكان، ورقمية ولا للطباعة.', title: 'بطاقة دعوة مخصصة', cat: 'custom-invites', desc: 'بطاقة دعوة بتصميم خاص لمناسبتك: زفاف، خطوبة، عقيقة أو تخرج.', feats: ['نسخة رقمية للواتساب', 'نسخة للطباعة عند الطلب', 'خطوط وزخارف تناسب المناسبة'], price: 35, from: true },
  { id: 'presentation', hint: 'موضوع العرض، عدد الشرائح تقريباً، الألوان أو الهوية، وموعد التسليم.', title: 'عرض تقديمي احترافي', cat: 'presentations', desc: 'تصميم عرض لمشروع تخرج أو شركة: قالب موحد، رسوم واضحة، وترتيب يخدم الفكرة.', feats: ['قالب موحد بهويتك', 'أيقونات ورسوم بيانية', 'ملف PowerPoint وPDF'], price: 10, note: 'للشريحة' },
  { id: 'logo-calligraphy', hint: 'الاسم اللي يتكتب بالخط، نشاط المشروع، والألوان المفضلة.', title: 'شعار بالخط العربي', cat: 'identity', desc: 'شعار بالخط العربي الحر، مرسوم بعناية ومحوّل لملف نظيف يكبر بدون ما تخرب جودته.', feats: ['3 مقترحات أولية', 'تعديلات لين الاعتماد', 'ملفات PNG وSVG وPDF'], price: 150, from: true, images: [W('logo-white'), W('logo-caramel')] },
  { id: 'business-card', hint: 'الاسم والمسمى، أرقام التواصل والإيميل والحسابات، وهل عندك شعار جاهز.', title: 'كرت شخصي', cat: 'identity', desc: 'كرت شخصي بوجهين متناسق مع الهوية، مع رمز QR لبياناتك.', feats: ['تصميم وجهين', 'رمز QR', 'ملف جاهز للمطبعة'], price: 60, images: [W('business-cards')] },
  { id: 'packaging', hint: 'نوع التغليف (أكياس، ورق، علب)، المقاسات، والكمية المتوقعة.', title: 'تغليف وأكياس بالهوية', cat: 'identity', desc: 'ورق تغليف وأكياس وعلب تحمل شعارك، تخلي كل طلب يوصل بشكل مميز.', feats: ['نقشة متكررة من الشعار', 'مقاسات حسب المطبعة', 'بروفة رقمية قبل الطباعة'], price: null, images: [W('paper-bags'), W('wrapping-paper'), W('gift-box')] },
  { id: 'video-graduation', hint: 'اسم الخريج وتخصصه، الجامعة، وتاريخ ومكان الحفل.', title: 'دعوة تخرج فيديو', cat: 'video-invites', desc: 'فيديو قصير لحفل التخرج بالاسم والتخصص والموعد.', feats: ['مدة حتى 30 ثانية', 'صورة الخريج اختيارية', 'نسخة مربعة وطولية'], price: 60 },
  { id: 'social-page', hint: 'اسم الصفحة ونشاطها، الألوان، وعدد قوالب المنشورات اللي تحتاجها.', title: 'تجهيز صفحة فيسبوك', cat: 'social', desc: 'صورة غلاف وبروفايل وقوالب منشورات بنفس الهوية.', feats: ['غلاف وبروفايل', '5 قوالب منشورات', 'أغلفة للهايلايت'], price: 120, from: true, images: [W('facebook-profile')] }
].map((x, i) => ({ ...x, order: i + 1, visible: true, sample: true }));
const DEFAULT_HINT = 'مثلاً: الأسماء، التاريخ والمكان، الألوان اللي تحبها، وأي تفاصيل ثانية.';
const seedState = () => ({ settings: { ...DEFAULT_SETTINGS }, categories: clone(SEED_CATS), items: clone(SEED_ITEMS) });
/* المحتوى الأساسي: من ملف content.js، ولو مش موجود من المحتوى المبدئي اللي فوق */
const FILE_CONTENT = (window.SITE_CONTENT && typeof window.SITE_CONTENT === 'object') ? window.SITE_CONTENT : null;
const withOrder = arr => (Array.isArray(arr) ? arr : []).map((x, i) => ({ ...x, order: x.order != null ? x.order : i + 1 }));
const baseState = () => FILE_CONTENT
  ? { settings: clone(FILE_CONTENT.settings || {}), categories: withOrder(clone(FILE_CONTENT.categories || [])), items: withOrder(clone(FILE_CONTENT.items || [])) }
  : seedState();
const hashOf = o => { const t = JSON.stringify(o); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + t.length; };
const FILE_HASH = hashOf(baseState());

/* ---------------- تطبيع البيانات ---------------- */
function normSettings(s) {
  const o = { ...DEFAULT_SETTINGS };
  if (s) for (const k of Object.keys(DEFAULT_SETTINGS)) if (typeof s[k] === 'string') o[k] = s[k];
  return o;
}
function normItem(x) {
  return {
    id: String(x.id || uid()), title: String(x.title || ''), cat: String(x.cat || ''), desc: String(x.desc || ''),
    feats: Array.isArray(x.feats) ? x.feats.map(String).filter(Boolean) : [],
    price: num(x.price), old: num(x.old), from: !!x.from, note: String(x.note || ''), hint: String(x.hint || ''),
    images: Array.isArray(x.images) ? x.images.filter(mediaOk) : [],
    video: typeof x.video === 'string' ? x.video : '',
    visible: x.visible !== false, featured: !!x.featured, order: Number(x.order) || 0, sample: !!x.sample
  };
}
const normCat = c => ({ id: String(c.id), name: String(c.name || ''), icon: CAT_ICONS.includes(c.icon) ? c.icon : 'diamond', desc: String(c.desc || ''), order: Number(c.order) || 0 });

let DB = { settings: { ...DEFAULT_SETTINGS }, categories: [], items: [] };
let settingsMissing = false;
function setDB(d) {
  settingsMissing = !(d && d.settings);
  DB = {
    settings: normSettings(d && d.settings),
    categories: ((d && d.categories) || []).map(normCat).sort(byOrder),
    items: ((d && d.items) || []).map(normItem).sort(byOrder)
  };
}

/* ---------------- تخزين وضع التجربة (IndexedDB) ---------------- */
const MEM = {};
const IDB = {
  db: null,
  async open() {
    if (this.db) return this.db;
    this.db = await new Promise((res, rej) => {
      const r = indexedDB.open('malak-site', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return this.db;
  },
  async get(k) {
    try {
      const db = await this.open();
      return await new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    } catch (e) { return MEM[k]; }
  },
  async set(k, v) {
    MEM[k] = v;
    try {
      const db = await this.open();
      await new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    } catch (e) { /* يكمل في الذاكرة */ }
  }
};
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return MEM['s_' + k] || null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { MEM['s_' + k] = v; } },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) { delete MEM['s_' + k]; } }
};

function demoStore() {
  /* وضع الملفات: الزوار يشوفوا content.js. تعديلات لوحة التحكم تنحفظ كمسودة في متصفحك
     لين تنزّلي content.js الجديد. لو تعدّل content.js (من VS Code) المسودة القديمة تنلغى. */
  let state, draft = false, dropped = false;
  const save = async () => { draft = true; await IDB.set('draft', { base: FILE_HASH, state }); };
  return {
    mode: 'demo',
    async load() {
      const d = await IDB.get('draft');
      if (d && d.base === FILE_HASH && d.state) { state = d.state; draft = true; }
      else { dropped = !!(d && d.state); state = baseState(); draft = false; if (d) await IDB.set('draft', null); }
      return clone(state);
    },
    hasDraft: () => draft,
    droppedDraft: () => { const x = dropped; dropped = false; return x; },
    snapshot: () => clone(state),
    async saveItem(it) { upsert(state.items, clone(it)); await save(); },
    async saveItems(list) { list.forEach(it => upsert(state.items, clone(it))); await save(); },
    async deleteItem(id) { state.items = state.items.filter(x => x.id !== id); await save(); },
    async saveCategory(c) { upsert(state.categories, clone(c)); await save(); },
    async deleteCategory(id) { state.categories = state.categories.filter(x => x.id !== id); await save(); },
    async saveSettings(st) { state.settings = clone(st); await save(); },
    async reset() { state = baseState(); draft = false; await IDB.set('draft', null); return clone(state); },
    async login() { ss.set('demoAuth', '1'); return { email: 'demo' }; },
    async logout() { ss.del('demoAuth'); },
    async resetPassword() { throw new Error('النسخة هذي بدون قاعدة بيانات، فما فيش كلمة سر. اضغطي «دخول» على طول.'); },
    async currentUser() { return ss.get('demoAuth') ? { email: 'وضع الملفات' } : null; },
    async upload(file, onProg) {
      /* بدون قاعدة بيانات: الملف لازم يكون في مجلد الموقع، ونحفظوا اسمه بس */
      PREVIEW[file.name] = URL.createObjectURL(file);
      onProg && onProg(1);
      return file.name;
    }
  };
}

/* ---------------- الوضع الحقيقي (Firebase + Cloudinary) ---------------- */
async function remoteStore() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
  const [A, F, U] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-firestore.js'), import(base + 'firebase-auth.js')]);
  const app = A.initializeApp(CFG.firebase);
  const db = F.getFirestore(app);
  const auth = U.getAuth(app);
  const authReady = new Promise(r => { const off = U.onAuthStateChanged(auth, u => { off(); r(u); }); });
  const plain = o => JSON.parse(JSON.stringify(o));
  return {
    mode: 'live',
    async load() {
      const [s, c, i] = await Promise.all([
        F.getDoc(F.doc(db, 'settings', 'site')),
        F.getDocs(F.collection(db, 'categories')),
        F.getDocs(F.collection(db, 'items'))
      ]);
      return {
        settings: s.exists() ? s.data() : null,
        categories: c.docs.map(d => ({ ...d.data(), id: d.id })),
        items: i.docs.map(d => ({ ...d.data(), id: d.id }))
      };
    },
    saveItem: it => F.setDoc(F.doc(db, 'items', it.id), plain(it)),
    async saveItems(list) { const b = F.writeBatch(db); list.forEach(it => b.set(F.doc(db, 'items', it.id), plain(it))); await b.commit(); },
    deleteItem: id => F.deleteDoc(F.doc(db, 'items', id)),
    saveCategory: c => F.setDoc(F.doc(db, 'categories', c.id), plain(c)),
    deleteCategory: id => F.deleteDoc(F.doc(db, 'categories', id)),
    saveSettings: s => F.setDoc(F.doc(db, 'settings', 'site'), plain(s)),
    async importSeed(withSettings) {
      const b = F.writeBatch(db), s = baseState();
      s.categories.map(normCat).forEach(c => b.set(F.doc(db, 'categories', c.id), plain(c)));
      s.items.map(normItem).forEach(it => b.set(F.doc(db, 'items', it.id), plain(it)));
      if (withSettings) b.set(F.doc(db, 'settings', 'site'), plain(normSettings(s.settings)));
      await b.commit();
    },
    async getMedia(id) { const d = await F.getDoc(F.doc(db, 'media', id)); return d.exists() ? d.data().data : null; },
    async deleteMedia(ids) { const b = F.writeBatch(db); ids.forEach(id => { b.delete(F.doc(db, 'media', id)); b.delete(F.doc(db, 'media', id + '_t')); }); await b.commit(); },
    async uploadFs(file, onProg) {
      if (!file.type.startsWith('image/')) throw new Error(VIDEO_MSG);
      const id = 'm' + uid();
      onProg && onProg(0.15);
      const full = await dataUrlUnder(file, 1600, 0.82, 900000);
      onProg && onProg(0.5);
      const thumb = await dataUrlUnder(file, 640, 0.78, 200000);
      onProg && onProg(0.75);
      const b = F.writeBatch(db), at = Date.now();
      b.set(F.doc(db, 'media', id), { data: full, at });
      b.set(F.doc(db, 'media', id + '_t'), { data: thumb, at });
      await b.commit();
      MEDIA.set(id, Promise.resolve(full)); MEDIA.set(id + '_t', Promise.resolve(thumb));
      onProg && onProg(1);
      return 'fs:' + id;
    },
    login: (e, p) => U.signInWithEmailAndPassword(auth, e, p).then(r => r.user),
    logout: () => U.signOut(auth),
    resetPassword: e => U.sendPasswordResetEmail(auth, e),
    currentUser: () => authReady.then(() => auth.currentUser),
    upload(file, onProg) { return HAS_CLD ? cloudinaryUpload(file, onProg) : this.uploadFs(file, onProg); }
  };
}
const VIDEO_MSG = 'رفع ملفات الفيديو يحتاج Cloudinary. حطي رابط يوتيوب أو درايف أو تيك توك، أو ارفعي الفيديو لـ GitHub واكتبي اسمه في خانة «رابط».';
async function dataUrlUnder(file, max, q, limit) {
  let m = max, qq = q;
  for (let i = 0; i < 7; i++) {
    const d = await resizeImage(file, m, qq, false);
    if (d.length <= limit) return d;
    m = Math.round(m * 0.8); qq = Math.max(0.5, qq - 0.06);
  }
  throw new Error('الصورة كبيرة بزاف، جرّبي صورة أصغر');
}

async function cloudinaryUpload(file, onProg) {
  if (!HAS_CLD) throw new Error('رفع الملفات يحتاج إعداد Cloudinary في config.js');
  const isVideo = file.type.startsWith('video/');
  let body = file;
  if (!isVideo && file.size > 4e6) body = await resizeImage(file, 2400, 0.9, true);
  if (isVideo && file.size > 100e6) throw new Error('الفيديو أكبر من 100MB، صغّريه قبل الرفع');
  const fd = new FormData();
  fd.append('file', body);
  fd.append('upload_preset', CLD.uploadPreset);
  if (CLD.folder) fd.append('folder', CLD.folder);
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLD.cloudName)}/${isVideo ? 'video' : 'image'}/upload`);
    x.upload.onprogress = e => e.lengthComputable && onProg && onProg(e.loaded / e.total);
    x.onload = () => {
      let r = {};
      try { r = JSON.parse(x.responseText); } catch (e) { /* */ }
      if (x.status < 300 && r.secure_url) res(r.secure_url);
      else rej(new Error((r.error && r.error.message) ? 'Cloudinary: ' + r.error.message : 'فشل الرفع'));
    };
    x.onerror = () => rej(new Error('مشكلة في الاتصال أثناء الرفع'));
    x.send(fd);
  });
}

function readDataURL(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('الملف ما تقراش')); r.readAsDataURL(file); });
}
function resizeImage(file, max, q, asBlob) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      if (asBlob) c.toBlob(b => b ? res(b) : rej(new Error('تعذّر تجهيز الصورة')), 'image/jpeg', q);
      else { let out = c.toDataURL('image/webp', q); if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q); res(out); }
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('الصورة ما تفتحتش، جرّبي صيغة JPG أو PNG')); };
    im.src = url;
  });
}

function errMsg(e) {
  const c = (e && e.code) || '';
  if (/permission-denied/.test(c)) return 'ما عندكش صلاحية الحفظ. تأكدي إن إيميلك مكتوب في قواعد Firestore.';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return 'البريد أو كلمة السر غلط';
  if (/too-many-requests/.test(c)) return 'محاولات كثيرة، استني شوية وجرّبي من جديد';
  if (/unavailable|network/.test(c)) return 'مشكلة في الاتصال بالإنترنت';
  return (e && e.message) || 'صار خطأ، جرّبي من جديد';
}

/* ---------------- نصوص مساعدة ---------------- */
const cur = () => DB.settings.currency || 'د.ل';
const catOf = id => DB.categories.find(c => c.id === id);
const catName = id => (catOf(id) || {}).name || 'أخرى';
const catIcon = id => (catOf(id) || {}).icon || 'diamond';
const visibleItems = () => DB.items.filter(i => i.visible);
const coverOf = it => it.images[0] || (isCldVideo(it.video) ? cldPoster(it.video) : '');
function priceText(it) {
  if (it.price == null) return 'السعر حسب الطلب';
  return `${it.from ? 'يبدأ من ' : ''}${fmt(it.price)} ${cur()}${it.note ? ' ' + it.note : ''}`;
}
function priceHTML(it) {
  if (it.price == null) return '<span class="price ask">السعر حسب الطلب</span>';
  return `<span class="price">${it.from ? '<small>يبدأ من</small>' : ''}${it.old != null && it.old > it.price ? `<s>${fmt(it.old)}</s>` : ''}<b>${fmt(it.price)}</b><small>${esc(cur())}${it.note ? ' ' + esc(it.note) : ''}</small></span>`;
}
function waNumber() {
  let d = String(DB.settings.whatsapp || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  return d;
}
const waHref = text => waNumber() ? `https://wa.me/${waNumber()}?text=${encodeURIComponent(text || '')}` : '';
const pageBase = () => location.href.split('#')[0];
const itemUrl = id => pageBase() + '#w-' + id;
const fmtDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d;
function orderMessage(it, f) {
  const l = ['السلام عليكم، حاب نطلب تصميم:', `• التصميم: ${it.title}`, `• الخدمة: ${catName(it.cat)}`];
  if (it.price != null) l.push(`• السعر المعروض: ${priceText(it)}`);
  if (f.name) l.push(`• الاسم: ${f.name}`);
  if (f.date) l.push(`• التاريخ: ${fmtDate(f.date)}`);
  if (f.notes) l.push('', 'الملاحظات:', f.notes);
  if (/^https:/.test(location.href)) l.push('', `رابط التصميم: ${itemUrl(it.id)}`);
  return l.join('\n');
}
const prettyUrl = u => u.replace(/^https:\/\/(www\.)?/i, '').replace(/\/+$/, '');
function phHTML(it, k) {
  const v = k != null ? k : Math.max(0, DB.categories.findIndex(c => c.id === it.cat)) % 4;
  return `<div class="ph ph-${v}"><svg class="ph-logo" viewBox="0 0 796 1197" aria-hidden="true"><use href="#logo-mark"/></svg><span class="ph-ic">${icon(catIcon(it.cat))}</span><b>${esc(it.title)}</b></div>`;
}
function setHash(h) { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (e) { /* */ } }

let tt;
function toast(m, bad) {
  const t = $('#toast');
  t.textContent = m; t.classList.toggle('bad', !!bad); t.classList.add('show');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), bad ? 4200 : 2600);
}

/* ---------------- الموقع العام ---------------- */
let activeCat = 'all', query = '';

function renderSettings() {
  const s = DB.settings;
  $$('[data-s]').forEach(el => { const v = s[el.dataset.s]; if (typeof v === 'string' && v.trim()) el.textContent = v; });
  const wa = waHref(s.waMessage);
  $$('[data-wa]').forEach(a => { a.hidden = !wa; if (wa) a.href = wa; });
  $$('[data-fb]').forEach(a => { const ok = isHttps(s.facebook); a.hidden = !ok; if (ok) a.href = s.facebook; });
  if (!$('#site').hidden) document.title = `${s.name} · تصاميم`;
}

function renderHero() {
  $('#heroCats').innerHTML = DB.categories.map(c => `<button type="button" data-cat="${esc(c.id)}">${icon(c.icon)}${esc(c.name)}</button>`).join('');
  const pool = [];
  const its = visibleItems().slice().sort((a, b) => (b.featured - a.featured) || a.order - b.order);
  for (const it of its) for (const u of it.images.slice(1).concat(it.images.slice(0, 1))) if (!pool.includes(u)) pool.push(u);
  [['#hc1', pool[0]], ['#hc2', pool[1]]].forEach(([sel, u]) => {
    const el = $(sel); el.parentElement.hidden = !u;
    if (u) setImg(el, u, 600);
  });
}

function renderServices() {
  const vis = visibleItems();
  $('#svcGrid').innerHTML = DB.categories.map(c => {
    const its = vis.filter(i => i.cat === c.id);
    const prices = its.map(i => i.price).filter(p => p != null);
    const min = prices.length ? Math.min(...prices) : null;
    return `<button class="svc" type="button" data-cat="${esc(c.id)}">
      <span class="svc-ic">${icon(c.icon)}</span>
      <h3>${esc(c.name)}</h3>
      <p>${esc(c.desc)}</p>
      <span class="svc-foot"><span>${min != null ? `يبدأ من <b>${fmt(min)}</b> ${esc(cur())}` : 'السعر حسب الطلب'}</span><span class="cnt">${countTxt(its.length)}</span></span>
    </button>`;
  }).join('');
}

function renderChips() {
  const vis = visibleItems();
  const chips = [{ id: 'all', name: 'الكل', n: vis.length }].concat(DB.categories.map(c => ({ id: c.id, name: c.name, n: vis.filter(i => i.cat === c.id).length })));
  if (activeCat !== 'all' && !catOf(activeCat)) activeCat = 'all';
  $('#chips').innerHTML = chips.map(c => `<button class="chip" type="button" data-chip="${esc(c.id)}" aria-pressed="${c.id === activeCat}">${esc(c.name)} <small>${c.n}</small></button>`).join('');
}

function cardHTML(it) {
  const cov = coverOf(it);
  const duo = it.featured && it.images.length > 1;
  const media = duo
    ? `<span class="duo"><img ${srcAttr(it.images[0], 600)} alt="" loading="lazy" decoding="async"><img ${srcAttr(it.images[1], 600)} alt="" loading="lazy" decoding="async"></span>`
    : cov ? `<img ${srcAttr(cov, 700)} alt="" loading="lazy" decoding="async">` : phHTML(it);
  const canOrder = !!waNumber();
  return `<article class="card${it.featured ? ' feat' : ''}">
    <a class="card-media" href="#w-${esc(it.id)}" data-open="${esc(it.id)}" aria-label="تفاصيل ${esc(it.title)}">
      ${media}
      <span class="pill card-tag">${esc(catName(it.cat))}</span>
      ${it.video ? `<span class="pill card-play">${icon('play')}فيديو</span>` : ''}
      ${it.sample ? '<span class="pill card-sample">مثال</span>' : ''}
      ${it.images.length > 1 && !duo ? `<span class="pill card-count">${icon('image')}${it.images.length}</span>` : ''}
    </a>
    <div class="card-body">
      <h3><a href="#w-${esc(it.id)}" data-open="${esc(it.id)}">${esc(it.title)}</a></h3>
      <div class="card-row">${priceHTML(it)}${canOrder ? `<button class="btn btn-main xs" type="button" data-order="${esc(it.id)}" aria-label="اطلب ${esc(it.title)}"><span class="wa">${icon('whatsapp')}</span><span>اطلب</span></button>` : ''}</div>
    </div>
  </article>`;
}

function renderGrid() {
  const q = norm(query);
  const list = visibleItems().filter(it => (activeCat === 'all' || it.cat === activeCat) && (!q || norm(`${it.title} ${it.desc} ${catName(it.cat)} ${it.feats.join(' ')}`).includes(q)));
  $('#grid').innerHTML = list.map(cardHTML).join('');
  hydrateMedia($('#grid'));
  $('#empty').hidden = list.length > 0;
  $('#emptyTxt').textContent = q ? 'ما لقيتش تصميم بهالاسم، جرّب كلمة ثانية.' : !DB.items.length ? 'الأعمال جاية قريباً.' : 'ما فيش أعمال في هذي الخدمة حالياً.';
  $('#sampleNote').hidden = !list.some(i => i.sample);
}

function renderContact() {
  const s = DB.settings, rows = [], soc = [];
  const wa = waHref(s.waMessage);
  if (wa) { rows.push({ ic: 'whatsapp', l: 'واتساب', v: s.phone || '+' + waNumber(), href: wa, ltr: true }); soc.push(['whatsapp', wa, 'واتساب']); }
  if (isHttps(s.facebook)) { rows.push({ ic: 'facebook', l: 'فيسبوك', v: 'صفحتي على فيسبوك', href: s.facebook }); soc.push(['facebook', s.facebook, 'فيسبوك']); }
  if (isHttps(s.instagram)) { rows.push({ ic: 'instagram', l: 'إنستغرام', v: prettyUrl(s.instagram), href: s.instagram, ltr: true }); soc.push(['instagram', s.instagram, 'إنستغرام']); }
  if (isHttps(s.tiktok)) { rows.push({ ic: 'tiktok', l: 'تيك توك', v: prettyUrl(s.tiktok), href: s.tiktok, ltr: true }); soc.push(['tiktok', s.tiktok, 'تيك توك']); }
  if (s.email) rows.push({ ic: 'mail', l: 'البريد', v: s.email, href: 'mailto:' + s.email, ltr: true });
  if (s.location) rows.push({ ic: 'pin', l: 'المكان', v: s.location });
  $('#contactList').innerHTML = rows.map(r => {
    const inner = `<span class="ci ci-${r.ic}">${icon(r.ic)}</span><span class="cl"><small>${esc(r.l)}</small><b class="${r.ltr ? 'ltr' : ''}">${esc(r.v)}</b></span>`;
    return `<li>${r.href ? `<a href="${esc(r.href)}" target="_blank" rel="noopener">${inner}</a>` : `<span class="row">${inner}</span>`}</li>`;
  }).join('');
  $('#footSocial').innerHTML = soc.map(([ic, h, l]) => `<a class="s-${ic}" href="${esc(h)}" target="_blank" rel="noopener" aria-label="${l}">${icon(ic)}</a>`).join('');
}

function renderPublic() {
  renderSettings(); renderHero(); renderServices(); renderChips(); renderGrid(); renderContact();
}

function pickCat(id) {
  activeCat = id; query = ''; $('#q').value = '';
  renderChips(); renderGrid();
  $('#works').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/* تفاصيل العمل */
let gi = 0, gn = 0, openId = null, galRaf = 0;
/* فيديو فيسبوك: يرجّع الرابط الأصلي للفيديو، حتى لو انلصق رابط المشغّل أو كود التضمين */
function fbHref(u) {
  if (!isHttps(u)) return '';
  try {
    const x = new URL(u);
    if (/(^|\.)facebook\.com$/.test(x.hostname) && x.pathname.startsWith('/plugins/video.php')) { const h = x.searchParams.get('href'); return h && isHttps(h) ? h : ''; }
    if (/(^|\.)(facebook\.com|fb\.watch)$/.test(x.hostname)) return u;
  } catch (e) { /* */ }
  return '';
}
/* لو انلصق كود iframe كامل (من «تضمين» في فيسبوك أو يوتيوب)، ناخدوا منه الرابط بس */
function normalizeVideoInput(v) {
  const m = String(v || '').match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (m) v = m[1].replace(/&amp;/g, '&');
  v = String(v || '').trim();
  if (/facebook\.com\/plugins\/video\.php/.test(v)) return fbHref(v) || v;
  return v;
}
function videoHTML(u) {
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="فيديو" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`;
  const gd = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (gd) return `<iframe src="https://drive.google.com/file/d/${gd[1]}/preview" title="فيديو" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe>`;
  if (/^data:video\//.test(u) || isVideoFile(u)) return `<video src="${esc(srcOf(u))}" controls playsinline preload="metadata"></video>`;
  if (isCldVideo(u)) return `<video src="${esc(cldT(u, 'q_auto').replace(/\.(mov|m4v|avi|mkv|webm)(\?.*)?$/i, '.mp4'))}" poster="${esc(cldPoster(u))}" controls playsinline preload="metadata"></video>`;
  if (isHttps(u) && /\.(mp4|webm|m4v)(\?|$)/i.test(u)) return `<video src="${esc(u)}" controls playsinline preload="metadata"></video>`;
  if (!isHttps(u)) return '';
  const fb = fbHref(u);
  if (fb) return `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(fb)}&show_text=false&width=734" title="فيديو من فيسبوك" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen" allowfullscreen loading="lazy" scrolling="no"></iframe><a class="vid-out" href="${esc(fb)}" target="_blank" rel="noopener">${icon('facebook')}فتح على فيسبوك</a>`;
  const host = /tiktok/i.test(u) ? 'تيك توك' : /instagram/i.test(u) ? 'إنستغرام' : /facebook|fb\.watch/i.test(u) ? 'فيسبوك' : 'الرابط';
  return `<a class="vid-link" href="${esc(u)}" target="_blank" rel="noopener">${icon('play')}<span>شاهد الفيديو على ${host}</span></a>`;
}
function openItem(id, push = true) {
  const it = DB.items.find(x => x.id === id && x.visible);
  if (!it) return;
  openId = id;
  const slides = [];
  if (it.video && videoHTML(it.video)) slides.push(`<div class="slide">${videoHTML(it.video)}</div>`);
  it.images.forEach(u => slides.push(`<div class="slide"><img ${srcAttr(u, 1400)} alt="${esc(it.title)}" decoding="async"></div>`));
  if (!slides.length) slides.push(`<div class="slide">${phHTML(it)}</div>`);
  const gal = $('#gal');
  gal.innerHTML = slides.join('');
  hydrateMedia(gal);
  gn = slides.length; gi = 0;
  $('#galDots').innerHTML = gn > 1 ? Array.from({ length: gn }, (_, k) => `<button type="button" data-g="${k}" aria-label="صورة ${k + 1}"></button>`).join('') : '';
  $('#galPrev').hidden = $('#galNext').hidden = gn < 2;
  $('#itCat').innerHTML = `${icon(catIcon(it.cat))}${esc(catName(it.cat))}`;
  $('#itTitle').textContent = it.title;
  $('#itPrice').innerHTML = priceHTML(it);
  $('#itDesc').textContent = it.desc;
  $('#itDesc').hidden = !it.desc;
  $('#itFeats').innerHTML = it.feats.map(f => `<li>${esc(f)}</li>`).join('');
  $('#itOrder').hidden = !waNumber();
  openOv('#itemOv');
  requestAnimationFrame(() => { gal.scrollLeft = 0; syncGal(); });
  if (push) setHash('w-' + id);
}
function syncGal() {
  $('#galPrev').disabled = gi <= 0;
  $('#galNext').disabled = gi >= gn - 1;
  $$('#galDots button').forEach((b, k) => b.setAttribute('aria-current', String(k === gi)));
}
function goGal(k) {
  k = Math.max(0, Math.min(gn - 1, k));
  const gal = $('#gal');
  const rtl = getComputedStyle(gal).direction === 'rtl';
  gal.scrollTo({ left: (rtl ? -1 : 1) * k * gal.clientWidth, behavior: 'smooth' });
}
function closeItem() {
  if ($('#itemOv').hidden) return;
  closeOv('#itemOv');
  $('#gal').innerHTML = '';
  openId = null;
  if (location.hash.startsWith('#w-')) setHash('');
}

/* الطلب بالملاحظات */
let orderId = null;
const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } };
function openOrder(id) {
  const it = DB.items.find(x => x.id === id && x.visible);
  if (!it || !waNumber()) return;
  orderId = id;
  const cov = coverOf(it);
  $('#odThumb').innerHTML = cov ? `<img ${srcAttr(cov, 200)} alt="">` : icon(catIcon(it.cat));
  hydrateMedia($('#odThumb'), true);
  $('#odCat').innerHTML = `${icon(catIcon(it.cat))}${esc(catName(it.cat))}`;
  $('#odTitle').textContent = it.title;
  $('#odPrice').innerHTML = priceHTML(it);
  $('#odName').value = lsGet('orderName');
  $('#odDate').value = '';
  $('#odNotes').value = '';
  $('#odNotes').placeholder = it.hint || catHint(it.cat);
  updateOrder();
  openOv('#orderOv');
  $('.od-body').scrollTop = 0;
  setTimeout(() => $('#odNotes').focus({ preventScroll: true }), 80);
}
const catHint = () => DEFAULT_HINT;
function orderFields() {
  return { name: $('#odName').value.trim(), date: $('#odDate').value, notes: $('#odNotes').value.trim() };
}
function updateOrder() {
  const it = DB.items.find(x => x.id === orderId);
  if (!it) return;
  const msg = orderMessage(it, orderFields());
  $('#odPreview').textContent = msg;
  $('#odSend').href = waHref(msg);
  $('#odCount').textContent = `${$('#odNotes').value.length} / 1200`;
}
function closeOrder() { closeOv('#orderOv'); orderId = null; }

/* نوافذ */
function openOv(sel) { $(sel).hidden = false; document.body.classList.add('lock'); }
function closeOv(sel) {
  $(sel).hidden = true;
  if ($$('.ov').every(o => o.hidden)) document.body.classList.remove('lock');
}
function askConfirm(msg, ok = 'حذف') {
  return new Promise(res => {
    $('#cfMsg').textContent = msg; $('#cfOk').textContent = ok;
    openOv('#cfOv'); $('#cfNo').focus();
    const done = v => { closeOv('#cfOv'); $('#cfOk').onclick = $('#cfNo').onclick = null; res(v); };
    $('#cfOk').onclick = () => done(true);
    $('#cfNo').onclick = () => done(false);
  });
}

/* ---------------- لوحة التحكم ---------------- */
let store = null, bootErr = null, tab = 'items', catDraft = [], catDeleted = [], ed = null, uploading = false;

async function act(btn, fn, okMsg) {
  if (btn) btn.disabled = true;
  try { await fn(); if (okMsg) toast(okMsg); return true; }
  catch (e) { console.error(e); toast(errMsg(e), true); return false; }
  finally { if (btn) btn.disabled = false; }
}

async function showAdmin() {
  closeItem();
  $('#site').hidden = true; $('#admin').hidden = false;
  document.title = 'لوحة التحكم · ' + DB.settings.name;
  window.scrollTo(0, 0);
  await ready;
  if (location.hash !== '#admin') return;
  const user = store ? await store.currentUser() : null;
  $('#admLogin').hidden = !!user; $('#admApp').hidden = !user;
  if (!user) {
    const demo = !LIVE;
    $('#loginHint').textContent = bootErr ? 'تعذّر الاتصال بقاعدة البيانات. تأكدي من إعدادات config.js والإنترنت.' : 'ادخلي بحسابك باش تضيفي الأعمال وتعدّلي الأسعار.';
    $('#demoChip').hidden = !demo;
    $('#ovrOff').hidden = !USING_OVR;
    if (demo && !$('#lgEmail').value) { $('#lgEmail').value = 'demo@example.com'; $('#lgPass').value = 'demo'; }
    return;
  }
  renderAdmin();
}

function renderAdmin() {
  $('#modeBadge').textContent = LIVE ? 'متصل' : 'وضع الملفات';
  $('#modeBadge').classList.toggle('live', LIVE);
  renderBanners();
  $('#admCat').innerHTML = `<option value="all">كل الخدمات</option>` + DB.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  renderAdmItems(); renderAdmCats(); fillSettings(); renderSetup(); setTab(tab);
}

function renderBanners() {
  const b = [], s = DB.settings;
  if (USING_OVR) b.push(`<div class="banner warn"><p><b>متصلة بقاعدة البيانات في هذا المتصفح بس.</b> باش يشوف الزوار البيانات الحقيقية، نزّلي ملف config.js من تبويب «الربط» وارفعيه على GitHub.</p><button class="btn btn-soft sm" type="button" data-bn="setup">فتح «الربط»</button></div>`);
  if (!LIVE) {
    const dr = store && store.hasDraft && store.hasDraft();
    if (store && store.droppedDraft && store.droppedDraft()) b.push('<div class="banner"><p>لقينا تعديلات جديدة في <code>content.js</code>، والموقع يعرضها توا.</p></div>');
    b.push(`<div class="banner${dr ? ' warn' : ''}"><p><b>وضع الملفات:</b> الموقع يعرض المحتوى من ملف <code>content.js</code>. ${dr ? 'عندك تعديلات هنا ما وصلتش للملف: اضغطي «تنزيل content.js» وحطيه مكان القديم في مجلد الموقع.' : 'عدّليه مباشرة في VS Code، أو عدّلي من هنا ونزّلي الملف الجديد.'}</p><button class="btn btn-main sm" type="button" data-bn="download">تنزيل content.js</button>${dr ? '<button class="btn btn-soft sm" type="button" data-bn="reset">إلغاء التعديلات</button>' : ''}<button class="btn btn-soft sm" type="button" data-bn="setup">ربط قاعدة البيانات</button></div>`);
  }
  if (LIVE && !DB.items.length && !DB.categories.length) b.push(`<div class="banner warn"><p>قاعدة البيانات فاضية. تقدري تبدأي بالمحتوى المبدئي (الخدمات وأمثلة الأعمال) وتعدّليه بعدين.</p><button class="btn btn-main sm" type="button" data-bn="import">استيراد المحتوى المبدئي</button></div>`);
  if (LIVE && !HAS_CLD) b.push('<div class="banner"><p>الصور اللي ترفعيها تنحفظ في قاعدة البيانات نفسها. والفيديوهات حطيها بروابط يوتيوب أو درايف أو تيك توك.</p></div>');
  const fb = (s.facebook || '').replace(/\/+$/, '');
  if (!isHttps(s.facebook) || fb === GENERIC_FB.replace(/\/+$/, '')) b.push(`<div class="banner warn"><p>${isHttps(s.facebook) ? 'زر فيسبوك يفتح الصفحة الرئيسية لفيسبوك، لأن رابط صفحتك لسه ما تحطش.' : 'رابط فيسبوك فاضي، فزر فيسبوك مخفي من الموقع.'}</p><button class="btn btn-soft sm" type="button" data-bn="settings">حطي الرابط</button></div>`);
  if (DB.items.some(i => i.sample)) b.push('<div class="banner"><p>فيه أعمال معلّمة «مثال» بأسعار تجريبية. أول ما تعدّلي أي عمل وتحفظيه، تنشال منه العلامة.</p></div>');
  $('#admBanners').innerHTML = b.join('');
}

function setTab(t) {
  tab = t;
  $$('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('.panel').forEach(p => { p.hidden = p.dataset.panel !== t; });
}

function renderAdmItems() {
  const q = norm($('#admQ').value), c = $('#admCat').value || 'all';
  const list = DB.items.filter(it => (c === 'all' || it.cat === c) && (!q || norm(`${it.title} ${it.desc}`).includes(q)));
  const last = DB.items.length - 1;
  $('#admItems').innerHTML = list.length ? list.map(it => {
    const cov = coverOf(it), idx = DB.items.indexOf(it);
    return `<div class="arow${it.visible ? '' : ' off'}" data-id="${esc(it.id)}">
      ${cov ? `<img class="athumb" ${srcAttr(cov, 160)} alt="">` : `<span class="athumb">${icon(catIcon(it.cat))}</span>`}
      <div class="ainfo"><b>${esc(it.title || 'بدون اسم')}</b><span>${esc(catName(it.cat))} · ${esc(priceText(it))}</span>
        <span class="flags">${it.featured ? '<em class="on">مميز</em>' : ''}${it.visible ? '' : '<em>مخفي</em>'}${it.video ? '<em>فيديو</em>' : ''}${it.images.length ? `<em>${photosTxt(it.images.length)}</em>` : ''}${it.sample ? '<em>مثال</em>' : ''}</span></div>
      <div class="aact">
        <button class="ib" type="button" data-a="up" aria-label="تقديم" title="تقديم" ${idx === 0 ? 'disabled' : ''}>${icon('up')}</button>
        <button class="ib" type="button" data-a="down" aria-label="تأخير" title="تأخير" ${idx === last ? 'disabled' : ''}>${icon('down')}</button>
        <button class="ib" type="button" data-a="feat" aria-pressed="${it.featured}" aria-label="عمل مميز" title="عمل مميز">${icon('star')}</button>
        <button class="ib" type="button" data-a="vis" aria-pressed="${!it.visible}" aria-label="${it.visible ? 'إخفاء من الموقع' : 'إظهار في الموقع'}" title="${it.visible ? 'إخفاء من الموقع' : 'إظهار في الموقع'}">${icon(it.visible ? 'eye' : 'eye-off')}</button>
        <button class="ib" type="button" data-a="edit" aria-label="تعديل" title="تعديل">${icon('pen')}</button>
        <button class="ib danger" type="button" data-a="del" aria-label="حذف" title="حذف">${icon('trash')}</button>
      </div>
    </div>`;
  }).join('') : `<div class="empty"><svg viewBox="0 0 796 1197" aria-hidden="true"><use href="#logo-mark"/></svg><p>${DB.items.length ? 'ما فيش نتائج.' : 'ما فيش أعمال لسه. اضغطي «إضافة عمل جديد».'}</p></div>`;
  hydrateMedia($('#admItems'), true);
}

async function itemAction(a, id, btn) {
  const i = DB.items.findIndex(x => x.id === id);
  if (i < 0) return;
  const it = DB.items[i];
  if (a === 'edit') return openEditor(id);
  if (a === 'del') {
    if (!await askConfirm(`تحذفي «${it.title}»؟ الحذف نهائي.`)) return;
    await act(btn, async () => {
      await store.deleteItem(id); DB.items.splice(i, 1);
      const orphan = it.images.filter(isFs).map(u => u.slice(3)).filter(m => !DB.items.some(x => x.images.includes('fs:' + m)));
      if (orphan.length && store.deleteMedia) store.deleteMedia(orphan).catch(() => {});
    }, 'تم الحذف');
  } else if (a === 'feat' || a === 'vis') {
    const nx = { ...it, [a === 'feat' ? 'featured' : 'visible']: a === 'feat' ? !it.featured : !it.visible };
    await act(btn, async () => { await store.saveItem(nx); DB.items[i] = nx; }, a === 'vis' ? (nx.visible ? 'ظاهر للزوار' : 'مخفي من الموقع') : (nx.featured ? 'صار مميز' : 'شلنا التمييز'));
  } else if (a === 'up' || a === 'down') {
    const j = i + (a === 'up' ? -1 : 1);
    if (j < 0 || j >= DB.items.length) return;
    const arr = DB.items.slice();
    [arr[i], arr[j]] = [arr[j], arr[i]];
    const changed = [];
    arr.forEach((x, k) => { if (x.order !== k + 1) changed.push({ ...x, order: k + 1 }); });
    await act(btn, async () => { await store.saveItems(changed); changed.forEach(x => upsert(arr, x)); DB.items = arr.map(x => changed.find(c => c.id === x.id) || x); });
  }
  renderAdmItems(); renderBanners(); renderPublic();
}

/* محرر العمل */
function openEditor(id) {
  if (!DB.categories.length) { toast('زيدي خدمة واحدة على الأقل قبل الأعمال', true); setTab('cats'); return; }
  const src = id ? DB.items.find(x => x.id === id) : null;
  ed = src ? clone(src) : normItem({ id: uid(), cat: ($('#admCat').value !== 'all' && $('#admCat').value) || DB.categories[0].id, visible: true, order: DB.items.reduce((m, x) => Math.max(m, x.order), 0) + 1 });
  $('#edTitle').textContent = src ? 'تعديل العمل' : 'عمل جديد';
  $('#eCat').innerHTML = DB.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  $('#eTitle').value = ed.title; $('#eCat').value = catOf(ed.cat) ? ed.cat : DB.categories[0].id;
  $('#eDesc').value = ed.desc; $('#eFeats').value = ed.feats.join('\n'); $('#eHint').value = ed.hint;
  $('#ePrice').value = ed.price ?? ''; $('#eOld').value = ed.old ?? ''; $('#eNote').value = ed.note; $('#eFrom').checked = ed.from;
  $('#eVisible').checked = ed.visible; $('#eFeatured').checked = ed.featured;
  const vm = !ed.video ? 'none' : (isCldVideo(ed.video) || isVideoFile(ed.video) || ed.video.startsWith('data:video') ? 'upload' : 'link');
  ed.upVideo = vm === 'upload' ? ed.video : '';
  $('#eVidUrl').value = vm === 'link' ? ed.video : '';
  setVMode(vm); vidState(); renderEdImgs(); prog('');
  $('#eImgUrl').value = '';
  openOv('#editOv');
  $('.ed-body').scrollTop = 0;
  setTimeout(() => $('#eTitle').focus(), 60);
}
function renderEdImgs() {
  $('#eImgs').innerHTML = ed.images.map((u, i) => `<div class="thumb"><img ${srcAttr(u, 300)} alt="">${i === 0 ? '<span class="cover">الغلاف</span>' : ''}
    <div class="tb">${i > 0 ? `<button type="button" data-img="cover" data-i="${i}" title="خليها الغلاف" aria-label="خليها الغلاف">${icon('star')}</button>` : '<span></span>'}<button type="button" data-img="del" data-i="${i}" title="شيل الصورة" aria-label="شيل الصورة">${icon('trash')}</button></div></div>`).join('');
  hydrateMedia($('#eImgs'), true);
}
const prog = t => { $('#eProg').hidden = !t; $('#eProg').textContent = t; };
const getVMode = () => ($('input[name=vmode]:checked') || {}).value || 'none';
function setVMode(m) {
  $$('input[name=vmode]').forEach(r => { r.checked = r.value === m; });
  $$('.vbox').forEach(b => { b.hidden = b.dataset.v !== m; });
}
function vidState() {
  $('#eVidState').textContent = ed.upVideo ? (LIVE ? 'فيه فيديو مرفوع. اختاري ملف ثاني لو تبي تبدّليه.' : `الفيديو: ${ed.upVideo} (لازم يكون في مجلد الموقع)`) : (LIVE && !HAS_CLD ? 'رفع ملفات الفيديو مش متاح بدون Cloudinary: استعملي «رابط» (يوتيوب، درايف، تيك توك) أو اسم فيديو مرفوع على GitHub.' : 'ما فيش فيديو مرفوع.');
}
async function addImageFiles(files) {
  const list = [...files].filter(f => f.type.startsWith('image/'));
  if (!list.length || uploading) return;
  uploading = true;
  for (let k = 0; k < list.length; k++) {
    const label = list.length > 1 ? `جاري رفع الصورة ${k + 1} من ${list.length}` : 'جاري رفع الصورة';
    prog(label + '…');
    try {
      const url = await store.upload(list[k], p => prog(`${label}… ${Math.round(p * 100)}%`));
      ed.images.push(url); renderEdImgs();
    } catch (e) { toast(errMsg(e), true); }
  }
  uploading = false; prog('');
  if (!LIVE) toast(list.length > 1 ? 'تمام. انسخي الصور لمجلد الموقع جنب index.html بنفس أسمائها' : `تمام. انسخي «${list[0].name}» لمجلد الموقع جنب index.html`);
}
async function addVideoFile(file) {
  if (!file || uploading) return;
  if (LIVE && !HAS_CLD) { toast(VIDEO_MSG, true); setVMode('link'); return; }
  uploading = true;
  prog('جاري رفع الفيديو…');
  try { ed.upVideo = await store.upload(file, p => prog(`جاري رفع الفيديو… ${Math.round(p * 100)}%`)); toast(LIVE ? 'تم رفع الفيديو' : `تمام. انسخي «${file.name}» لمجلد الموقع جنب index.html`); }
  catch (e) { toast(errMsg(e), true); }
  uploading = false; prog(''); vidState();
}
async function saveEditor(e) {
  e.preventDefault();
  if (uploading) { toast('استني لين يكمل الرفع'); return; }
  const title = $('#eTitle').value.trim();
  if (!title) { toast('اكتبي اسم العمل', true); $('#eTitle').focus(); return; }
  const vm = getVMode();
  let video = '';
  if (vm === 'link') {
    video = normalizeVideoInput($('#eVidUrl').value);
    $('#eVidUrl').value = video;
    if (video && !isHttps(video) && !isVideoFile(video)) { toast('حطي رابط يبدأ بـ https://، أو اسم ملف فيديو مثل wedding.mp4', true); $('#eVidUrl').focus(); return; }
  } else if (vm === 'upload') video = ed.upVideo || '';
  const price = $('#ePrice').value, old = $('#eOld').value;
  if ((price !== '' && Number(price) < 0) || (old !== '' && Number(old) < 0)) { toast('السعر لازم يكون رقم موجب', true); return; }
  const item = normItem({
    ...ed, title, cat: $('#eCat').value, desc: $('#eDesc').value.trim(),
    feats: $('#eFeats').value.split('\n').map(s => s.trim()).filter(Boolean), hint: $('#eHint').value.trim(),
    price, old, note: $('#eNote').value.trim(), from: $('#eFrom').checked,
    visible: $('#eVisible').checked, featured: $('#eFeatured').checked, video, sample: false
  });
  const ok = await act($('#eSave'), async () => { await store.saveItem(item); upsert(DB.items, item); DB.items.sort(byOrder); }, 'تم الحفظ');
  if (!ok) return;
  closeOv('#editOv'); ed = null;
  renderAdmItems(); renderBanners(); renderPublic();
}

/* الخدمات */
function renderAdmCats() { catDraft = clone(DB.categories); catDeleted = []; drawCats(); }
function drawCats() {
  const last = catDraft.length - 1;
  $('#admCats').innerHTML = catDraft.map((c, i) => {
    const n = DB.items.filter(x => x.cat === c.id).length;
    return `<div class="crow" data-i="${i}">
      <select data-k="icon" aria-label="أيقونة الخدمة">${CAT_ICONS.map(k => `<option value="${k}"${k === c.icon ? ' selected' : ''}>${ICON_NAMES[k]}</option>`).join('')}</select>
      <input data-k="name" value="${esc(c.name)}" placeholder="اسم الخدمة" aria-label="اسم الخدمة" maxlength="40">
      <input data-k="desc" value="${esc(c.desc)}" placeholder="وصف قصير يظهر تحت الاسم" aria-label="وصف الخدمة" maxlength="160">
      <div class="aact"><span class="cnt">${countTxt(n).replace('قريباً', 'بدون أعمال')}</span>
        <button class="ib" type="button" data-c="up" aria-label="تقديم" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button>
        <button class="ib" type="button" data-c="down" aria-label="تأخير" ${i === last ? 'disabled' : ''}>${icon('down')}</button>
        <button class="ib danger" type="button" data-c="del" aria-label="حذف الخدمة">${icon('trash')}</button>
      </div>
    </div>`;
  }).join('') || '<p class="muted">ما فيش خدمات. اضغطي «إضافة خدمة».</p>';
}
async function catAction(a, i) {
  const c = catDraft[i];
  if (a === 'up' || a === 'down') {
    const j = i + (a === 'up' ? -1 : 1);
    if (j < 0 || j >= catDraft.length) return;
    [catDraft[i], catDraft[j]] = [catDraft[j], catDraft[i]];
  } else if (a === 'del') {
    const n = DB.items.filter(x => x.cat === c.id).length;
    if (n) { toast(`الخدمة فيها ${countTxt(n)}. انقليهم لخدمة ثانية أو احذفيهم أول.`, true); return; }
    if (!await askConfirm(`تحذفي خدمة «${c.name || 'بدون اسم'}»؟ الحذف يتم لما تضغطي «حفظ الخدمات».`)) return;
    if (DB.categories.some(x => x.id === c.id)) catDeleted.push(c.id);
    catDraft.splice(i, 1);
  }
  drawCats();
}
async function saveCats(btn) {
  if (catDraft.some(c => !c.name.trim())) { toast('كل خدمة لازم يكون عندها اسم', true); return; }
  const list = catDraft.map((c, k) => normCat({ ...c, name: c.name.trim(), desc: c.desc.trim(), order: k + 1 }));
  const changed = list.filter(c => JSON.stringify(c) !== JSON.stringify(DB.categories.find(x => x.id === c.id)));
  const ok = await act(btn, async () => {
    for (const c of changed) await store.saveCategory(c);
    for (const id of catDeleted) await store.deleteCategory(id);
  }, changed.length || catDeleted.length ? 'تم حفظ الخدمات' : 'ما فيش تغييرات');
  if (!ok) return;
  DB.categories = list;
  renderAdmin(); renderPublic();
}

/* الإعدادات */
function fillSettings() {
  const f = $('#setForm');
  Object.keys(DEFAULT_SETTINGS).forEach(k => { if (f.elements[k]) f.elements[k].value = DB.settings[k] || ''; });
}
async function saveSettings(e) {
  e.preventDefault();
  const f = $('#setForm'), s = {};
  Object.keys(DEFAULT_SETTINGS).forEach(k => { s[k] = f.elements[k] ? f.elements[k].value.trim() : DB.settings[k]; });
  let wa = s.whatsapp.replace(/\D/g, '');
  if (wa.startsWith('00')) wa = wa.slice(2);
  if (/^0\d{9}$/.test(wa)) wa = '218' + wa.slice(1);
  if (wa && wa.length < 9) { toast('رقم الواتساب ناقص. اكتبيه بالمفتاح الدولي مثل 218934376576', true); f.elements.whatsapp.focus(); return; }
  s.whatsapp = wa;
  for (const k of ['facebook', 'instagram', 'tiktok']) {
    if (s[k] && !isHttps(s[k])) {
      if (/^(www\.)?(facebook|fb|instagram|tiktok)\.com\//i.test(s[k])) s[k] = 'https://' + s[k];
      else { toast('الروابط لازم تبدأ بـ https://', true); f.elements[k].focus(); return; }
    }
  }
  if (!s.name) s.name = DEFAULT_SETTINGS.name;
  if (!s.currency) s.currency = DEFAULT_SETTINGS.currency;
  const ok = await act(f.querySelector('[type=submit]'), async () => { await store.saveSettings(s); DB.settings = normSettings(s); settingsMissing = false; }, 'تم حفظ الإعدادات');
  if (ok) { fillSettings(); renderBanners(); renderPublic(); }
}

/* ---------------- ملف content.js ---------------- */
const SETTING_NOTES = { name: 'الاسم اللي يظهر في الموقع', role: 'الوصف المهني تحت الاسم', heroTitle: 'العنوان الكبير في أول الصفحة', heroText: 'النص تحت العنوان', about: 'نبذة «عن»، و\\n = سطر جديد', whatsapp: 'رقم واتساب بالمفتاح الدولي من غير + ولا مسافات', waMessage: 'رسالة زر التواصل العام', phone: 'الرقم كما يظهر للزوار', facebook: 'رابط صفحة فيسبوك', instagram: 'رابط إنستغرام (اختياري)', tiktok: 'رابط تيك توك (اختياري)', email: 'البريد الإلكتروني', location: 'المدينة', currency: 'العملة' };
function contentFileText(st) {
  const J = v => JSON.stringify(v);
  const s0 = normSettings(st.settings), keys = Object.keys(DEFAULT_SETTINGS);
  const cats = (st.categories || []).map(normCat).sort(byOrder), its = (st.items || []).map(normItem).sort(byOrder);
  const L = [`/*
  محتوى موقع ${s0.name}
  =====================
  كل كلام الموقع وخدماته وأعماله وأسعاره في هذا الملف.
  عدّليه من VS Code، احفظي (Ctrl+S)، وحدّثي صفحة الموقع.

  حقول كل عمل في items:
    id        اسم مميز بالإنجليزي من غير مسافات، يظهر في رابط العمل
    title     اسم العمل
    cat       id الخدمة اللي يتبعها (من قائمة categories)
    desc      وصف قصير
    feats     المميزات، مثل ["ميزة 1", "ميزة 2"]
    price     السعر كرقم، أو null = «السعر حسب الطلب»
    from      true = يظهر «يبدأ من» قبل السعر
    old       السعر قبل الخصم، أو null
    note      ملاحظة بعد السعر، مثل "للشريحة"
    hint      مثال يظهر للزبون في خانة ملاحظات الطلب
    images    الصور، مثل ["wedding-1.jpg", "wedding-2.jpg"]، وأول صورة هي الغلاف
    video     اسم ملف فيديو مثل "wedding.mp4"، أو رابط فيسبوك أو يوتيوب أو درايف أو تيك توك أو إنستغرام
    visible   false = مخفي من الموقع
    featured  true = يظهر أكبر في المعرض وصوره في الواجهة
    sample    true = تظهر عليه علامة «مثال»، خليها false في أعمالك الحقيقية

  الصور والفيديوهات: حطي الملف في نفس مجلد الموقع (جنب index.html) واكتبي اسمه بالضبط،
  أو حطي رابط كامل يبدأ بـ https. الفيديوهات الكبيرة الأفضل ترفعيها على يوتيوب وتحطي رابطها.
  ترتيب الأعمال والخدمات هنا هو نفس ترتيبها في الموقع.
  انتبهي: كل نص بين علامتي تنصيص "..."، وبين كل حقل والثاني فاصلة.
*/
window.SITE_CONTENT = {
  // ───── الإعدادات ونصوص الموقع ─────
  settings: {`];
  keys.forEach((k, i) => L.push(`    ${k}: ${J(s0[k])}${i < keys.length - 1 ? ',' : ''}   // ${SETTING_NOTES[k] || ''}`));
  L.push('  },', '', '  // ───── الخدمات ─────', '  // icon واحدة من: ' + CAT_ICONS.join(', '), '  categories: [');
  cats.forEach((c, i) => L.push(`    { id: ${J(c.id)}, name: ${J(c.name)}, icon: ${J(c.icon)}, desc: ${J(c.desc)} }${i < cats.length - 1 ? ',' : ''}`));
  L.push('  ],', '', '  // ───── الأعمال والمنتجات ─────', '  items: [');
  its.forEach((it, i) => {
    const f = [['id', it.id], ['title', it.title], ['cat', it.cat], ['desc', it.desc], ['feats', it.feats], ['price', it.price], ['from', it.from], ['old', it.old], ['note', it.note], ['hint', it.hint], ['images', it.images.filter(u => !/^data:/.test(u))], ['video', /^data:/.test(it.video) ? '' : it.video], ['visible', it.visible], ['featured', it.featured], ['sample', it.sample]];
    L.push('    {');
    f.forEach(([k, v], j) => L.push(`      ${k}: ${J(v)}${j < f.length - 1 ? ',' : ''}`));
    L.push(`    }${i < its.length - 1 ? ',' : ''}`);
  });
  L.push('  ]', '};', '');
  return L.join('\n');
}
function downloadText(name, text, okMsg) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/javascript;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(okMsg || 'تم التنزيل');
  } catch (e) { toast('التنزيل ما اشتغلش في هذي الصفحة', true); }
}

/* ---------------- الربط (إعداد Firebase وCloudinary) ---------------- */
let setupCfg = null;
const FB_KEYS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'];
function parseFbConfig(txt) {
  const o = {};
  for (const k of FB_KEYS) {
    const m = String(txt || '').match(new RegExp(k + '["\']?\\s*:\\s*["\']([^"\']+)["\']'));
    if (m) o[k] = m[1].trim();
  }
  return o.apiKey && o.projectId && o.appId ? o : null;
}
function configFileText(c) {
  return `/*
  إعدادات الموقع: مربوط بقاعدة بيانات Firebase وCloudinary.
  تم تجهيزه من تبويب «الربط» في لوحة التحكم.
*/
window.SITE_CONFIG = {
  firebase: ${JSON.stringify(c.firebase, null, 2).replace(/\n/g, '\n  ')},
  cloudinary: ${JSON.stringify(c.cloudinary, null, 2).replace(/\n/g, '\n  ')}
};
`;
}
function renderSetup() {
  const st = $('#setupStatus');
  const mode = !LIVE ? '<b>وضع التجربة</b>: البيانات في هذا المتصفح بس.'
    : USING_OVR ? `<b>متصلة تجريبياً</b> بمشروع <code>${esc(CFG.firebase.projectId)}</code> في هذا المتصفح بس. نزّلي config.js وارفعيه باش يتصل الموقع للكل.`
    : `<b>متصل</b> بمشروع Firebase <code>${esc(CFG.firebase.projectId)}</code>${HAS_CLD ? ` وCloudinary <code>${esc(CLD.cloudName)}</code>` : '، والصور تنحفظ في Firestore'}.`;
  st.innerHTML = `${icon(LIVE ? 'check' : 'link')}<span>${mode}</span>${USING_OVR ? '<button class="btn btn-soft sm" type="button" id="ovrOff2">إيقاف الربط التجريبي</button>' : ''}`;
  if (LIVE && !$('#sFb').value) {
    $('#sFb').value = 'const firebaseConfig = ' + JSON.stringify(CFG.firebase, null, 2) + ';';
    $('#sCloud').value = CLD.cloudName || ''; $('#sPreset').value = CLD.uploadPreset || '';
  }
}
function check(cls, ic, msg) { return `<li class="${cls}">${icon(ic)}<span>${msg}</span></li>`; }
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
async function testSetup(e) {
  e.preventDefault();
  const out = [], list = $('#sChecks'), btn = $('#sTest');
  $('#sOut').hidden = true; setupCfg = null;
  const fb = parseFbConfig($('#sFb').value);
  const cloud = $('#sCloud').value.trim(), preset = $('#sPreset').value.trim();
  if (!fb) { list.innerHTML = check('bad', 'close', 'ما قدرتش نقرا إعدادات Firebase. انسخي كود firebaseConfig كامل من Firebase Console (لازم فيه apiKey وprojectId وappId).'); return; }
  btn.disabled = true;
  list.innerHTML = check('wait', 'link', 'جاري اختبار الاتصال بـ Firebase…');
  try {
    const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
    const [A, F] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-firestore.js')]);
    const app = A.initializeApp(fb, 'setup-' + Date.now());
    const db = F.getFirestore(app);
    try {
      await withTimeout(F.getDocFromServer(F.doc(db, 'settings', 'site')), 15000);
      out.push(check('ok', 'check', `قاعدة البيانات Firestore شغالة في مشروع <code>${esc(fb.projectId)}</code>.`));
    } catch (err) {
      const c = (err && err.code) || '';
      if (/permission-denied/.test(c)) out.push(check('bad', 'close', 'Firestore موجودة، لكن القواعد ما تنشرتش. انسخي محتوى firestore.rules في Firestore ← Rules واضغطي Publish.'));
      else if (/timeout|unavailable|failed-precondition|not-found/.test(c)) out.push(check('bad', 'close', 'ما قدرتش نوصل لقاعدة البيانات. تأكدي إنك عملتي Firestore Database ← Create database، وإن الإنترنت شغال.'));
      else out.push(check('bad', 'close', 'Firebase رجّع خطأ: ' + esc(errMsg(err))));
    }
    A.deleteApp(app).catch(() => {});
  } catch (err) {
    out.push(check('bad', 'close', 'ما قدرتش نحمّل مكتبة Firebase. شغّلي الموقع من رابط http أو https (مش بفتح الملف مباشرة)، وتأكدي من الإنترنت.'));
  }
  list.innerHTML = out.join('') + check('wait', 'link', 'جاري اختبار Cloudinary…');
  if (!cloud || !preset) out.push(check('ok', 'check', 'من غير Cloudinary: الصور اللي ترفعيها تنحفظ في Firestore نفسه، والفيديوهات تحطيها بروابط (يوتيوب، درايف، تيك توك). Cloudinary اختياري.'));
  else {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const g = c.getContext('2d'); g.fillStyle = '#9E704C'; g.fillRect(0, 0, 8, 8);
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      const fd = new FormData(); fd.append('file', blob, 'test.png'); fd.append('upload_preset', preset); fd.append('folder', 'malak-site/test');
      const r = await withTimeout(fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`, { method: 'POST', body: fd }), 20000);
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.secure_url) out.push(check('ok', 'check', `Cloudinary شغال، ورفع صورة تجربة صغيرة في مجلد <code>malak-site/test</code> (تقدري تحذفيها).`));
      else {
        const m = (j.error && j.error.message) || '';
        if (/unsigned/i.test(m)) out.push(check('bad', 'close', 'الـ Upload preset لازم يكون نوعه Unsigned. عدّليه من Cloudinary ← Settings ← Upload.'));
        else if (/preset/i.test(m)) out.push(check('bad', 'close', 'اسم الـ Upload preset غلط أو مش موجود.'));
        else if (/cloud/i.test(m) || r.status === 401 || r.status === 404) out.push(check('bad', 'close', 'الـ Cloud name غلط. تلقيه في Dashboard متاع Cloudinary.'));
        else out.push(check('bad', 'close', 'Cloudinary رجّع خطأ: ' + esc(m || r.status)));
      }
    } catch (err) { out.push(check('bad', 'close', 'ما قدرتش نوصل لـ Cloudinary، تأكدي من الإنترنت.')); }
  }
  list.innerHTML = out.join('');
  setupCfg = { firebase: fb, cloudinary: { cloudName: cloud, uploadPreset: preset, folder: 'malak-site' } };
  $('#sCode').value = configFileText(setupCfg);
  $('#sOut').hidden = false;
  btn.disabled = false;
}
function downloadConfig() {
  if (!setupCfg) return;
  try {
    const url = URL.createObjectURL(new Blob([configFileText(setupCfg)], { type: 'text/javascript' }));
    const a = document.createElement('a'); a.href = url; a.download = 'config.js';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('نزل ملف config.js، ارفعيه للمستودع مكان القديم');
  } catch (e) { toast('التنزيل ما اشتغلش هنا، استعملي زر «نسخ»', true); }
}
function useOverride() {
  if (!setupCfg) return;
  try { localStorage.setItem(OVR_KEY, JSON.stringify(setupCfg)); } catch (e) { toast('المتصفح ما سمحش بالحفظ', true); return; }
  toast('تم، الموقع يتصل بقاعدة البيانات في هذا المتصفح…');
  setTimeout(() => location.reload(), 700);
}
function clearOverride() {
  try { localStorage.removeItem(OVR_KEY); } catch (e) { /* */ }
  location.reload();
}

/* ---------------- التوجيه ---------------- */
function showSite() {
  if (!$('#site').hidden) return false;
  $('#admin').hidden = true; $('#site').hidden = false;
  document.title = `${DB.settings.name} · تصاميم`;
  return true;
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'admin') { showAdmin(); return; }
  const switched = showSite();
  if (h.startsWith('w-')) { if (openId !== h.slice(2)) openItem(h.slice(2), false); return; }
  closeItem();
  if (switched) {
    const el = h && document.getElementById(h);
    if (el && el.closest('#site')) requestAnimationFrame(() => el.scrollIntoView());
    else window.scrollTo(0, 0);
  }
}

/* ---------------- الأحداث ---------------- */
function bind() {
  const top = $('#top');
  const onScroll = () => top.classList.toggle('solid', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('#menuBtn').addEventListener('click', () => { const o = top.classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', String(o)); });
  $$('#nav a').forEach(a => a.addEventListener('click', () => { top.classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }));

  $('#site').addEventListener('click', e => {
    const cat = e.target.closest('[data-cat]');
    if (cat) { pickCat(cat.dataset.cat); return; }
    const chip = e.target.closest('[data-chip]');
    if (chip) { activeCat = chip.dataset.chip; renderChips(); renderGrid(); return; }
    const ob = e.target.closest('[data-order]');
    if (ob) { e.preventDefault(); openOrder(ob.dataset.order); return; }
    const op = e.target.closest('[data-open]');
    if (op) { e.preventDefault(); openItem(op.dataset.open); }
  });
  $('#itOrder').addEventListener('click', () => { if (openId) openOrder(openId); });
  $('#orderForm').addEventListener('input', updateOrder);
  $('#orderForm').addEventListener('submit', e => { e.preventDefault(); $('#odSend').click(); });
  $('#orderOv').addEventListener('click', e => { if (e.target === e.currentTarget || e.target.closest('[data-close]')) closeOrder(); });
  $('#odSend').addEventListener('click', () => {
    updateOrder();
    lsSet('orderName', $('#odName').value.trim());
    toast('فتحنا واتساب والرسالة جاهزة، اضغط «إرسال» هناك');
    setTimeout(closeOrder, 400);
  });
  let qt;
  $('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { query = e.target.value; renderGrid(); }, 120); });

  $('#itemOv').addEventListener('click', e => { if (e.target === e.currentTarget || e.target.closest('[data-close]')) closeItem(); });
  $('#gal').addEventListener('scroll', () => {
    cancelAnimationFrame(galRaf);
    galRaf = requestAnimationFrame(() => { const g = $('#gal'); const k = Math.round(Math.abs(g.scrollLeft) / Math.max(1, g.clientWidth)); if (k !== gi) { gi = k; syncGal(); } });
  }, { passive: true });
  $('#galPrev').addEventListener('click', () => goGal(gi - 1));
  $('#galNext').addEventListener('click', () => goGal(gi + 1));
  $('#galDots').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) goGal(Number(b.dataset.g)); });
  $('#gal').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goGal(gi + 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goGal(gi - 1); }
  });
  $('#itShare').addEventListener('click', async () => {
    if (!openId) return;
    const url = itemUrl(openId);
    try { await navigator.clipboard.writeText(url); toast('تم نسخ رابط التصميم'); }
    catch (e) { toast(url); }
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#cfOv').hidden) $('#cfNo').click();
    else if (!$('#editOv').hidden) closeOv('#editOv');
    else if (!$('#orderOv').hidden) closeOrder();
    else if (!$('#itemOv').hidden) closeItem();
    else if (top.classList.contains('open')) $('#menuBtn').click();
  });

  /* لوحة التحكم */
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    $('#loginErr').hidden = true;
    if (!store) { $('#loginErr').textContent = 'تعذّر الاتصال، حدّثي الصفحة.'; $('#loginErr').hidden = false; return; }
    const btn = $('#loginBtn'); btn.disabled = true;
    try { await store.login($('#lgEmail').value.trim(), $('#lgPass').value); $('#lgPass').value = ''; await showAdmin(); }
    catch (err) { $('#loginErr').textContent = errMsg(err); $('#loginErr').hidden = false; }
    finally { btn.disabled = false; }
  });
  $('#lgEye').addEventListener('click', () => {
    const inp = $('#lgPass'), show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('#lgEye').setAttribute('aria-pressed', String(show));
    $('#lgEye').setAttribute('aria-label', show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر');
    $('#lgEye use').setAttribute('href', show ? '#i-eye-off' : '#i-eye');
    inp.focus();
  });
  $('#forgotBtn').addEventListener('click', async e => {
    $('#loginErr').hidden = true;
    const email = $('#lgEmail').value.trim();
    if (LIVE && !/^\S+@\S+\.\S+$/.test(email)) { $('#loginErr').textContent = 'اكتبي إيميلك فوق، وبعدها اضغطي «نسيتي كلمة السر؟»'; $('#loginErr').hidden = false; $('#lgEmail').focus(); return; }
    await act(e.currentTarget, () => store.resetPassword(email), 'بعتنالك رابط تغيير كلمة السر على الإيميل');
  });
  $('#logoutBtn').addEventListener('click', async () => { await store.logout(); toast('تم الخروج'); showAdmin(); });
  $$('.tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  $('#addItem').addEventListener('click', () => openEditor(null));
  $('#admQ').addEventListener('input', renderAdmItems);
  $('#admCat').addEventListener('change', renderAdmItems);
  $('#admItems').addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b) itemAction(b.dataset.a, b.closest('[data-id]').dataset.id, b);
  });
  $('#admBanners').addEventListener('click', async e => {
    const b = e.target.closest('[data-bn]');
    if (!b) return;
    if (b.dataset.bn === 'settings') { setTab('settings'); $('#setForm').elements.facebook.focus(); }
    if (b.dataset.bn === 'setup') { setTab('setup'); $('#sFb').focus(); }
    if (b.dataset.bn === 'download') downloadText('content.js', contentFileText(store.snapshot ? store.snapshot() : DB), 'نزل content.js، حطيه مكان القديم في مجلد الموقع');
    if (b.dataset.bn === 'reset') {
      if (!await askConfirm('تلغي التعديلات اللي ما نزّلتيهاش وترجعي لمحتوى content.js؟', 'إلغاء التعديلات')) return;
      await act(b, async () => { setDB(await store.reset()); }, 'رجعنا لمحتوى content.js');
      renderAdmin(); renderPublic();
    }
    if (b.dataset.bn === 'import') {
      await act(b, async () => { await store.importSeed(settingsMissing); setDB(await store.load()); }, 'تم استيراد المحتوى');
      renderAdmin(); renderPublic();
    }
  });

  $('#addCat').addEventListener('click', () => {
    catDraft.push({ id: 'c-' + uid(), name: '', icon: 'star', desc: '', order: catDraft.length + 1 });
    drawCats();
    const rows = $$('#admCats .crow'); rows[rows.length - 1].querySelector('[data-k=name]').focus();
  });
  $('#admCats').addEventListener('input', e => {
    const row = e.target.closest('[data-i]'), k = e.target.dataset.k;
    if (row && k) catDraft[Number(row.dataset.i)][k] = e.target.value;
  });
  $('#admCats').addEventListener('click', e => {
    const b = e.target.closest('[data-c]');
    if (b) catAction(b.dataset.c, Number(b.closest('[data-i]').dataset.i));
  });
  $('#saveCats').addEventListener('click', e => saveCats(e.currentTarget));
  $('#setForm').addEventListener('submit', saveSettings);
  $('#setupForm').addEventListener('submit', testSetup);
  $('#sDownload').addEventListener('click', downloadConfig);
  $('#sCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#sCode').value); toast('تم النسخ'); } catch (e) { $('#sCode').select(); toast('حددنا النص، انسخيه'); } });
  $('#sUse').addEventListener('click', useOverride);
  $('#ovrOff').addEventListener('click', clearOverride);
  $('#setupStatus').addEventListener('click', e => { if (e.target.closest('#ovrOff2')) clearOverride(); });

  /* المحرر */
  $('#editForm').addEventListener('submit', saveEditor);
  $('#editOv').addEventListener('click', e => { if (e.target.closest('[data-close]')) { closeOv('#editOv'); ed = null; } });
  $('#eFile').addEventListener('change', e => { addImageFiles(e.target.files); e.target.value = ''; });
  const drop = $('#eDrop');
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
  drop.addEventListener('drop', e => { e.preventDefault(); addImageFiles(e.dataTransfer.files); });
  $('#eImgs').addEventListener('click', e => {
    const b = e.target.closest('[data-img]');
    if (!b) return;
    const i = Number(b.dataset.i);
    if (b.dataset.img === 'del') ed.images.splice(i, 1);
    else ed.images.unshift(ed.images.splice(i, 1)[0]);
    renderEdImgs();
  });
  $('#eImgUrlBtn').addEventListener('click', () => {
    const u = $('#eImgUrl').value.trim();
    if (!isHttps(u) && !isLocal(u)) { toast('حطي رابط يبدأ بـ https://، أو اسم صورة مرفوعة على GitHub مثل photo.jpg', true); return; }
    ed.images.push(u); $('#eImgUrl').value = ''; renderEdImgs();
  });
  $('#eImgUrl').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#eImgUrlBtn').click(); } });
  $$('input[name=vmode]').forEach(r => r.addEventListener('change', () => setVMode(getVMode())));
  $('#eVidFile').addEventListener('change', e => { addVideoFile(e.target.files[0]); e.target.value = ''; });

  window.addEventListener('hashchange', route);
}

/* ---------------- التشغيل ---------------- */
let ready;
async function boot() {
  try {
    store = LIVE ? await remoteStore() : demoStore();
    setDB(await store.load());
  } catch (e) {
    console.error(e);
    bootErr = e;
    if (!LIVE) setDB(seedState());
  }
  renderPublic();
  if (bootErr && LIVE) {
    $('#emptyTxt').textContent = 'تعذّر تحميل الأعمال، حدّث الصفحة بعد شوية.';
    $('#empty').hidden = false;
  }
}
$('#year').textContent = new Date().getFullYear();
bind();
setDB(LIVE ? null : seedState());
if (!LIVE) renderPublic(); else renderSettings();
ready = boot();
route();
}
