/*
  محتوى موقع ملاك خيري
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
    video     اسم ملف فيديو مثل "wedding.mp4"، أو رابط يوتيوب أو درايف أو تيك توك أو إنستغرام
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
  settings: {
    name: "ملاك خيري",   // الاسم اللي يظهر في الموقع
    role: "مصممة جرافيك وهوية بصرية",   // الوصف المهني تحت الاسم
    heroTitle: "دعوات وهويات وعروض تقديمية، بتصميم خاص لك",   // العنوان الكبير في أول الصفحة
    heroText: "اختار التصميم اللي يعجبك من المعرض وشوف سعره، وتواصل مباشرة على واتساب لتبدأ طلبك.",   // النص تحت العنوان
    about: "مصممة جرافيك وهوية بصرية من الزاوية، ليبيا.\nمصممة دعوات الفيديو لدعوات مخصصة والعروض التقديمية والهويات البصرية.",   // نبذة «عن»، و\n = سطر جديد
    whatsapp: "218934376576",   // رقم واتساب بالمفتاح الدولي من غير + ولا مسافات
    waMessage: "السلام عليكم، حاب نسأل على التصاميم",   // رسالة زر التواصل العام
    phone: "+218 93 4376576",   // الرقم كما يظهر للزوار
    facebook: "https://www.facebook.com/share/196qrGo4mJ/",   // رابط صفحة فيسبوك
    instagram: "",   // رابط إنستغرام (اختياري)
    tiktok: "",   // رابط تيك توك (اختياري)
    email: "mlakjynt370@gmail.com",   // البريد الإلكتروني
    location: "الزاوية، ليبيا",   // المدينة
    currency: "د.ل"   // العملة
  },

  // ───── الخدمات ─────
  // icon واحدة من: video, envelope, slides, diamond, phone, gift, pen, camera, print, star
  categories: [
    { id: "video-invites", name: "دعوات فيديو", icon: "video", desc: "فيديو دعوة متحرك بالأسماء والتاريخ والمكان، جاهز للإرسال على واتساب والسوشيال." },
    { id: "custom-invites", name: "دعوات مخصصة", icon: "envelope", desc: "بطاقات دعوة رقمية أو للطباعة، مصممة خصيصاً لمناسبتك." },
    { id: "presentations", name: "عروض تقديمية", icon: "slides", desc: "عروض للمشاريع والتخرج والشركات، مرتبة وواضحة وبهوية موحدة." },
    { id: "identity", name: "هوية بصرية", icon: "diamond", desc: "شعار وألوان وخطوط، وتطبيقها على الكروت والتغليف والسوشيال." },
    { id: "social", name: "سوشيال ميديا", icon: "phone", desc: "منشورات وستوريات وتجهيز صفحات بنفس هوية مشروعك." }
  ],

  // ───── الأعمال والمنتجات ─────
  items: [
    {
      id: "identity-malak",
      title: "هوية بصرية متكاملة",
      cat: "identity",
      desc: "هوية «ملاك خيري»: شعار بالخط العربي الحر، ألوان دافئة، وتطبيقات على الكروت والأكياس وورق التغليف.",
      feats: ["شعار رئيسي ونسخة مختصرة","لوحة ألوان وخطوط معتمدة","كرت شخصي وتطبيقات على التغليف","ملفات جاهزة للطباعة والسوشيال"],
      price: 350,
      from: true,
      old: null,
      note: "",
      hint: "اسم المشروع ونشاطه، الألوان أو الستايل اللي يعجبك، والتطبيقات اللي تحتاجها (كروت، تغليف، سوشيال).",
      images: ["logo-caramel.webp","business-cards.webp","paper-bags.webp","wrapping-paper.webp","gift-box.webp","facebook-profile.webp","logo-white.webp","collage.webp"],
      video: "",
      visible: true,
      featured: true,
      sample: true
    },
    {
      id: "video-wedding",
      title: "دعوة زفاف فيديو",
      cat: "video-invites",
      desc: "فيديو دعوة أنيق بالأسماء والتاريخ والمكان، بنسخة طولية للستوري والواتساب.",
      feats: ["مدة من 30 إلى 60 ثانية","موسيقى من اختيارك","رابط موقع القاعة على الخريطة","تعديلين مجاناً"],
      price: 80,
      from: true,
      old: null,
      note: "",
      hint: "أسماء العرسان، تاريخ ومكان الحفل، رابط القاعة على الخريطة، والموسيقى اللي تحبوها.",
      images: [],
      video: "",
      visible: true,
      featured: true,
      sample: true
    },
    {
      id: "invite-card",
      title: "بطاقة دعوة مخصصة",
      cat: "custom-invites",
      desc: "بطاقة دعوة بتصميم خاص لمناسبتك: زفاف، خطوبة، عقيقة أو تخرج.",
      feats: ["نسخة رقمية للواتساب","نسخة للطباعة عند الطلب","خطوط وزخارف تناسب المناسبة"],
      price: 35,
      from: true,
      old: null,
      note: "",
      hint: "نوع المناسبة، الأسماء، التاريخ والوقت والمكان، ورقمية ولا للطباعة.",
      images: [],
      video: "",
      visible: true,
      featured: false,
      sample: true
    },
    {
      id: "presentation",
      title: "عرض تقديمي احترافي",
      cat: "presentations",
      desc: "تصميم عرض لمشروع تخرج أو شركة: قالب موحد، رسوم واضحة، وترتيب يخدم الفكرة.",
      feats: ["قالب موحد بهويتك","أيقونات ورسوم بيانية","ملف PowerPoint وPDF"],
      price: 10,
      from: false,
      old: null,
      note: "للشريحة",
      hint: "موضوع العرض، عدد الشرائح تقريباً، الألوان أو الهوية، وموعد التسليم.",
      images: [],
      video: "",
      visible: true,
      featured: false,
      sample: true
    },
    {
      id: "logo-calligraphy",
      title: "شعار بالخط العربي",
      cat: "identity",
      desc: "شعار بالخط العربي الحر، مرسوم بعناية ومحوّل لملف نظيف يكبر بدون ما تخرب جودته.",
      feats: ["3 مقترحات أولية","تعديلات لين الاعتماد","ملفات PNG وSVG وPDF"],
      price: 150,
      from: true,
      old: null,
      note: "",
      hint: "الاسم اللي يتكتب بالخط، نشاط المشروع، والألوان المفضلة.",
      images: ["logo-white.webp","logo-caramel.webp"],
      video: "",
      visible: true,
      featured: false,
      sample: true
    },
    {
      id: "business-card",
      title: "كرت شخصي",
      cat: "identity",
      desc: "كرت شخصي بوجهين متناسق مع الهوية، مع رمز QR لبياناتك.",
      feats: ["تصميم وجهين","رمز QR","ملف جاهز للمطبعة"],
      price: 60,
      from: false,
      old: null,
      note: "",
      hint: "الاسم والمسمى، أرقام التواصل والإيميل والحسابات، وهل عندك شعار جاهز.",
      images: ["business-cards.webp"],
      video: "",
      visible: true,
      featured: false,
      sample: true
    },
    {
      id: "packaging",
      title: "تغليف وأكياس بالهوية",
      cat: "identity",
      desc: "ورق تغليف وأكياس وعلب تحمل شعارك، تخلي كل طلب يوصل بشكل مميز.",
      feats: ["نقشة متكررة من الشعار","مقاسات حسب المطبعة","بروفة رقمية قبل الطباعة"],
      price: null,
      from: false,
      old: null,
      note: "",
      hint: "نوع التغليف (أكياس، ورق، علب)، المقاسات، والكمية المتوقعة.",
      images: ["paper-bags.webp","wrapping-paper.webp","gift-box.webp"],
      video: "",
      visible: true,
      featured: false,
      sample: true
    },
    {
      id: "video-graduation",
      title: "دعوة تخرج فيديو",
      cat: "video-invites",
      desc: "فيديو قصير لحفل التخرج بالاسم والتخصص والموعد.",
      feats: ["مدة حتى 30 ثانية","صورة الخريج اختيارية","نسخة مربعة وطولية"],
      price: 60,
      from: false,
      old: null,
      note: "",
      hint: "اسم الخريج وتخصصه، الجامعة، وتاريخ ومكان الحفل.",
      images: [],
      video: "",
      visible: true,
      featured: false,
      sample: true
    },
    {
      id: "social-page",
      title: "تجهيز صفحة فيسبوك",
      cat: "social",
      desc: "صورة غلاف وبروفايل وقوالب منشورات بنفس الهوية.",
      feats: ["غلاف وبروفايل","5 قوالب منشورات","أغلفة للهايلايت"],
      price: 120,
      from: true,
      old: null,
      note: "",
      hint: "اسم الصفحة ونشاطها، الألوان، وعدد قوالب المنشورات اللي تحتاجها.",
      images: ["facebook-profile.webp"],
      video: "",
      visible: true,
      featured: false,
      sample: true
    }
  ]
};
