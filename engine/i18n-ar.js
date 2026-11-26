/* Arabic for the lecture engine's own words: buttons, labels, messages, page titles. Loaded only on the pages of an
   Arabic subject (course.json "lang": "ar"; tools/build-course.mjs adds it to those pages, before the engine).

   The engine and its pages are written in English. This file watches the page as it is built and as it changes, and
   puts the Arabic in place of an English text only when the WHOLE text of a node (or of an aria-label, title or
   placeholder) is one of the engine's own words below. So the lecture's own text is never changed: a sentence of the
   lecture is never exactly "Next section". A MutationObserver runs before the browser draws, so the English is never
   seen. Text in code, pre, textarea and anything marked .no-i18n is left alone.

   W:  the engine's words, exactly as the engine writes them (without the spaces around them).
   P:  the engine's words that carry a number or a name, as patterns.
   A word that is still English on an Arabic page is missing here: on localhost the page lists them in
   window.FORLAB_I18N_MISSING (and in the console), so add it to W or P. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (!/^ar(-|$)/i.test(root.getAttribute("lang") || "") || !window.MutationObserver) return;

  var W = {
    /* the lecture page: top bar, contents, side panel */
    "Contents": "المحتويات", "Find": "بحث", "Recall": "الاسترجاع", "All lectures": "كل المحاضرات",
    "All lectures →": "كل المحاضرات ←", "← All lectures": "→ كل المحاضرات",
    "Breadcrumb": "مسار التنقل", "Lecture contents": "محتويات المحاضرة", "In this lecture": "في هذه المحاضرة",
    "Final quiz": "الاختبار النهائي", "Summary page": "صفحة الملخص", "Lecture": "المحاضرة",
    "Find in this lecture": "ابحث في هذه المحاضرة", "Find in this lecture ( / )": "ابحث في هذه المحاضرة ( / )",
    "Close find": "أغلق البحث", "Next match": "النتيجة التالية", "Previous match": "النتيجة السابقة",
    "Active recall mode": "وضع الاسترجاع النشط",
    "Active recall: blur key terms and tap to reveal": "الاسترجاع النشط: تُخفى المصطلحات الأساسية، فانقر لإظهارها",
    "Show lecture instructions": "أظهر تعليمات المحاضرة",
    "Class activities and the “What to do” steps from the slides. Turn off to keep only the material to revise.": "أنشطة الصف وخطوات «ماذا تفعل» من الشرائح. أوقفها لتبقى المادة التي تراجعها فقط.",
    "Study notes": "ملاحظات الدراسة", "Highlight words that carry a note.": "ميّز الكلمات التي عليها ملاحظة.",
    "Blur key terms across the lecture; tap any blurred pill to test your memory.": "تُخفى المصطلحات الأساسية في المحاضرة كلها؛ انقر أي مصطلح مخفي لتختبر ذاكرتك.",
    "Your progress": "تقدّمك", "Sections": "الأقسام", "Practice": "التمارين", "Quiz": "الاختبار",
    "Reset this lecture": "أعد ضبط هذه المحاضرة", "not taken yet": "لم تقدّمه بعد", "none in this lecture": "لا تمارين في هذه المحاضرة",
    "Lecture completed.": "أكملت المحاضرة.", "Your reader reference": "رقمك المرجعي",
    /* the sign-in card, and when a lecture cannot be loaded */
    "Lectures are open to Forlab accounts. Sign in, or create a free account in a few seconds; your progress, notes and quiz scores are saved to it.": "المحاضرات متاحة لحسابات Forlab. سجّل الدخول، أو أنشئ حسابًا مجانيًا في ثوانٍ؛ يُحفظ فيه تقدّمك وملاحظاتك ونتائج اختباراتك.",
    "Sign in or create an account": "سجّل الدخول أو أنشئ حسابًا",
    "This lecture could not be loaded. Check your connection and try again.": "تعذّر تحميل هذه المحاضرة. تحقّق من اتصالك وحاول مرة أخرى.",
    "Access from your network is blocked.": "الوصول من شبكتك محظور.",
    /* the opening of the lecture */
    "Opening the lecture…": "جارٍ فتح المحاضرة…", "Start the lecture": "ابدأ المحاضرة", "Flashcards": "البطاقات",
    "Go to the quiz": "اذهب إلى الاختبار", "By the end, you will be able to": "في نهاية هذه المحاضرة ستكون قادرًا على:",
    "Optional": "اختياري", "Mark as read": "علّم كمقروء", "Read": "مقروء", "Next section": "القسم التالي",
    "Other lectures": "محاضرات أخرى", "References used in this lecture": "المراجع المستخدمة في هذه المحاضرة",
    "© 2026 Forlab. All rights reserved. The lecture texts, questions, notes and design may not be copied, republished or shared without permission.": "© 2026 Forlab. جميع الحقوق محفوظة. لا يجوز نسخ نصوص المحاضرات أو أسئلتها أو ملاحظاتها أو تصميمها أو إعادة نشرها أو مشاركتها دون إذن.",
    /* the extra quiz and summary cards at the end of a lecture */
    "Extra quiz": "الاختبار الإضافي", "Game mode · Extra quiz": "وضع اللعب · الاختبار الإضافي",
    "Think you have mastered it?": "هل تظن أنك أتقنتها؟", "Play ▸": "العب ▸",
    "Five rounds from easy to extreme: quick questions, spot the error, a crossword, a sorting game and a final round of precise questions. Your mark appears when you hand in.": "جولات من السهل إلى الأصعب: أسئلة سريعة، واكتشاف الخطأ، وكلمات متقاطعة، ولعبة تصنيف، وجولة أخيرة من الأسئلة الدقيقة. تظهر علامتك عند التسليم.",
    "The whole lecture on one page": "المحاضرة كلها في صفحة واحدة", "Open the summary ▸": "افتح الملخص ▸",
    /* practice and the final quiz */
    "Try again": "حاول مرة أخرى", "Check": "تحقّق", "Show the answer": "أظهر الإجابة", "Type the answer": "اكتب الإجابة",
    "The answer:": "الإجابة:", "Right.": "صحيح.", "Correct.": "صحيح.", "See my result": "اعرض نتيجتي", "Quiz prep": "التحضير للاختبار", "Right:": "صحيح:", "Not yet.": "ليس بعد.", "Not quite.": "ليس تمامًا.",
    "Try again, or show the answer.": "حاول مرة أخرى، أو أظهر الإجابة.", "Answer": "الإجابة",
    "Check what you learned": "تحقّق مما تعلّمته", "Next question": "السؤال التالي", "Start": "ابدأ",
    "to answer,": "للإجابة،", "for the next question.": "للسؤال التالي.",
    "A": "أ", "B": "ب", "C": "ج", "D": "د", "E": "هـ",
    "Next →": "التالي ←", "← Back": "→ السابق", "▶ Play": "▶ تشغيل", "❚❚ Pause": "❚❚ إيقاف مؤقت",
    "Got it →": "فهمت ←", "← Review again": "→ راجع مرة أخرى", "Did you remember it?": "هل تذكّرتها؟",
    "Tap to hear": "انقر لتسمع", "Loading": "جارٍ التحميل",
    /* the order block (steps in order) */
    "Clean run": "أداء بلا خطأ", "All in order": "كلها بالترتيب", "in a row": "على التوالي",
    /* flashcards */
    "Close flashcards": "أغلق البطاقات", "Flip card": "اقلب البطاقة", "Flip flashcard": "اقلب البطاقة",
    "Tap or press Space to flip": "انقر أو اضغط Space لقلب البطاقة",
    /* notes */
    "Your notes": "ملاحظاتك",
    /* the extra-quiz page */
    "Rounds": "الجولات", "Hand in": "سلّم الإجابات", "Keep going": "تابع الحل", "Hand in your paper?": "أتسلّم ورقتك؟",
    "Tap an item, then tap its group. Tap a placed item and then the tray to take it back.": "انقر عنصرًا، ثم انقر مجموعته. لإرجاع عنصر وضعته، انقره ثم انقر مكان البطاقات.",
    "Cancel": "إلغاء", "OK": "موافق", "Reset lecture": "أعد ضبط المحاضرة", "Reset subject": "أعد ضبط المادة",
    "Your reading, practice and quiz progress for this lecture will be cleared.": "سيُمحى تقدّمك في القراءة والتمارين والاختبار في هذه المحاضرة.",
    "Your reading, practice and quiz progress for every lecture in this subject will be cleared.": "سيُمحى تقدّمك في القراءة والتمارين والاختبار في كل محاضرات هذه المادة.", "Hand in your paper": "سلّم ورقتك", "Cards to sort": "بطاقات للتصنيف", "Time": "الوقت",
    "Setting up the board…": "جارٍ تجهيز اللوحة…", "marks": "العلامات", "questions": "الأسئلة", "rounds": "الجولات",
    /* a subject's lecture list page (subjects/<id>/index.html: its script, the same in every copy) */
    "All subjects": "كل المواد", "Choose a lecture": "اختر محاضرة", "Weeks": "الأسابيع", "Jump to a week": "انتقل إلى أسبوع",
    "Open all weeks": "افتح كل الأسابيع", "Close all weeks": "أغلق كل الأسابيع", "Up next": "التالية",
    "Completed": "مكتملة", "In progress": "قيد الدراسة", "Not started": "لم تبدأ", "lectures completed": "أُكملت",
    "quiz not taken": "لم تقدّم الاختبار", "Reset": "إعادة ضبط", "Reset this subject": "أعد ضبط هذه المادة",
    "Extra quiz attempts": "محاولات الاختبار الإضافي", "Find a lecture": "ابحث عن محاضرة",
    "Find a lecture: title, code or topic": "ابحث عن محاضرة: العنوان أو الرقم أو الموضوع",
    "A lecture is completed when you have read every required section and scored 80% or more in its quiz.": "تكتمل المحاضرة عندما تقرأ كل أقسامها المطلوبة وتحصل على 80% أو أكثر في اختبارها.",
    "A lecture is completed when you have read every required section and scored 80% or more in its quiz. Progress is kept in this browser; sign in from the settings button to keep it on every device.": "تكتمل المحاضرة عندما تقرأ كل أقسامها المطلوبة وتحصل على 80% أو أكثر في اختبارها. يُحفظ تقدّمك في هذا المتصفح؛ سجّل الدخول من زر الإعدادات لتحفظه على كل أجهزتك.",
    "© 2026 Forlab. All rights reserved.": "© 2026 Forlab. جميع الحقوق محفوظة.",
    /* the site's top bar and account (theme.js) */
    "Sign in": "تسجيل الدخول", "Sign up": "إنشاء حساب", "Create account": "أنشئ حسابًا", "Admin": "المشرف",
    "Admin page": "صفحة المشرف", "Open the Forlab admin page": "افتح صفحة المشرف في Forlab",
    "Create a free account to keep your progress on every device": "أنشئ حسابًا مجانيًا لتحفظ تقدّمك على كل أجهزتك",
    "Sign in to keep your progress on every device": "سجّل الدخول لتحفظ تقدّمك على كل أجهزتك",
    /* XP ranks (theme.js) */
    "Curious Spark": "شرارة الفضول", "Bit Explorer": "مستكشف البتات", "Logic Builder": "باني المنطق",
    "Circuit Crafter": "صانع الدوائر", "Algorithm Architect": "مهندس الخوارزميات", "Systems Virtuoso": "بارع الأنظمة",
    "Forlab Grandmaster": "أستاذ Forlab الكبير", "Lab Legend": "أسطورة المختبر",
    /* the voice controls: hidden on an Arabic page (no reading aloud), named in Arabic for screen readers */
    "Voice": "الصوت", "Voice controls": "أدوات الصوت", "Voice: hear the lecture read aloud": "الصوت: استمع إلى المحاضرة مقروءة",
    "Click any text to listen from there": "انقر أي نص لتستمع منه", "Tap or hold any text to listen from there": "انقر أي نص أو اضغط عليه مطولًا لتستمع منه",
    "Read this section from the top": "اقرأ هذا القسم من بدايته", "Section": "القسم", "Pause or resume": "إيقاف مؤقت أو متابعة",
    "Stop": "إيقاف", "Reading speed": "سرعة القراءة", "Turn voice off": "أوقف الصوت", "Mute voice": "اكتم الصوت",
    "Male": "ذكر", "Female": "أنثى", "Male voice": "صوت ذكر", "Female voice": "صوت أنثى", "Male or female voice": "صوت ذكر أو أنثى",
    "Switch to female voice": "بدّل إلى صوت أنثى", "Switch to male voice": "بدّل إلى صوت ذكر",
    "Voice: male. Switch to female voice": "الصوت: ذكر. بدّل إلى صوت أنثى", "Voice: female. Switch to male voice": "الصوت: أنثى. بدّل إلى صوت ذكر"
  };
  /* numbers in Arabic: 1 and 2 have forms of their own, 3 to 10 take the plural, 11 and more the singular */
  function count(n, one, two, few, many) { n = +n; return n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + " " + few : n + " " + many; }
  var P = [
    [/^(.+) — (.+) — For[Ll]ab$/, function (m, a, b) { return tr1(a) + " — " + b + " — ForLab"; }],
    [/^(.+) — For[Ll]ab$/, function (m, a) { return tr1(a) + " — ForLab"; }],
    [/^Lecture (\d+\.\d+): (.+)$/, "المحاضرة $1: $2"],
    [/^Lecture (\d+\.\d+)$/, "المحاضرة $1"],
    [/^Lecture (\d+\.\d+) · Extra quiz$/, "المحاضرة $1 · الاختبار الإضافي"],
    [/^Extra quiz · Lecture (\d+\.\d+)$/, "الاختبار الإضافي · المحاضرة $1"],
    [/^Final quiz · Lecture (\d+\.\d+)$/, "الاختبار النهائي · المحاضرة $1"],
    [/^Speed Flashcards for Lecture (\d+\.\d+)$/, "بطاقات سريعة للمحاضرة $1"],
    [/^Speed Flashcards · Lecture (\d+\.\d+)$/, "بطاقات سريعة · المحاضرة $1"],
    [/^(.+) · Week (\d+) · Lecture (\d+\.\d+)$/, "$1 · الأسبوع $2 · المحاضرة $3"],
    [/^(\d+) sections$/, function (m, n) { return count(n, "قسم واحد", "قسمان", "أقسام", "قسمًا"); }],
    [/^about (\d+) minutes$/, function (m, n) { return "نحو " + (+n >= 3 && +n <= 10 ? n + " دقائق" : n + " دقيقة"); }],
    [/^(\d+)-question quiz$/, function (m, n) { return "اختبار من " + count(n, "سؤال واحد", "سؤالين", "أسئلة", "سؤالًا"); }],
    [/^(\d+) \/ (\d+) \(\+(\d+) optional\)$/, "$1 / $2 ($3 اختياري)"],
    [/^best (\d+) \/ (\d+) · (\d+) attempts?$/, "أفضل نتيجة $1 / $2 · المحاولات: $3"],
    [/^To complete: read every section and score (\d+) or more in the quiz\.$/, "لإكمال المحاضرة: اقرأ كل الأقسام واحصل على $1 أو أكثر في الاختبار."],
    [/^Question (\d+) of (\d+)$/, "السؤال $1 من $2"],
    [/^Q(\d+)$/, "س$1"],
    [/^Step (\d+)$/, "الخطوة $1"],
    [/^Step (\d+) \?$/, "الخطوة $1 ؟"],
    [/^Step (\d+) of (\d+)$/, "الخطوة $1 من $2"],
    [/^Your answer for question (\d+)$/, "إجابتك عن السؤال $1"],
    [/^Reset Lecture (\d+\.\d+)\?$/, "أتعيد ضبط المحاضرة $1؟"],
    [/^(\d+) questions? (?:is|are) still unanswered\. Unanswered questions get no mark\.$/, function (m, n) { return (+n === 1 ? "بقي سؤال واحد" : +n === 2 ? "بقي سؤالان" : "بقي " + count(n, "", "", "أسئلة", "سؤالًا")) + " بلا إجابة. لا علامة للسؤال الذي لا إجابة له."; }],
    [/^Sign in to read Lecture (\d+\.\d+)\.$/, "سجّل الدخول لتقرأ المحاضرة $1."],
    [/^(\d+) to go\.$/, "بقي $1."],
    [/^(.+) comes first\. Now step (\d+)\.$/, "«$1» أولًا. والآن الخطوة $2."],
    [/^(.+) comes later\. Which one comes at step (\d+)\?$/, "مكان «$1» لاحقًا. ما الذي يأتي في الخطوة $2؟"],
    [/^All (\d+) in order, with no wrong tap\.$/, "كلها بالترتيب ($1)، بلا نقرة خاطئة."],
    [/^All (\d+) in order\.$/, "كلها بالترتيب ($1)."],
    [/^Wrong taps: (\d+)\. Try again for a clean run\.$/, "النقرات الخاطئة: $1. حاول مرة أخرى لأداء بلا خطأ."],
    [/^Wrong taps: (\d+)$/, "النقرات الخاطئة: $1"],
    [/^(\d+) of (\d+), no wrong tap$/, "$1 من $2، بلا نقرة خاطئة"],
    [/^of (\d+) correct$/, "من $1 صحيحة"],
    [/^LVL (\d+)$/, "المستوى $1"],
    [/^(\d+) of (\d+)$/, "$1 من $2"],
    [/^(\d+) \/ (\d+) done$/, "$1 / $2 مكتملة"],
    [/^(\d+) \/ (\d+) sections$/, "الأقسام $1 / $2"],
    [/^practice (\d+) \/ (\d+)$/, "التمارين $1 / $2"],
    [/^quiz best (\d+) \/ (\d+)$/, "أفضل نتيجة في الاختبار $1 / $2"],
    [/^(\d+) of (\d+) sections read across all lectures\.$/, "قرأت $1 من $2 من الأقسام في كل المحاضرات."],
    [/^Start with Lecture (\d+\.\d+)$/, "ابدأ بالمحاضرة $1"],
    [/^Next: Lecture (\d+\.\d+)$/, "التالية: المحاضرة $1"],
    [/^Continue Lecture (\d+\.\d+)$/, "تابع المحاضرة $1"],
    [/^Continue Lecture (\d+\.\d+), section (\d+)$/, "تابع المحاضرة $1، القسم $2"],
    [/^Revise from Lecture (\d+\.\d+)$/, "راجع من المحاضرة $1"],
    [/^Week (\d+)$/, "الأسبوع $1"],
    [/^Week (\d+), up next$/, "الأسبوع $1، التالي"],
    [/^Week (\d+), (\d+) of (\d+) lectures completed(, up next)?$/, function (m, w, d, n, up) { return "الأسبوع " + w + "، أُكملت " + d + " من " + n + (up ? "، التالي" : ""); }],
    [/^Reset progress for Lecture (\d+\.\d+)$/, "أعد ضبط التقدّم في المحاضرة $1"],
    [/^Extra quiz attempts for Lecture (\d+\.\d+)$/, "محاولات الاختبار الإضافي للمحاضرة $1"],
    [/^© (\d{4}) Forlab\. All rights reserved\.$/, "© $1 Forlab. جميع الحقوق محفوظة."],
    [/^(\d+) XP$/, "$1 XP"],
    [/^(\d+) \/ (\d+) to Lv\.(\d+)$/, "$1 / $2 حتى المستوى $3"],
    [/^(\d+) \/ (\d+) answered$/, "أجبت عن $1 من $2"],
    [/^(\d+) \/ (\d+) mastered$/, "أتقنت $1 من $2"],
    [/^(\d+) marks?$/, "العلامات: $1"],
    [/^Round (\d+) of (\d+) · (\d+) marks?$/, "الجولة $1 من $2 · العلامات: $3"],
    [/^(\d+) rounds, from easy to extreme\. Move between rounds as you like and change any answer; nothing is marked until you hand your paper in\.$/, "عدد الجولات: $1، من السهل إلى الأصعب. تنقّل بين الجولات كما تشاء وغيّر أي إجابة؛ لا يُصحَّح شيء حتى تسلّم ورقتك."],
    [/^(\d+) questions on the content of this lecture, with the explanation after every answer\. Keyboard:$/, "عدد الأسئلة: $1، عن محتوى هذه المحاضرة، مع الشرح بعد كل إجابة. لوحة المفاتيح:"],
    [/^© (\d{4}) Forlab\. All rights reserved\. The lecture texts, questions, notes and design may not be copied, republished or shared without permission\.$/, "© $1 Forlab. جميع الحقوق محفوظة. لا يجوز نسخ نصوص المحاضرات أو أسئلتها أو ملاحظاتها أو تصميمها أو إعادة نشرها أو مشاركتها دون إذن."]
  ];
  /* words that stay as they are: the name of the site, its logo's two halves, key names and the streak */
  var KEEP = { "For": 1, "Lab": 1, "Forlab": 1, "ForLab": 1, "Enter": 1, "Space": 1, "Esc": 1 };

  /* a part of a longer text (a page title): its Arabic, or the part as it is */
  function tr1(part) { var out = tr(part); return out === null ? part : out.trim(); }

  var ATTRS = ["aria-label", "title", "placeholder"];
  /* key names (<kbd>) stay as they are: the keys on the keyboard are A–D, Enter, Space */
  var SKIP = { SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, TEXTAREA: 1, NOSCRIPT: 1, KBD: 1 };
  var DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var missing = DEV ? (window.FORLAB_I18N_MISSING = []) : null;

  /* the Arabic for one text, or null to leave it as it is */
  function tr(text) {
    var t = text.replace(/\s+/g, " ").trim();
    if (!t || !/[A-Za-z]/.test(t)) return null;
    if (KEEP[t] || /^🔥/.test(t) || (/^[A-Za-z]$/.test(t) && !/^[A-E]$/.test(t))) return null;
    /* a text that already holds Arabic is either translated already or a message made of the lecture's own words and
       the engine's English ("«…» comes first"): only the patterns can apply, and nothing is missing */
    var arabic = /[\u0600-\u06FF]/.test(t);
    var hit = !arabic && Object.prototype.hasOwnProperty.call(W, t) ? W[t] : null;
    for (var i = 0; hit === null && i < P.length; i++) if (P[i][0].test(t)) hit = t.replace(P[i][0], P[i][1]);
    if (hit === null && arabic) return null;
    if (hit === null) {
      if (missing && missing.indexOf(t) === -1) { missing.push(t); if (window.console) console.debug("i18n-ar: no Arabic for “" + t + "”"); }
      return null;
    }
    /* keep the spaces around it, which the layout may need */
    var lead = text.match(/^\s*/)[0], tail = text.match(/\s*$/)[0];
    return lead + hit + tail;
  }
  function skipped(el) {
    for (var n = el; n && n !== root; n = n.parentElement) {
      if (SKIP[n.nodeName] || (n.classList && n.classList.contains("no-i18n")) || n.isContentEditable) return true;
    }
    return false;
  }
  function text(node) {
    if (!node.parentElement || skipped(node.parentElement)) return;
    var out = tr(node.nodeValue);
    if (out !== null && out !== node.nodeValue) node.nodeValue = out;
  }
  function attrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v) { var out = tr(v); if (out !== null && out !== v) el.setAttribute(ATTRS[i], out); }
    }
  }
  function walk(node) {
    if (node.nodeType === 3) { text(node); return; }
    if (node.nodeType !== 1 || skipped(node)) return;
    attrs(node);
    var tw = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.nodeType === 1 && SKIP[n.nodeName] ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    for (var n = tw.nextNode(); n; n = tw.nextNode()) { if (n.nodeType === 3) text(n); else attrs(n); }
  }

  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === "characterData") text(m.target);
      else if (m.type === "attributes") { if (!skipped(m.target)) attrs(m.target); }
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
    }
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  walk(root);

  /* for the engine and tests: the Arabic for one of the engine's texts, or the text itself */
  window.ForlabI18n = { lang: "ar", t: function (s) { var out = tr(String(s)); return out === null ? s : out; } };
})();
