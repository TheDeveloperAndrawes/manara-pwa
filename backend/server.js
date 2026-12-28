const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || "manara2026";

app.use(cors());
app.use(express.json());

// تقديم ملفات الفرونت إند من الفولدر الرئيسي للمشروع
app.use(express.static(path.join(__dirname, "..")));

const sermonUploadDir = process.env.VERCEL
  ? path.join("/tmp", "uploads", "sermons")
  : path.join(__dirname, "uploads", "sermons");

try {
  fs.mkdirSync(sermonUploadDir, { recursive: true });
} catch (err) {
  console.warn("Could not create upload dir:", err.message);
}
app.use("/uploads/sermons", express.static(sermonUploadDir));

// ملف الحفظ الدائم للبيانات
 const dataFilePath = process.env.VERCEL
  ? path.join("/tmp", "data.json")
  : path.join(__dirname, "data.json");
function createUniqueId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const sermonStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, sermonUploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `sermon-${Date.now()}-${Math.random().toString(36).slice(2, 6)}${ext}`);
    }
});

const uploadSermonVideo = multer({
    storage: sermonStorage,
    limits: { fileSize: 200 * 1024 * 1024 }, // حد أقصى 200 ميجا
    fileFilter: (req, file, cb) => {
        const allowed = [".mp4", ".webm", ".ogg", ".mov"];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowed.includes(ext)) return cb(null, true);
        cb(new Error("صيغة الفيديو غير مدعومة"));
    }
});

const defaultSpeakersData = [
    {
        id: "pope-shenouda",
        name: "البابا شنودة الثالث",
        sermons: [
            {
                id: "ps-1",
                title: "السلام الداخلي وسط ضغوط الحياة",
                youtubeEmbed: "",
                videoSrc: "",
                videoUrl: "",
                notes: "<p>السلام الحقيقي ينبع من ثقة القلب في رعاية الله وحضوره الدائم وسط كل الظروف.</p>"
            },
            {
                id: "ps-2",
                title: "كيف نحفظ قلوبنا من القلق؟",
                youtubeEmbed: "",
                videoSrc: "",
                videoUrl: "",
                notes: "<p>تسليم الأمر لله بالصلاة والشكر يمنح النفس هدوءاً وثباتاً حقيقياً.</p>"
            },
            {
                id: "ps-3",
                title: "قوة الاحتمال والمحبة",
                youtubeEmbed: "",
                videoSrc: "",
                videoUrl: "",
                notes: "<p>المحبة العميقة تصبر وتحتمل وتبني النفوس في طريق النمو الروحي.</p>"
            }
        ]
    },
    {
        id: "pope-tawadros",
        name: "البابا تواضروس الثاني",
        sermons: [
            {
                id: "pt-1",
                title: "الفرح والرجاء في حياة المؤمن",
                youtubeEmbed: "",
                videoSrc: "",
                videoUrl: "",
                notes: "<p>الرجاء المسيحي يجعل الإنسان يرى النعمة والعمل الإيجابي في كل يوم.</p>"
            },
            {
                id: "pt-2",
                title: "بناء الإنسان روحياً واجتماعياً",
                youtubeEmbed: "",
                videoSrc: "",
                videoUrl: "",
                notes: "<p>النمو الحقيقي يجمع بين عمق العلاقة مع الله والمحبة العملية مع الناس.</p>"
            }
        ]
    },
    {
        id: "fr-daoud",
        name: "أبونا داود لمعي",
        sermons: [
            {
                id: "fd-1",
                title: "العودة إلى الله بقلب بسيط",
                youtubeEmbed: "",
                videoSrc: "",
                videoUrl: "",
                notes: "<p>البساطة والصدق أمام الله هما بداية التغيير الحقيقي والراحة القلبية.</p>"
            }
        ]
    }
];

const defaultSermonsData = [
    {
        id: "sermon-shenouda-1",
        speaker: "قداسة البابا شنودة الثالث",
        title: "حياة التسليم والاتكال على الله",
        date: "أرشيف كنسي",
        duration: "٥٥ دقيقة",
        summary: "تأمل عميق في معنى التسليم لإرادة الله الصالحة والاطمئنان تحت رعايته في كل ظروف الحياة.",
        videoUrl: "",
        youtubeUrl: ""
    },
    {
        id: "sermon-shenouda-2",
        speaker: "قداسة البابا شنودة الثالث",
        title: "السلام الداخلي ومحبة الآخرين",
        date: "أرشيف كنسي",
        duration: "٥٠ دقيقة",
        summary: "كيف يبني الإنسان سلاماً حقيقياً في قلبه وبيته وخدمته، وكيف يتغلب على الغضب والانفعال.",
        videoUrl: "",
        youtubeUrl: ""
    },
    {
        id: "sermon-tawadros-1",
        speaker: "قداسة البابا تواضروس الثاني",
        title: "الرجاء والفرح في الحياة المسيحية",
        date: "٢٠٢٦",
        duration: "٤٥ دقيقة",
        summary: "رسالة رجاء وطمأنينة تشجع المؤمن على الثبات في الإيمان والشهادة العملية بالمحبة.",
        videoUrl: "",
        youtubeUrl: ""
    },
    {
        id: "sermon-tawadros-2",
        speaker: "قداسة البابا تواضروس الثاني",
        title: "القلب السليم والضمير المستقيم",
        date: "٢٠٢٦",
        duration: "٤٢ دقيقة",
        summary: "أهمية نقاء القلب ومراجعة النفس باستمرار لنمو العلاقة الحية مع الله والناس.",
        videoUrl: "",
        youtubeUrl: ""
    },
    {
        id: "sermon-moussa-1",
        speaker: "نيافة الأنبا موسى",
        title: "الشباب والهوية الروحية في عصر السرعة",
        date: "٢٠٢٦",
        duration: "٤٨ دقيقة",
        summary: "كيف يحافظ الشباب على جذورهم الإيمانية والكنسية ويواجهون تحديات العصر بوعي ونضج.",
        videoUrl: "",
        youtubeUrl: ""
    },
    {
        id: "sermon-raphael-1",
        speaker: "نيافة الأنبا رافائيل",
        title: "الإيمان الحي والعمل الروحي",
        date: "٢٠٢٦",
        duration: "٤٠ دقيقة",
        summary: "الربط بين العقيدة الأرثوذكسية السليمة والسلوك اليومي والعبادة الصادقة.",
        videoUrl: "",
        youtubeUrl: ""
    }
];

const calendarEvents = [
    { id: "c-tout-1", month: "tout", date: "١ توت", title: "عيد النيروز (رأس السنة القبطية)", desc: "بداية السنة القبطية وتذكار الشهداء القديسين." },
    { id: "c-tout-2", month: "tout", date: "١٧ توت", title: "عيد الصليب المجيد", desc: "تذكار ظهور الصليب المقدس وإكرامه في الكنيسة القبطية." },
    { id: "c-baba-1", month: "baba", date: "١٥ بابة", title: "تذكار تأسيس كنيسة الشهيد العظيم مارمينا", desc: "تذكار تكريس كنيسة مارمينا العجايبي بمريوط." },
    { id: "c-baba-2", month: "baba", date: "٢١ بابة", title: "تذكار السيدة العذراء مريم", desc: "تذكار شهري ثابت للسيدة العذراء في الكنيسة." },
    { id: "c-hatour-1", month: "hatour", date: "٨ هاتور", title: "تذكار رئيس الملائكة ميخائيل", desc: "تذكار رئيس الملائكة الجليل ميخائيل وشفاعته." },
    { id: "c-hatour-2", month: "hatour", date: "٢٥ هاتور", title: "بدء صوم الميلاد المجيد", desc: "فترة نسكية وروحية للاستعداد لميلاد ربنا يسوع المسيح." },
    { id: "c-kiahk-1", month: "kiahk", date: "طوال شهر كيهك", title: "الشهر المريمي وتسابيح كيهك", desc: "شهر التسابيح والمدائح الخاصة بتجسد الكلمة من العذراء مريم." },
    { id: "c-kiahk-2", month: "kiahk", date: "٢٩ كيهك", title: "عيد الميلاد المجيد", desc: "تذكار ميلاد ربنا ومخلصنا يسوع المسيح في بيت لحم." },
    { id: "c-toba-1", month: "toba", date: "١١ طوبة", title: "عيد الغطاس المجيد", desc: "تذكار معمودية السيد المسيح في نهر الأردن وظهور الثالوث القدوس." },
    { id: "c-toba-2", month: "toba", date: "٢١ طوبة", title: "تذكار نياحة السيدة العذراء مريم", desc: "تذكار انتقال السيدة العذراء إلى السماء." },
    { id: "c-amshir-1", month: "amshir", date: "٨ أمشير", title: "دخول السيد المسيح الهيكل", desc: "عيد سيدي صغير يوافق لقاء سمعان الشيخ وحنة النبية بالمسيح." },
    { id: "c-amshir-2", month: "amshir", date: "٢١ أمشير", title: "تذكار السيدة العذراء مريم", desc: "تذكار شهري للسيدة العذراء في الكنيسة القبطية." },
    { id: "c-baramhat-1", month: "baramhat", date: "٢٩ برمهات", title: "عيد البشارة المجيد", desc: "بشارة الملاك غبريال للسيدة العذراء بتجسد ابن الله." },
    { id: "c-baramhat-2", month: "baramhat", date: "الصوم الكبير", desc: "فترة الصوم الأربعيني المقدس وأسبوع الآلام." },
    { id: "c-baramouda-1", month: "baramouda", date: "أسبوع الآلام والقيامة", title: "أحد الشعانين والقيامة المجيدة", desc: "دخول المسيح أورشليم، آلامه المحيية، وقيامته الظافرة من الأموات." },
    { id: "c-baramouda-2", month: "baramouda", date: "٢١ برمودا", title: "تذكار السيدة العذراء مريم", desc: "تذكار شهري للسيدة العذراء." },
    { id: "c-bashans-1", month: "bashans", date: "٣٩ يوماً بعد القيامة", title: "عيد الصعود المجيد", desc: "صعود السيد المسيح إلى السماء بعد أربعين يوماً من القيامة." },
    { id: "c-bashans-2", month: "bashans", date: "٥٠ يوماً بعد القيامة", title: "عيد العنصرة (حلول الروح القدس)", desc: "حلول الروح القدس على التلاميذ وميلاد الكنيسة." },
    { id: "c-paona-1", month: "paona", date: "١٢ بؤونة", title: "تذكار رئيس الملائكة ميخائيل", desc: "تذكار رئيس الملائكة ميخائيل في شهر بؤونة." },
    { id: "c-paona-2", month: "paona", date: "صوم الرسل", desc: "صوم الآباء الرسل المقدسين واستعدادهم للخدمة." },
    { id: "c-epip-1", month: "epip", date: "٥ أبيب", title: "عيد الرسل (استشهاد بطرس وبولس)", desc: "تذكار عمودي الكنيسة القديسين بطرس وبولس الرسولين." },
    { id: "c-epip-2", month: "epip", date: "١٩ أبيب", title: "عيد التجلي المجيد", desc: "تجلي السيد المسيح على جبل طابور أمام بطرس ويعقوب ويوحنا." },
    { id: "c-mesra-1", month: "mesra", date: "١ - ١٥ مسرى", title: "صوم السيدة العذراء مريم", desc: "صوم مبارك يمتد خمسة عشر يوماً وينتهي بعيد صعود جسدها." },
    { id: "c-mesra-2", month: "mesra", date: "١٦ مسرى", title: "عيد صعود جسد السيدة العذراء", desc: "تذكار صعود جسد والدة الإله إلى السماء." },
    { id: "c-nasie-1", month: "nasie", date: "أيام النسيء (٥ أو ٦ أيام)", title: "ختام السنة القبطية والاستعداد للنيروز", desc: "أيام قصيرة تكمل السنة القبطية قبل بداية سنة جديدة." }
];

const defaultFavoritesData = [
    { id: "f1", type: "لحن قبطي", title: "أجيوس أوثيئوس (قدوس الله)", link: "coptic-hymns.html" },
    { id: "f2", type: "سنكسار", title: "استشهاد القديس العظيم مارمينا", link: "synaxarium.html" },
    { id: "f3", type: "عظة", title: "السلام الداخلي وسط ضغوط الحياة", link: "sermons.html" }
];

let speakersData = [];
let sermonsData = [];
let favoritesData = [];
let calendarData = [];

function saveDataToFile() {
    try {
        const payload = {
            speakersData,
            sermonsData,
            favoritesData,
            calendarData
        };
        fs.writeFileSync(dataFilePath, JSON.stringify(payload, null, 2), "utf8");
    } catch (err) {
        console.error("خطأ في حفظ data.json:", err);
    }
}

function loadDataFromFile() {
    try {
        if (fs.existsSync(dataFilePath)) {
            const raw = JSON.parse(fs.readFileSync(dataFilePath, "utf8"));
            speakersData = Array.isArray(raw.speakersData) ? raw.speakersData : structuredClone(defaultSpeakersData);
            sermonsData = Array.isArray(raw.sermonsData) ? raw.sermonsData : structuredClone(defaultSermonsData);
            favoritesData = Array.isArray(raw.favoritesData) ? raw.favoritesData : structuredClone(defaultFavoritesData);
            calendarData = Array.isArray(raw.calendarData) ? raw.calendarData : structuredClone(calendarEvents);
            return;
        }
    } catch (err) {
        console.error("خطأ في قراءة data.json، سيتم استخدام البيانات الافتراضية:", err);
    }

    speakersData = structuredClone(defaultSpeakersData);
    sermonsData = structuredClone(defaultSermonsData);
    favoritesData = structuredClone(defaultFavoritesData);
    calendarData = structuredClone(calendarEvents);
    saveDataToFile();
}

function matchesAdminKey(candidate) {
    if (typeof candidate !== "string" || !candidate) return false;
    const a = Buffer.from(candidate, "utf8");
    const b = Buffer.from(ADMIN_API_KEY, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

function isAdminRequest(req) {
    const headerKey = req.headers["x-admin-key"];
    const queryKey = req.query.adminKey;
    const bodyKey = req.body && req.body.adminKey;
    return matchesAdminKey(headerKey) || matchesAdminKey(queryKey) || matchesAdminKey(bodyKey);
}

function requireAdmin(req, res, next) {
    if (!isAdminRequest(req)) {
        return res.status(403).json({ error: "هذه العملية متاحة للأدمن (المبرمج) فقط" });
    }
    next();
}

function addSermonToStore({
    speakerName,
    speakerId,
    title,
    summary = "",
    videoUrl = "",
    youtubeUrl = "",
    youtubeEmbed = "",
    videoSrc = ""
}) {
    const cleanTitle = (title || "").trim();
    const cleanSpeaker = (speakerName || "").trim() || "واعظ منارة الكنيسة";
    const cleanSummary = (summary || "عظة روحية مسجلة في منارة الكنيسة.").trim();
    const cleanYoutube = (youtubeUrl || youtubeEmbed || "").trim();
    const cleanVideo = (videoUrl || videoSrc || cleanYoutube || "").trim();
    const sermonId = createUniqueId("sermon");

    let speakerObj = speakersData.find(
        s => (speakerId && s.id === speakerId) || s.name.trim() === cleanSpeaker
    );

    if (!speakerObj) {
        const slugBase = cleanSpeaker
            .toLowerCase()
            .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
            .replace(/^-|-$/g, "") || "speaker";
        speakerObj = {
            id: createUniqueId(slugBase),
            name: cleanSpeaker,
            sermons: []
        };
        speakersData.unshift(speakerObj);
    }

    const durationLabel = cleanVideo ? (cleanYoutube && !videoUrl ? "يوتيوب" : "فيديو") : "عظة";

    const speakerSermon = {
        id: sermonId,
        speaker: speakerObj.name,
        title: cleanTitle,
        date: "٢٠٢٦",
        duration: durationLabel,
        summary: cleanSummary,
        youtubeUrl: cleanYoutube,
        youtubeEmbed: cleanYoutube,
        videoSrc: cleanVideo,
        videoUrl: cleanVideo,
        notes: `<p>${cleanSummary}</p>`
    };

    speakerObj.sermons.unshift(speakerSermon);

    sermonsData.unshift({
        id: sermonId,
        speaker: speakerObj.name,
        title: cleanTitle,
        date: "٢٠٢٦",
        duration: durationLabel,
        summary: cleanSummary,
        videoUrl: cleanVideo,
        youtubeUrl: cleanYoutube
    });

    saveDataToFile();
    return speakerSermon;
}

loadDataFromFile();

// Endpoints العظات
app.get("/api/sermons", (req, res) => {
    res.json(speakersData);
});

app.post("/api/sermons", requireAdmin, (req, res) => {
    const {
        speakerId,
        speaker,
        title,
        youtubeUrl = "",
        youtubeEmbed = "",
        videoUrl = "",
        videoSrc = "",
        notes = "",
        summary = ""
    } = req.body;

    if (!title || !title.trim()) {
        return res.status(400).json({ error: "عنوان العظة مطلوب" });
    }

    const speakerObj = speakersData.find(s => s.id === speakerId);
    const created = addSermonToStore({
        speakerId,
        speakerName: speaker || (speakerObj ? speakerObj.name : "واعظ منارة الكنيسة"),
        title,
        summary: summary || notes.replace(/<[^>]*>/g, ""),
        youtubeUrl: youtubeUrl || youtubeEmbed,
        youtubeEmbed: youtubeEmbed || youtubeUrl,
        videoUrl: videoUrl || videoSrc || youtubeUrl || youtubeEmbed,
        videoSrc: videoSrc || videoUrl || youtubeUrl || youtubeEmbed
    });

    res.status(201).json(created);
});

// رفع ملف فيديو جديد لعظة (للأدمن فقط)
app.post("/api/sermons/upload", requireAdmin, uploadSermonVideo.single("video"), (req, res) => {
    const { sermonId, speaker, title, summary, youtubeUrl = "" } = req.body;
    const uploadedUrl = req.file ? `/uploads/sermons/${req.file.filename}` : "";
    const finalMediaUrl = uploadedUrl || (youtubeUrl || "").trim();

    if (!finalMediaUrl) {
        return res.status(400).json({ error: "اختر ملف فيديو أو أدخل رابط يوتيوب" });
    }

    if (sermonId) {
        for (const sp of speakersData) {
            const target = sp.sermons.find(s => s.id === sermonId);
            if (target) {
                target.videoUrl = finalMediaUrl;
                target.videoSrc = finalMediaUrl;
                if (youtubeUrl) target.youtubeUrl = youtubeUrl.trim();
                target.duration = youtubeUrl && !uploadedUrl ? "يوتيوب" : "فيديو";
            }
        }
        const flatTarget = sermonsData.find(s => s.id === sermonId);
        if (flatTarget) {
            flatTarget.videoUrl = finalMediaUrl;
            if (youtubeUrl) flatTarget.youtubeUrl = youtubeUrl.trim();
            flatTarget.duration = youtubeUrl && !uploadedUrl ? "يوتيوب" : "فيديو";
        }
        saveDataToFile();
        return res.status(201).json({
            success: true,
            videoUrl: finalMediaUrl,
            message: "تم ربط الفيديو بالعظة وحفظه بنجاح"
        });
    }

    if (!title || !title.trim()) {
        return res.status(400).json({ error: "عنوان العظة مطلوب" });
    }

    const createdSermon = addSermonToStore({
        speakerName: speaker,
        title,
        summary,
        videoUrl: finalMediaUrl,
        youtubeUrl: youtubeUrl.trim()
    });

    res.status(201).json({
        success: true,
        videoUrl: finalMediaUrl,
        sermon: createdSermon,
        message: "تم حفظ العظة وتخزينها في data.json بنجاح"
    });
});

// حذف عظة (للأدمن فقط)
app.delete("/api/sermons/:id", requireAdmin, (req, res) => {
    const sermonId = req.params.id;
    let removedVideoUrl = "";
    let found = false;

    for (const sp of speakersData) {
        const idx = sp.sermons.findIndex(s => s.id === sermonId);
        if (idx !== -1) {
            removedVideoUrl = sp.sermons[idx].videoUrl || sp.sermons[idx].videoSrc || "";
            sp.sermons.splice(idx, 1);
            found = true;
        }
    }

    const flatIdx = sermonsData.findIndex(s => s.id === sermonId);
    if (flatIdx !== -1) {
        removedVideoUrl = removedVideoUrl || sermonsData[flatIdx].videoUrl || "";
        sermonsData.splice(flatIdx, 1);
        found = true;
    }

    if (!found) {
        return res.status(404).json({ error: "العظة غير موجودة على السيرفر" });
    }

    if (removedVideoUrl && removedVideoUrl.startsWith("/uploads/sermons/")) {
        const fileName = path.basename(removedVideoUrl);
        const fullFilePath = path.join(sermonUploadDir, fileName);
        fs.unlink(fullFilePath, () => {});
    }

    saveDataToFile();
    return res.json({ deleted: true, id: sermonId });
});

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError || err?.message === "صيغة الفيديو غير مدعومة") {
        return res.status(400).json({ error: err.message });
    }
    next(err);
});

// Endpoints التقويم الكنسي
app.get("/api/calendar", (req, res) => {
    const { month } = req.query;
    if (!month || month === "all") {
        return res.json(calendarData);
    }
    res.json(calendarData.filter(ev => ev.month === month));
});

app.post("/api/calendar", requireAdmin, (req, res) => {
    const { month, date, title, desc = "" } = req.body;
    const cleanMonth = (month || "").trim();
    const cleanDate = (date || "").trim();
    const cleanTitle = (title || "").trim();
    const cleanDesc = (desc || "").trim();

    if (!cleanMonth || !cleanDate || !cleanTitle) {
        return res.status(400).json({ error: "الشهر والتاريخ وعنوان المناسبة مطلوبون" });
    }

    const newEvent = {
        id: createUniqueId("cal"),
        month: cleanMonth,
        date: cleanDate,
        title: cleanTitle,
        desc: cleanDesc || "مناسبة كنسية مسجلة في منارة الكنيسة."
    };

    calendarData.unshift(newEvent);
    saveDataToFile();
    res.status(201).json(newEvent);
});

app.delete("/api/calendar/:id", requireAdmin, (req, res) => {
    const before = calendarData.length;
    calendarData = calendarData.filter(ev => ev.id !== req.params.id);
    if (calendarData.length === before) {
        return res.status(404).json({ error: "المناسبة غير موجودة" });
    }
    saveDataToFile();
    res.json({ deleted: true, id: req.params.id });
});

// Endpoints المفضلة
app.get("/api/favorites", (req, res) => {
    res.json(favoritesData);
});

app.post("/api/favorites", (req, res) => {
    const { type, title, link = "home.html" } = req.body;
    const cleanType = (type || "").trim();
    const cleanTitle = (title || "").trim();

    if (!cleanType || !cleanTitle) {
        return res.status(400).json({ error: "النوع والعنوان مطلوبان" });
    }

    const existing = favoritesData.find(
        item => item.title === cleanTitle && item.type === cleanType
    );

    if (existing) {
        return res.status(200).json({ ...existing, alreadyExists: true });
    }

    const newFav = {
        id: createUniqueId("f"),
        type: cleanType,
        title: cleanTitle,
        link
    };
    favoritesData.push(newFav);
    saveDataToFile();
    res.status(201).json(newFav);
});

app.delete("/api/favorites/:id", (req, res) => {
    const before = favoritesData.length;
    favoritesData = favoritesData.filter(item => item.id !== req.params.id);
    if (favoritesData.length === before) {
        return res.status(404).json({ error: "العنصر غير موجود" });
    }
    saveDataToFile();
    res.json({ deleted: true, id: req.params.id });
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "home.html"));
});

app.listen(PORT, () => {
    console.log(`منارة الكنيسة Backend شغال على http://localhost:${PORT}`);
});