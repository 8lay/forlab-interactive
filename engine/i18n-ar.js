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
    "Final quiz": "الاختبار النهائي", "Summary page": "صفحة الملخص", "Lecture": "المحاضرة", "Unit": "الوحدة",
    "Find in this lecture": "ابحث في هذه المحاضرة", "Find in this lecture ( / )": "ابحث في هذه المحاضرة ( / )",
    "Close find": "أغلق البحث", "Next match": "النتيجة التالية", "Previous match": "النتيجة السابقة",
    "Active recall mode": "وضع الاسترجاع النشط",
    "Active recall: blur key terms and tap to reveal": "الاسترجاع النشط: تُخفى المصطلحات الأساسية، فانقر لإظهارها",
    "Show lecture instructions": "أظهر تعليمات المحاضرة",
    "Class activities and the “What to do” steps from the slides. Turn off to keep only the material to revise.": "أنشطة الصف وخطوات «ماذا تفعل» من الشرائح. أوقفها لتبقى المادة التي تراجعها فقط.",
    "Study notes": "ملاحظات الدراسة", "Highlight words that carry a note.": "ميّز الكلمات التي عليها ملاحظة.",
    "Highlighted for all students, with no note.": "مُظلَّل لجميع الطلبة، بلا ملاحظة.",
    "Add note": "أضف ملاحظة", "Highlight": "تظليل", "For all": "للجميع",
    "Highlight this for all students, with or without a note": "ظلّل هذا لجميع الطلبة، مع ملاحظة أو بدونها",
    "Your note": "ملاحظتك", "Edit your note": "تعديل ملاحظتك", "Your notes": "ملاحظاتك", "highlight": "تظليل",
    "Write a note about this text": "اكتب ملاحظة حول هذا النص", "Save": "حفظ",
    "Highlight for all students": "تظليل لجميع الطلبة", "Edit · all students": "تعديل · لجميع الطلبة",
    "Study note": "ملاحظة دراسية", "(optional)": "(اختياري)",
    "Leave empty to highlight only, or write a note everyone can open": "اتركه فارغًا للتظليل فقط، أو اكتب ملاحظة يفتحها الجميع",
    "Update note": "تحديث الملاحظة", "Publish note": "نشر الملاحظة", "Save as highlight": "حفظ كتظليل",
    "Highlight, no note yet.": "تظليل بلا ملاحظة بعد.",
    "Edit": "تعديل", "Delete": "حذف", "Deleting…": "جارٍ الحذف…", "Saving…": "جارٍ الحفظ…",
    "Universal study note deleted": "حُذفت الملاحظة الدراسية العامة",
    "Could not delete study note": "تعذّر حذف الملاحظة الدراسية",
    "Admin role required.": "يتطلّب صلاحية المشرف.",
    "Study note updated": "حُدّثت الملاحظة الدراسية",
    "Study note published for all students": "نُشرت الملاحظة الدراسية لجميع الطلبة",
    "Highlighted for all students": "ظُلّل لجميع الطلبة",
    "Could not save study note": "تعذّر حفظ الملاحظة الدراسية",
    "Could not copy": "تعذّر النسخ",
    "Select a shorter passage (up to 400 characters) to copy it or add a note.": "حدّد مقطعًا أقصر (حتى 400 حرف) لنسخه أو إضافة ملاحظة عليه.",
    "Blur key terms across the lecture; tap any blurred pill to test your memory.": "تُخفى المصطلحات الأساسية في المحاضرة كلها؛ انقر أي مصطلح مخفي لتختبر ذاكرتك.",
    "Your progress": "تقدّمك", "Sections": "الأقسام", "Practice": "التمارين", "Quiz": "الاختبار",
    "Reset this lecture": "أعد ضبط هذه المحاضرة", "not taken yet": "لم تقدّمه بعد", "none in this lecture": "لا تمارين في هذه المحاضرة",
    "Lecture completed.": "أكملت المحاضرة.", "Your reader reference": "رقمك المرجعي",
    /* the sign-in card, and when a lecture cannot be loaded */
    "Lectures are open to Forlab accounts. Sign in, or create a free account in a few seconds; your progress, notes and quiz scores are saved to it.": "المحاضرات متاحة لحسابات Forlab. سجّل الدخول، أو أنشئ حسابًا مجانيًا في ثوانٍ؛ يُحفظ فيه تقدّمك وملاحظاتك ونتائج اختباراتك.",
    "Sign in or create an account": "سجّل الدخول أو أنشئ حسابًا",
    "This lecture could not be loaded. Check your connection and try again.": "تعذّر تحميل هذه المحاضرة. تحقّق من اتصالك وحاول مرة أخرى.",
    "Access from your network is blocked.": "الوصول من شبكتك محظور.",
    "The extra quiz is open to Forlab accounts. Sign in, or create a free account in a few seconds.": "الاختبار الإضافي متاح لحسابات Forlab. سجّل الدخول، أو أنشئ حسابًا مجانيًا في ثوانٍ.",
    "Sign in to play the extra quiz.": "سجّل الدخول لتلعب الاختبار الإضافي.", "Please sign in again.": "سجّل الدخول مرة أخرى.", "Check your connection and try again.": "تحقّق من اتصالك وحاول مرة أخرى.", "The quiz could not be loaded": "تعذّر تحميل الاختبار",
    "The summary is for Forlab accounts, like the lecture. Sign in, or create a free account in a few seconds.": "الملخص لحسابات Forlab، مثل المحاضرة. سجّل الدخول، أو أنشئ حسابًا مجانيًا في ثوانٍ.",
    "The summary could not be loaded. Check your connection and try again.": "تعذّر تحميل الملخص. تحقّق من اتصالك وحاول مرة أخرى.",
    /* the opening of the lecture */
    "Opening the lecture…": "جارٍ فتح المحاضرة…", "Start the lecture": "ابدأ المحاضرة", "Flashcards": "البطاقات", "Study sheet": "ورقة الحفظ والتدريب",
    "Go to the quiz": "اذهب إلى الاختبار", "By the end, you will be able to": "في نهاية هذه المحاضرة ستكون قادرًا على:",
    "Optional": "اختياري", "Mark as read": "علّم كمقروء", "Read": "مقروء",
    /* the case board of a cinema unit (09-case-board.js) */
    "Case file": "ملف الوحدة", "Overview": "نظرة عامة", "Auto tour": "جولة تلقائية", "Stop tour": "إيقاف الجولة", "Full screen": "ملء الشاشة",
    "Exit full screen": "الخروج من ملء الشاشة", "Enter the unit": "ادخل إلى الوحدة", "Open this section": "افتح هذا القسم", "Previous": "السابق", "Next": "التالي", "Next section": "القسم التالي",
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
    "Next →": "التالي ←", "← Back": "→ السابق", "← Prev": "→ السابق", "Show all": "أظهر الكل", "Reveal all": "أظهر الكل", "▶ Play": "▶ تشغيل", "❚❚ Pause": "❚❚ إيقاف مؤقت",
    "Got it →": "فهمت ←", "← Review again": "→ راجع مرة أخرى", "Did you remember it?": "هل تذكّرتها؟",
    "Tap to hear": "انقر لتسمع", "Loading": "جارٍ التحميل",
    /* the order block (steps in order) */
    "Clean run": "أداء بلا خطأ", "All in order": "كلها بالترتيب", "in a row": "على التوالي",
    /* flashcards */
    "Close flashcards": "أغلق البطاقات", "Flip card": "اقلب البطاقة", "Flip flashcard": "اقلب البطاقة",
    "Tap or press Space to flip": "انقر البطاقة أو اضغط مفتاح المسافة لقلبها",
    /* the recall cards in a section, and a section's map */
    "Remember it": "تذكّرها", "Start again": "ابدأ من جديد", "All cards known. Well done.": "عرفت البطاقات كلها. أحسنت.",
    "In this section": "في هذا القسم",
    /* order of time (order, time: true), and the owner's extra explanations (explain, {{…}}) */
    "Earliest ?": "الأقدم ؟", "?": "؟", "Latest ?": "الأحدث ؟", "Put them in order of time": "رتّبها بحسب الزمن",
    "Extra explanation": "توضيح إضافي",
    /* memory hooks (hook) and exam questions (drill) */
    "Memory hook": "ملقط ذاكرة", "List": "عدّد", "Give the reason": "علّل",
    "Hide the answer": "أخفِ الإجابة",
    "Drag each card to its group, or tap a card and then a group.": "اسحب كل بطاقة إلى مجموعتها، أو انقر بطاقة ثم مجموعتها.", "Tap the steps in order": "انقر البطاقات بالترتيب", "Advertisement": "إعلان",
    /* exam anchors, the folding lists */
    "Search the other lectures too": "ابحث في المحاضرات الأخرى أيضًا", "Key concept": "مفهوم مفتاحي",
    /* words that appear only after a tap: card tabs, reveal tiles, the sorting game, the end of the flashcards, Find */
    "One at a time": "واحدة في كل مرة",
    /* the extra quiz's result, and the attempts record on the lecture list */
    "Outstanding": "ممتاز", "Very good": "جيد جدًا", "Good": "جيد", "A pass": "ناجح", "Keep practising": "تابع التدرّب",
    "Review the answers": "راجع الإجابات", "Play again": "العب مرة أخرى", "Back to the lecture": "عُد إلى المحاضرة",
    "Answers and explanations": "الإجابات والشرح", "Right": "صحيحة", "Not answered": "لم تُجب", "Your answer": "إجابتك",
    "a new best": "أفضل نتيجة جديدة", "Extra quiz completed": "أنهيت الاختبار الإضافي", "Extra quiz · New best!": "الاختبار الإضافي · أفضل نتيجة جديدة!",
    "Your attempts": "محاولاتك", "Close": "إغلاق", "Reset this subject?": "أتعيد ضبط هذه المادة؟", "Play the extra quiz": "العب الاختبار الإضافي",
    "No attempts yet. Play the extra quiz for": "لا محاولات بعد. العب الاختبار الإضافي في",
    "and every mark you hand in will be listed here.": "وستظهر هنا كل علامة تسلّمها.",
    "attempt": "محاولة", "attempts": "محاولات", "best": "الأفضل", "latest": "الأخيرة", "Hide": "إخفاء", "Not quite:": "ليس تمامًا:", "belongs in": "مكانها في",
    "Practice again": "تدرّب مرة أخرى", "Not in this lecture": "ليست في هذه المحاضرة",
    "Looking in the other lectures…": "جارٍ البحث في المحاضرات الأخرى…", "Not found in any lecture.": "لا توجد في أي محاضرة.",
    "Not in any other lecture.": "ليست في أي محاضرة أخرى.", "Remember this": "ثبّت المعلومة", "Watch out": "انتبه", "Hide all": "أخفِ الكل",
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
    "Open all weeks": "افتح كل الأسابيع", "Close all weeks": "أغلق كل الأسابيع", "Units": "الوحدات", "Jump to a unit": "انتقل إلى وحدة", "Open all units": "افتح كل الوحدات", "Close all units": "أغلق كل الوحدات", "Up next": "التالية",
    "Completed": "مكتملة", "In progress": "قيد الدراسة", "Not started": "لم تبدأ", "lectures completed": "أُكملت",
    "quiz not taken": "لم تقدّم الاختبار", "Reset": "إعادة ضبط", "Reset this subject": "أعد ضبط هذه المادة",
    "Extra quiz attempts": "محاولات الاختبار الإضافي", "Find a lecture": "ابحث عن محاضرة",
    "Find a lecture: title, code or topic": "ابحث عن محاضرة: العنوان أو الرقم أو الموضوع",
    "A lecture is completed when you have read every required section and scored 80% or more in its quiz.": "تكتمل المحاضرة عندما تقرأ كل أقسامها المطلوبة وتحصل على 80% أو أكثر في اختبارها.",
    "A lecture is completed when you have read every required section and scored 80% or more in its quiz. Progress is kept in this browser; sign in from the settings button to keep it on every device.": "تكتمل المحاضرة عندما تقرأ كل أقسامها المطلوبة وتحصل على 80% أو أكثر في اختبارها. يُحفظ تقدّمك في هذا المتصفح؛ سجّل الدخول من زر الإعدادات لتحفظه على كل أجهزتك.",
    "© 2026 Forlab. All rights reserved.": "© 2026 Forlab. جميع الحقوق محفوظة.",
    /* paying for a subject with CliQ (engine/cliq.js, and the banner on a subject's list page) */
    "Loading CliQ payment status…": "جارٍ تحميل حالة الدفع عبر CliQ…", "Could not load payment status.": "تعذّر تحميل حالة الدفع.",
    "Network error while loading payment details.": "خطأ في الشبكة أثناء تحميل تفاصيل الدفع.",
    "Lectures 4.1+ access": "الوصول إلى المحاضرات من 4.1 فما بعد", "Lectures 4.1+ require subject access": "المحاضرات من 4.1 فما بعد تحتاج إلى فتح المادة",
    "Lectures 1.1 – 3.3 are free. Sign in to check your access or unlock Lectures 4.1+ via CliQ.": "المحاضرات من 1.1 إلى 3.3 مجانية. سجّل الدخول لتتحقق من وصولك أو لتفتح المحاضرات من 4.1 فما بعد عبر CliQ.",
    "Lectures 1.1 – 3.3 are free. Unlock all Lectures 4.1+ with a one-time CliQ transfer.": "المحاضرات من 1.1 إلى 3.3 مجانية. افتح كل المحاضرات من 4.1 فما بعد بتحويل واحد عبر CliQ.",
    "Sign in to your Forlab account to check access or unlock Lectures 4.1+ via CliQ.": "سجّل الدخول إلى حسابك في Forlab لتتحقق من وصولك أو لتفتح المحاضرات من 4.1 فما بعد عبر CliQ.",
    "CliQ · Locked": "CliQ · مقفلة", "Unlocked": "مفتوحة", "Pending verification": "بانتظار التحقق", "Admin access": "وصول المشرف",
    "is part of the paid section of": "جزء من القسم المدفوع من مادة", ". One CliQ payment unlocks": ". دفعة واحدة عبر CliQ تفتح",
    "all Lectures 4.1+": "كل المحاضرات من 4.1 فما بعد", "(including summaries and extra quizzes) for this subject.": "(بما فيها الملخصات والاختبارات الإضافية) في هذه المادة.",
    "One-time subject unlock": "فتح المادة مرة واحدة", "Unlock via CliQ": "افتح عبر CliQ",
    "Server-verified checkout: you will get a unique reference code and CliQ transfer instructions. Access unlocks as soon as an admin verifies your transfer.": "دفع يتحقق منه الخادم: ستحصل على رمز مرجعي خاص وتعليمات التحويل عبر CliQ، ويُفتح الوصول حالما يتحقق المشرف من تحويلك.",
    "CliQ receiver details are being configured by the admin. Please check back shortly.": "يعمل المشرف على إعداد بيانات مستلم CliQ. عُد بعد قليل.",
    "Could not create checkout order.": "تعذّر إنشاء طلب الدفع.", "Connection error. Please try again.": "خطأ في الاتصال. حاول مرة أخرى.", "Connection error.": "خطأ في الاتصال.",
    "Transfer the exact amount via CliQ": "حوّل المبلغ نفسه تمامًا عبر CliQ", "Confirm your 100% discounted order": "أكّد طلبك المخفّض بنسبة 100%",
    "Exact Payable Amount (locked)": "المبلغ المطلوب بالضبط (ثابت)", "Copy": "نسخ", "Copied": "نُسخ", "CliQ Alias": "اسم CliQ المستعار",
    "Receiver Name": "اسم المستلم", "Bank Name": "اسم البنك", "Reference Code (paste in CliQ transfer note)": "الرمز المرجعي (الصقه في ملاحظة التحويل عبر CliQ)",
    "Always paste": "الصق دائمًا", "into the CliQ transfer note/purpose and send the exact amount (": "في ملاحظة/غرض التحويل عبر CliQ، وأرسل المبلغ نفسه تمامًا (",
    "Submit your payment proof": "أرسل إثبات الدفع", "CliQ Transaction Reference ID": "الرقم المرجعي لعملية CliQ",
    "(required — from your banking app or SMS)": "(مطلوب — من تطبيق البنك أو الرسالة النصية)", "Sender Name on Bank Account": "اسم المرسل في الحساب البنكي",
    "(optional — helps verify faster)": "(اختياري — يسرّع التحقق)", "Name shown on your bank transfer": "الاسم الظاهر في تحويلك البنكي",
    "Receipt Screenshot / PDF": "صورة الإيصال / ملف PDF", "(JPEG, PNG, WebP, or PDF · max 3 MB)": "(JPEG أو PNG أو WebP أو PDF · حتى 3 ميغابايت)",
    "No file selected": "لم يُختر ملف", "File too large": "الملف كبير جدًا", "Unsupported file type": "نوع الملف غير مدعوم",
    "Receipt file must be 3 MB or smaller.": "يجب ألا يزيد ملف الإيصال على 3 ميغابايت.", "Upload a JPEG, PNG, WebP image, or PDF document.": "ارفع صورة JPEG أو PNG أو WebP، أو ملف PDF.",
    "Additional Note": "ملاحظة إضافية", "(optional)": "(اختياري)", "Any extra details for the admin": "أي تفاصيل إضافية للمشرف",
    "Submit Payment Proof": "أرسل إثبات الدفع", "Cancel order": "ألغِ الطلب", "Could not cancel order.": "تعذّر إلغاء الطلب.",
    "Enter your CliQ transaction reference ID (at least 4 characters).": "أدخل الرقم المرجعي لعملية CliQ (4 أحرف على الأقل).",
    "Could not submit payment proof.": "تعذّر إرسال إثبات الدفع.", "Connection error while uploading proof.": "خطأ في الاتصال أثناء رفع الإثبات.",
    "Continue checkout": "تابع الدفع", "Complete your CliQ transfer and submit proof to unlock Lectures 4.1+.": "أكمل تحويلك عبر CliQ وأرسل الإثبات لتفتح المحاضرات من 4.1 فما بعد.",
    "Pending Admin Verification": "بانتظار تحقق المشرف", "We received your proof for order": "استلمنا إثبات الدفع للطلب",
    "). An admin will verify the transfer in the banking app and unlock": "). سيتحقق المشرف من التحويل في التطبيق البنكي ويفتح",
    "shortly.": "قريبًا.", "Order Reference": "مرجع الطلب", "Submitted CliQ Tx Reference": "رقم عملية CliQ المرسل",
    "Locked Amount": "المبلغ الثابت", "Submitted At": "وقت الإرسال", "Check Verification Status": "تحقّق من حالة التحقق",
    "View payment status": "اعرض حالة الدفع", "Access unlocked!": "فُتح الوصول!", "Open lecture": "افتح المحاضرة", "Full access unlocked": "فُتح الوصول الكامل",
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
    [/^(.+) · Unit (\d+) · Lecture (\d+\.\d+)$/, "$1 · الوحدة $2 · المحاضرة $3"],
    [/^(.+) · Unit (\d+)$/, "$1 · الوحدة $2"],
    [/^Unit (\d+): (.+)$/, "الوحدة $1: $2"],
    [/^Sign in to read Unit (\d+)\.$/, "سجّل الدخول لتقرأ الوحدة $1."],
    [/^Unit (\d+)$/, "الوحدة $1"],
    [/^(\d+) sections$/, function (m, n) { return count(n, "قسم واحد", "قسمان", "أقسام", "قسمًا"); }],
    [/^about (\d+) minutes$/, function (m, n) { return "نحو " + (+n >= 3 && +n <= 10 ? n + " دقائق" : n + " دقيقة"); }],
    [/^(\d+)-question quiz$/, function (m, n) { return "اختبار من " + count(n, "سؤال واحد", "سؤالين", "أسئلة", "سؤالًا"); }],
    [/^(\d+) \/ (\d+) \(\+(\d+) optional\)$/, "$1 / $2 ($3 اختياري)"],
    [/^best (\d+) \/ (\d+) · (\d+) attempts?$/, "أفضل نتيجة $1 / $2 · المحاولات: $3"],
    [/^To complete: read every section and score (\d+) or more in the quiz\.$/, "لإكمال المحاضرة: اقرأ كل الأقسام واحصل على $1 أو أكثر في الاختبار."],
    [/^Question (\d+) of (\d+)$/, "السؤال $1 من $2"],
    [/^Q(\d+)$/, "س$1"],
    [/^Step (\d+)$/, "الخطوة $1"],
    [/^(\d+) of (\d+) known$/, "عرفت $1 من $2"],
    [/^(\d+) of (\d+)$/, "$1 من $2"],
    [/^(.+) is later\. Find the earliest one left\.$/, "«$1» أحدث. ابحث عن الأقدم مما بقي."],
    [/^(.+) is the earliest\. Now the next one in time\.$/, "«$1» أقدمها. والآن ما يليه زمنيًا."],
    [/^Step (\d+) \?$/, "الخطوة $1 ؟"],
    [/^Step (\d+) of (\d+)$/, "الخطوة $1 من $2"],
    [/^of (\d+) correct · (\d+) to go$/, "من $1 صحيحة · بقي $2"],
    [/^of (\d+) correct — all right\.$/, "من $1 صحيحة — كلها صحيحة."],
    [/^of (\d+) correct — reread the ones you missed\.$/, "من $1 صحيحة — أعد قراءة ما أخطأت فيه."],
    [/^All (\d+) cards mastered!$/, "أتقنت البطاقات كلها ($1)!"],
    [/^You locked in every key idea from Lecture (\d+\.\d+)\.$/, "ثبّتَّ كل فكرة أساسية في المحاضرة $1."],
    [/^(\d+) sections? in (\d+) lectures?$/, function (m, a, b) { return count(a, "قسم واحد", "قسمان", "أقسام", "قسمًا") + " في " + count(b, "محاضرة واحدة", "محاضرتين", "محاضرات", "محاضرة"); }],
    [/^Your answer for question (\d+)$/, "إجابتك عن السؤال $1"],
    [/^Reset Lecture (\d+\.\d+)\?$/, "أتعيد ضبط المحاضرة $1؟"],
    [/^(\d+) questions? (?:is|are) still unanswered\. Unanswered questions get no mark\.$/, function (m, n) { return (+n === 1 ? "بقي سؤال واحد" : +n === 2 ? "بقي سؤالان" : "بقي " + count(n, "", "", "أسئلة", "سؤالًا")) + " بلا إجابة. لا علامة للسؤال الذي لا إجابة له."; }],
    /* paying: phrases with an amount, a reference code or the subject's name */
    [/^Lecture (\d+\.\d+) is part of the paid section of$/, "المحاضرة $1 جزء من القسم المدفوع من مادة"],
    [/^(\d+(?:\.\d+)?) JOD$/, "$1 دينار"],
    [/^(\d+)% OFF$/, "خصم $1%"],
    [/^Unlock Lectures 4\.1\+ · ([\d.]+) JOD \((\d+)% off ([\d.]+) JOD\)$/, "افتح المحاضرات من 4.1 فما بعد · $1 دينار (خصم $2% من $3 دينار)"],
    [/^Unlock Lectures 4\.1\+ · ([\d.]+) JOD$/, "افتح المحاضرات من 4.1 فما بعد · $1 دينار"],
    [/^Previous order ([\w-]+) was not approved\.$/, "لم يُقبل الطلب السابق $1."],
    [/^Reason: (.*)$/, "السبب: $1"],
    [/^e\.g\. (\w+)$/, "مثال: $1"],
    [/^Pending CliQ order \(([\w-]+)\) · ([\d.]+) JOD$/, "طلب CliQ قيد الانتظار ($1) · $2 دينار"],
    [/^CliQ payment pending verification \(([\w-]+)\)$/, "دفعة CliQ بانتظار التحقق ($1)"],
    [/^Proof submitted for ([\d.]+) JOD\. Access unlocks once verified by an admin\.$/, "أُرسل إثبات دفع $1 دينار. يُفتح الوصول بعد أن يتحقق المشرف."],
    [/^(.+) \(Lectures 4\.1\+\)$/, "$1 (المحاضرات من 4.1 فما بعد)"],
    [/^You have full access to (.+) \(Lectures 4\.1\+\)\.$/, "لديك وصول كامل إلى $1 (المحاضرات من 4.1 فما بعد)."],
    [/^You have access to all lectures in (.+), including Lectures 4\.1\+\.$/, "لديك وصول إلى كل محاضرات $1، بما فيها المحاضرات من 4.1 فما بعد."],
    [/^Unlock (.+) \(Lectures 4\.1\+\)$/, "افتح $1 (المحاضرات من 4.1 فما بعد)"],
    [/^Sign in to unlock (.+)\.$/, "سجّل الدخول لتفتح $1."],
    [/^A lecture is completed when you have read every required section and scored 80% or more in its quiz\. Your progress is saved to your account \((.+)\)\.$/, "تكتمل المحاضرة عندما تقرأ كل أقسامها المطلوبة وتحصل على 80% أو أكثر في اختبارها. يُحفظ تقدّمك في حسابك ($1)."],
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
    [/^(\d+) \/ (\d+) done$/, "$1 / $2 مكتملة"],
    [/^(\d+) \/ (\d+) sections$/, "الأقسام $1 / $2"],
    [/^practice (\d+) \/ (\d+)$/, "التمارين $1 / $2"],
    [/^quiz best (\d+) \/ (\d+)$/, "أفضل نتيجة في الاختبار $1 / $2"],
    [/^(\d+) of (\d+) sections read across all lectures\.$/, "قرأت $1 من $2 من الأقسام في كل المحاضرات."],
    [/^Start with Lecture (\d+\.\d+)$/, "ابدأ بالمحاضرة $1"],
    [/^Next: Lecture (\d+\.\d+)$/, "التالية: المحاضرة $1"],
    [/^Continue at section (\d+)$/, "تابع من القسم $1"],
    [/^Continue Lecture (\d+\.\d+)$/, "تابع المحاضرة $1"],
    [/^Continue Lecture (\d+\.\d+), section (\d+)$/, "تابع المحاضرة $1، القسم $2"],
    [/^Revise from Lecture (\d+\.\d+)$/, "راجع من المحاضرة $1"],
    [/^Week (\d+)$/, "الأسبوع $1"],
    [/^(Week|Unit) (\d+), up next$/, function (m, k, w) { return (k === "Unit" ? "الوحدة " : "الأسبوع ") + w + "، التالي"; }],
    [/^(Week|Unit) (\d+), completed$/, function (m, k, w) { return (k === "Unit" ? "الوحدة " : "الأسبوع ") + w + "، مكتمل"; }],
    [/^(Week|Unit) (\d+), (\d+) of (\d+) lectures completed(, up next)?$/, function (m, k, w, d, n, up) { return (k === "Unit" ? "الوحدة " : "الأسبوع ") + w + "، أُكملت " + d + " من " + n + (up ? "، التالي" : ""); }],
    [/^Reset progress for Lecture (\d+\.\d+)$/, "أعد ضبط التقدّم في المحاضرة $1"],
    [/^Extra quiz attempts for Lecture (\d+\.\d+)$/, "محاولات الاختبار الإضافي للمحاضرة $1"],
    [/^© (\d{4}) Forlab\. All rights reserved\.$/, "© $1 Forlab. جميع الحقوق محفوظة."],
    [/^(\d+) XP$/, "$1 XP"],
    [/^(\d+) \/ (\d+) to Lv\.(\d+)$/, "$1 / $2 حتى المستوى $3"],
    [/^(\d+) \/ (\d+) answered$/, "أجبت عن $1 من $2"],
    [/^(\d+) \/ (\d+) mastered$/, "أتقنت $1 من $2"],
    [/^(\d+) marks?$/, "العلامات: $1"],
    [/^(\d+) \/ (\d+) marks?$/, function (m, a, b) { return a + " من " + count(b, "علامة واحدة", "علامتين", "علامات", "علامة"); }],
    [/^Time (\d+:\d+)$/, "الوقت $1"],
    [/^Time (\d+:\d+) ·$/, "الوقت $1 ·"],
    [/^\(before: (.+)\)$/, "(السابقة: $1)"],
    [/^Time (\d+:\d+) · your best is (.+)$/, "الوقت $1 · أفضل نتيجة لك: $2"],
    [/^Round (\d+) of (\d+) · (\d+) marks?$/, "الجولة $1 من $2 · العلامات: $3"],
    [/^(\d+) rounds, from easy to extreme\. Move between rounds as you like and change any answer; nothing is marked until you hand your paper in\.$/, "عدد الجولات: $1، من السهل إلى الأصعب. تنقّل بين الجولات كما تشاء وغيّر أي إجابة؛ لا يُصحَّح شيء حتى تسلّم ورقتك."],
    [/^(\d+) questions on the content of this lecture, with the explanation after every answer\. Keyboard:$/, "عدد الأسئلة: $1، عن محتوى هذه المحاضرة، مع الشرح بعد كل إجابة. لوحة المفاتيح:"],
    [/^(\d+) could not be placed because the text has changed\.$/, "تعذّر وضع $1 لأن النص قد تغيّر."],
    [/^© (\d{4}) Forlab\. All rights reserved\. The lecture texts, questions, notes and design may not be copied, republished or shared without permission\.$/, "© $1 Forlab. جميع الحقوق محفوظة. لا يجوز نسخ نصوص المحاضرات أو أسئلتها أو ملاحظاتها أو تصميمها أو إعادة نشرها أو مشاركتها دون إذن."]
  ];
  /* words that stay as they are: the name of the site, its logo's two halves, key names and the streak */
  var KEEP = { "For": 1, "Lab": 1, "Forlab": 1, "ForLab": 1, "Esc": 1 };

  /* a part of a longer text (a page title): its Arabic, or the part as it is */
  function tr1(part) { var out = tr(part); return out === null ? part : out.trim(); }

  var ATTRS = ["aria-label", "title", "placeholder"];
  /* key names (<kbd>) stay as they are: the keys on the keyboard are A–D, Enter, Space */
  var KEYS = { Enter: "الإدخال", Space: "المسافة" };
  var SKIP = { SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, TEXTAREA: 1, NOSCRIPT: 1, KBD: 1 };
  var DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var missing = DEV ? (window.FORLAB_I18N_MISSING = []) : null;

  /* a subject taught in units, one page per unit (course.json "period": "unit"), never speaks of lectures: the engine's
     "المحاضرة 4.1" is "الوحدة 4" there. Both words are feminine, so the words around them stay right. Only the engine's
     own words pass through here, never the unit's text. */
  var UNIT = (window.FORLAB_SUBJECT || {}).period === "unit";
  function unitWords(s) {
    if (!UNIT) return s;
    return s.replace(/محاضرات/g, "وحدات").replace(/محاضرة/g, "وحدة")
      .replace(/(وحد(?:ة|ات)(?: من)?|إلى) (\d+)\.\d+/g, "$1 $2")
      .replace(/الوحدة (\d+) · الوحدة \1$/, "الوحدة $1");
  }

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
    hit = unitWords(hit);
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
    /* a key whose name is a word (Enter, Space) gets its Arabic name; letter keys (A–D) stay as printed */
    var pe = node.parentElement;
    if (pe && pe.nodeName === "KBD" && KEYS[node.nodeValue.trim()]) { node.nodeValue = KEYS[node.nodeValue.trim()]; return; }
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
    if (node.nodeType === 1 && node.nodeName === "KBD" && KEYS[node.textContent.trim()]) { node.textContent = KEYS[node.textContent.trim()]; return; }
    if (node.nodeType === 1 && node.nodeName === "TEXTAREA") { attrs(node); return; }
    if (node.nodeType !== 1 || skipped(node)) return;
    attrs(node);
    var tw = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (n.nodeType === 1 && n.nodeName === "KBD") { var k = KEYS[n.textContent.trim()]; if (k) n.textContent = k; }
        if (n.nodeType === 1 && n.nodeName === "TEXTAREA") attrs(n);
        return n.nodeType === 1 && SKIP[n.nodeName] ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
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
