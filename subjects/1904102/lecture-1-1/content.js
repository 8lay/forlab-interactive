window.LECTURE = {
  code: "1.1", week: 1, guide: true,
  short: "English in the IT profession",
  title: "Introduction to English for Computing and the role of English in the IT profession",
  intro: "English is already on your screen, inside your code and in every manual you open. This lecture shows where it lives in computing and how to read it.",
  words: ["Log in", "Settings", "Download", "if · else", "Update", "Wi-Fi", "Share", "README"],
  outcomes: [
    "<b>Explain</b> at least three reasons why English is important in IT study and work.",
    "<b>Identify</b> where English is used in computing: code, interfaces, documentation and communication.",
    "<b>Interpret</b> common on-screen messages and say what the user should do.",
    "<b>Use</b> key interface verbs correctly, e.g. <i>log in</i> (verb) vs <i>login</i> (noun).",
    "<b>Set up</b> a personal glossary entry with a definition and a computing example."
  ],
  prev: null,
  next: { href: "../lecture-1-2/", label: "Lecture 1.2" },

  scenes: [
    {
      extra: true, nav: "Course at a glance", kicker: "English for Computing (1904102) · Fall 2026–2027", title: "This course at a glance",
      blocks: [
        { t: "cards", cols: 3, items: [
          { icon: "📚", title: "What we study", tone: "mint", list: [
            "Computer systems and software", "Number systems, algorithms and flowcharts", "Networks and databases",
            "Cybersecurity and artificial intelligence", "Reading documentation; writing emails, instructions and short reports",
            "Listening, discussions and oral presentations" ] },
          { icon: "✅", title: "How you are assessed", tone: "sun", list: [
            "Quiz 1 (Week 6): <b>5%</b>", "Quiz 2 (Week 12): <b>5%</b>", "Technical writing assignment (Weeks 10–12): <b>10%</b>",
            "Oral technical presentation (Weeks 14–15): <b>10%</b>", "Midterm exam: <b>30%</b>", "Final exam: <b>40%</b>" ] },
          { icon: "💻", title: "How we work", tone: "blue", list: [
            "Moodle: materials, assignments, quizzes, announcements", "Microsoft Teams: online sessions and messages",
            "Bring a device with a microphone and headphones", "Keep a <b>personal glossary</b> of computing terms", "Use English in class activities" ] }
        ] }
      ]
    },
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 3 min", title: "English is already on your screen",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Look at your phone or laptop screen.",
          "With a partner, list as many <b>English words</b> as you can see in <b>90 seconds</b>.",
          "Discuss the three questions below.",
          "Share one answer with the class." ],
          foot: "<b>Expected output:</b> a list of 10+ words, e.g. <i>Settings, Download, Update, Share, Log in, Wi-Fi</i>." },
        { t: "sub", html: "Discuss with your partner" },
        { t: "list", items: [
          "Where do you see English when you use a computer or a phone?",
          "Which English computing words do you already know and use every day?",
          "Can you study IT without English? Why or why not?" ] },
        { t: "chips", items: ["Settings", "Download", "Update", "Share", "Log in", "Wi-Fi"] }
      ]
    },
    {
      nav: "Why English matters", kicker: "The big picture", title: "Why English matters in IT",
      blocks: [
        { t: "stats", items: [
          { big: "49.5%", count: { to: 49.5, dec: 1, suffix: "%" }, html: "of websites with a known content language use <b>English</b>. Arabic: 0.6%.", src: "W3Techs, data of 10 Oct 2026" },
          { big: "177", count: { to: 177, dec: 0 }, html: "countries took part in the 2025 Stack Overflow Developer Survey (49,000+ responses). Developers work in global communities.", src: "Stack Overflow, 2025 Developer Survey" },
          { big: "if · else · return", html: "Most programming languages use English <b>keywords</b>, so code is partly written in English.", src: "e.g. Python, Java, C++, JavaScript" }
        ] },
        { t: "list", items: [
          "English is the [[shared::Common.]] language of most <b>documentation</b>, <b>error messages</b>, <b>tutorials</b> and [[<b>technical standards</b>::Agreed-upon rules that maintain interoperability across software and devices implemented by different manufacturers.]].",
          "In international teams, English is often the <b>common language</b> of meetings, tickets and emails.",
          "Good English helps you <b>learn faster</b> from [[original sources::You learn from the <b>original source</b>, rather than depending on a third party to get the information across.]] and gives you <b>more job options</b>, both locally and in remote work." ] }
      ]
    },
    {
      nav: "Where you meet English", kicker: "Six places", title: "Where you meet English in computing",
      blocks: [
        { t: "cards", cols: 3, items: [
          { icon: "⌨️", title: "Code", html: "Keywords, variable and function names, comments, commit messages" },
          { icon: "🪟", title: "Interfaces", html: "Menus, buttons, settings, notifications, error messages" },
          { icon: "📖", title: "Documentation", html: "User manuals, help pages, API references, README files, system specifications" },
          { icon: "🎓", title: "Learning", html: "Textbooks, online courses, video tutorials, technical forums (e.g. Stack Overflow)" },
          { icon: "💬", title: "Communication", html: "Emails, tickets, chat messages, meetings, reports" },
          { icon: "💼", title: "Career", html: "Job adverts, CVs, interviews, professional certifications" }
        ] },
        { t: "p", html: "<small><i>Compare: Infotech Unit 1 “Living in a digital age” (p. 2); Professional English in Use ICT Unit 1 “Living with computers” (p. 12).</i></small>" }
      ]
    },
    {
      nav: "Code is partly English", kicker: "Read the words", title: "Code is written partly in English",
      blocks: [
        { t: "p", html: "You don't need to know Python yet. [[Just read the words::Read it as English: “If the user is logged in, print ‘Welcome back!’. Else (otherwise), show the login page.”]]: almost everything here is English. <b>Tap a label</b> to light up that kind of word in the code." },
        { t: "code",
          lines: [
            [["# Check if the user is logged in", "cm"]],
            [["if", "kw"], [" user."], ["is_logged_in", "nm"], [":"]],
            [["    "], ["print", "bi"], ["("], ["\"Welcome back!\"", "st"], [")"]],
            [["else", "kw"], [":"]],
            [["    "], ["show_login_page", "nm"], ["()"]]
          ],
          legend: [
            { k: "kw", color: "#f3b562", title: "Keywords", html: "<i>if</i>, <i>[[else::What does the program do when the user is not logged in? It shows the login page.]]</i>: English words with a fixed meaning in the language." },
            { k: "bi", color: "#f08fb0", title: "Built-in function", html: "<mark><i>print</i> is a built-in function</mark>, not a keyword — but it is still an English word." },
            { k: "nm", color: "#6fd3d6", title: "Names", html: "<i>[[is_logged_in::This attribute of the “user” object is a yes/no question.]]</i>, <i>show_login_page</i>: developers choose [[clear English names::Study guide: developers choose clear English names for functions, built from a verb or a noun (V. or N.).]] (verb + noun)." },
            { k: "cm", color: "#93a1b8", title: "Comments", html: "<i># Check if…</i>: a short English note that [[explains the code::In the study guide&#39;s words: short English notes in the code that spell it out to other people.]] to other people." },
            { k: "st", color: "#a5d67c", title: "Strings", html: "<i>\"Welcome back!\"</i>: text the user sees on the screen, so the English must be correct." }
          ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes on this slide",
          html: "Read the code aloud as English: <i>“If the user is logged in, print ‘Welcome back!’. Else (otherwise), show the login page.”</i>",
          list: [
            "<b>Keywords</b> (<i>if</i>, <i>else</i>) are reserved English words. In Python, <i>print</i> is technically a built-in function, not a keyword.",
            "<b>Names:</b> good developers use meaningful English names. <i>is_logged_in</i> is a yes/no question; <i>show_login_page</i> is verb + noun (an action).",
            "<b>Comments</b> start with <code>#</code> in Python. They explain <b>why</b> or <b>what</b> the code does, for other people.",
            "<b>Strings</b> in quotation marks are shown to users, so spelling and grammar matter.",
            "<b>Accuracy note:</b> the snippet is valid Python syntax, assuming a <i>user</i> object with an <i>is_logged_in</i> attribute and a <i>show_login_page()</i> function exist. It is an illustration, not a complete program." ] },
        { t: "pick", items: [
          { n: "?", q: "The lecturer asks: what does the program do if the user is <b>not</b> logged in?",
            options: ["It prints “Welcome back!”", "It shows the login page", "It does nothing"], answer: 1,
            why: "<i>else</i> means “otherwise”: when the user is not logged in, the program runs <i>show_login_page()</i>." }
        ] }
      ]
    },
    {
      nav: "On-screen messages", kicker: "English in the interface", title: "On-screen messages",
      blocks: [
        { t: "sub", html: "Messages you see every day", hint: "Each message carries a note: decide which language features it uses, then check." },
        { t: "toasts", items: [
          { icon: "🔒", text: "[[“Incorrect password. Try again.”::<b>Imperative:</b> <i>Try again.</i>]]" },
          { icon: "💾", text: "[[“Your changes have been saved.”::<b>Passive:</b> <i>have been saved</i>.]]" },
          { icon: "🔄", text: "[[“Update available. Restart now?”::<b>Short form</b> (<i>Update available</i>) + <b>short question</b> (<i>Restart now?</i>).]]" },
          { icon: "⛔", text: "[[“Access denied. You don't have permission to open this file.”::<b>Passive + short form:</b> <i>Access denied</i> = Access is denied.]]" },
          { icon: "📡", text: "[[“No Internet connection. Check your network settings.”::<b>Short form</b> (<i>No Internet connection</i>) + <b>imperative</b> (<i>Check…</i>).]]" }
        ] },
        { t: "sub", html: "How the language works" },
        { t: "cards", cols: 2, items: [
          { icon: "👉", title: "Imperatives", tone: "mint", html: "give instructions: <i>Try again. Check your settings.</i>" },
          { icon: "✂️", title: "Short forms", tone: "mint", html: "leave out small words: <i><span class='cut'>The</span> file <span class='cut'>was</span> not found</i> → <i>File not found</i>." },
          { icon: "🔁", title: "Passive", tone: "mint", html: "says what happened to something: <i>Your changes have been saved.</i>" },
          { icon: "❓", title: "Short questions", tone: "mint", html: "ask the user to decide: <i>Restart now?</i>" }
        ] },
        { t: "sub", html: "Try it: which feature is it?" },
        { t: "pick", items: [
          { q: "“Check your network settings.”", options: ["Imperative", "Short form", "Passive", "Short question"], answer: 0, why: "It gives an instruction to the user." },
          { q: "“Your changes have been saved.”", options: ["Imperative", "Short form", "Passive", "Short question"], answer: 2, why: "It says what happened to the changes (<i>have been saved</i>)." },
          { q: "“Restart now?”", options: ["Imperative", "Short form", "Passive", "Short question"], answer: 3, why: "It asks the user to decide." }
        ] }
      ]
    },
    {
      nav: "Verbs for using a computer", kicker: "Language focus", title: "Verbs for using a computer",
      blocks: [
        { t: "table", head: ["Verb (phrase)", "Meaning", "On-screen example"], rows: [
          ["click / double-click", "press the mouse button on something (once / twice)", "Click <b>Save</b>."],
          ["select", "choose an item from a list or menu", "Select your language."],
          ["enter / type", "write text or numbers with the keyboard", "Enter your student ID."],
          ["log in / log out", "start / end a session with a username and password", "Log in to Moodle."],
          ["download / upload", "[[copy a file from / to the Internet::<b>Download:</b> server → your PC (<span lang='ar' dir='rtl'>تنزيل</span>). <b>Upload:</b> your PC → server (<span lang='ar' dir='rtl'>تحميل</span>).]]", "Upload your assignment as a PDF."],
          ["install / update", "[[put new software <mark>on</mark> a device::Study guide: to put new software on a device <b>and to integrate it into the OS</b>. Arabic: <span lang='ar' dir='rtl'>تثبيت</span>]] / get the newest version", "Install the latest update."]
        ] },
        { t: "p", html: "<small>The preposition <mark>on</mark> is highlighted in the lecturer's PDF: we put software <b>on</b> a device.</small>" },
        { t: "callout", tone: "warn", title: "Verb or noun?", list: [
          "<b>log in</b> (verb): <i>Please log in.</i> → <b>login</b> (noun/adj.): <i>[[Enter your login credentials in the login page.::Study-guide example. <b>login</b> is one word here because it describes a noun: <i>login credentials</i>, <i>login page</i>.]]</i>",
          "<b>set up</b> (verb): <i>Set up your account.</i> → <b>setup</b> (noun): <i>The setup is easy.</i>",
          "<b>back up</b> (verb): <i>Back up your files.</i> → <b>backup</b> (noun): <i>Make a backup.</i>",
          "<b>Rule:</b> two words = verb; one word = noun or adjective." ] },
        { t: "sub", html: "Try it: one word or two?" },
        { t: "pick", items: [
          { q: "Please ___ to your account.", options: ["log in", "login"], answer: 0, why: "After <i>please</i> we need a verb, so two words: <i>log in</i>." },
          { q: "Go to the ___ page.", options: ["log in", "login"], answer: 1, why: "Here the word describes <i>page</i> (adjective), so one word: <i>login</i>." },
          { q: "Make a ___ of your files every week.", options: ["back up", "backup"], answer: 1, why: "After <i>a</i> we need a noun, so one word: <i>backup</i>." },
          { q: "___ your account before the first lecture.", options: ["Set up", "Setup"], answer: 0, why: "It is an instruction (a verb), so two words: <i>Set up</i>." }
        ] }
      ]
    },
    {
      nav: "What does the message mean?", kicker: "Guided practice · Pairs · 4 min", title: "What does the message mean?",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Read each message.",
          "Answer two questions: <b>What is the problem?</b> and <b>What should the user do?</b>",
          "Use the sentence frames: <i>The problem is that… / The user should…</i>",
          "Compare with another pair." ],
          foot: "<b>Expected output:</b> two short sentences for each message. Think first, then tap a message to check." },
        { t: "reveal", style: "msg", cta: "Check answer", items: [
          { q: "“Your password must contain at least 8 characters, including one number.”", a: "<b>Problem:</b> the password is too short or has no number. <b>Action:</b> choose a password with 8+ characters and at least one number." },
          { q: "“Storage almost full. Delete files you no longer need.”", a: "<b>Problem:</b> the device has very little free space. <b>Action:</b> delete unnecessary files (or move them to the cloud)." },
          { q: "“This file is read-only. Save a copy to make changes.”", a: "<b>Problem:</b> you can open the file but you cannot change it. <b>Action:</b> save a copy, then edit the copy." },
          { q: "“Session expired. Please log in again.”", a: "<b>Problem:</b> you were logged out automatically because the session ended. <b>Action:</b> log in again." },
          { q: "“The file you uploaded is too large. Maximum size: 10 MB.”", a: "<b>Problem:</b> the file is bigger than 10 MB. <b>Action:</b> compress the file or upload a smaller version." }
        ] }
      ]
    },
    {
      nav: "Same problem, different audience", kicker: "Audience and purpose", title: "Same problem, different audience",
      blocks: [
        { t: "p", html: "IT professionals write for different readers. [[The <b>audience</b> (who reads) and the <b>purpose</b> (why)::Quiz point: the two factors that change the words you choose are <b>purpose</b> and <b>audience</b>.]] change the words you choose." },
        { t: "cards", cols: 2, items: [
          { icon: "🧑‍💻", title: "To a developer (technical audience)", tone: "mint",
            html: "<i>“The login API returns an HTTP 500 error when the password field is empty. Steps to reproduce: see ticket #482.”</i>",
            foot: "<b>Language:</b> precise technical terms, exact details, reference numbers." },
          { icon: "🙂", title: "To a user (non-technical audience)", tone: "sun",
            html: "<i>“Sorry, something went wrong. Please enter your password and try again.”</i>",
            foot: "<b>Language:</b> everyday words, polite tone, one clear action." }
        ] },
        { t: "callout", tone: "tip", html: "See Myers &amp; Buchanan, Ch. 1 <i>Audience and Purpose in IT</i>; Markel &amp; Selber, Ch. 5 <i>Analyzing Your Audience and Purpose</i>." }
      ]
    },
    {
      nav: "Reading: a junior developer", kicker: "Reading · Individual → pairs · 6 min", title: "A day in the life of a junior developer",
      blocks: [
        { t: "reading", label: "Teaching text (original, written for this course)", paras: [
          "Lina is a junior software developer at a technology company in Amman. Her team builds a mobile banking app for customers in Jordan and the Gulf. Lina speaks Arabic with most of her colleagues, but she uses English for many parts of her job.",
          "In the morning, she reads new [[<b>tickets</b>::In this context, a <b>ticket</b> is a documented task entry inside a project-management system that details a specific unit of work to be completed, e.g. a feature ticket or a bug ticket.]] in the project-management system. Each ticket describes a bug or a new feature in English. Before she writes code, she checks the official documentation of the programming libraries she uses. All of the documentation [[is::<i>documentation</i> is uncountable (U), so the verb is singular: <i>the documentation <b>is</b></i>.]] in English.",
          "At 11:00, she joins an online meeting with a designer from a partner company in Germany. They speak English because it is their common language. In the afternoon, Lina writes code, adds short comments to explain it, and writes a clear [[commit message::A short English description of a change made to the code. Example: <i>“Fix crash when the user enters an empty password.”</i>]], for example: <i>“Fix crash when the user enters an empty password.”</i> Before she goes home, she replies to an email from a client about the app's next update."
        ] },
        { t: "sub", html: "A. True or false?", hint: "If a sentence is false, think how you would correct it." },
        { t: "pick", items: [
          { q: "Lina uses Arabic for all of her work.", options: ["True", "False"], answer: 1, why: "<b>False.</b> She uses English for tickets, documentation, meetings, comments, commit messages and emails." },
          { q: "The tickets are written in English.", options: ["True", "False"], answer: 0, why: "<b>True.</b> <i>Each ticket describes a bug or a new feature in English.</i>" },
          { q: "Lina reads the documentation after she finishes the code.", options: ["True", "False"], answer: 1, why: "<b>False.</b> She checks the documentation <b>before</b> she writes code." },
          { q: "Lina and the designer speak English because it is their common language.", options: ["True", "False"], answer: 0, why: "<b>True.</b> <i>They speak English because it is their common language.</i>" },
          { q: "Lina's commit message describes a change she made to the code.", options: ["True", "False"], answer: 0, why: "<b>True.</b> <i>“Fix crash when the user enters an empty password.”</i>" }
        ] },
        { t: "sub", html: "B. Find a word in the text that means…" },
        { t: "type", placeholder: "One word from the text", items: [
          { q: "a problem or error in software", answers: ["bug", "a bug"], why: "<i>Each ticket describes a <b>bug</b> or a new feature.</i>" },
          { q: "a new function or ability of a program", answers: ["feature", "a feature", "new feature", "a new feature"], why: "<i>…a bug or a new <b>feature</b>.</i>" },
          { q: "a short note in code that explains it", answers: ["comment", "comments", "a comment"], why: "<i>Lina … adds short <b>comments</b> to explain it.</i>" },
          { q: "written information that explains how to use software", answers: ["documentation", "the documentation"], why: "<i>She checks the official <b>documentation</b> of the programming libraries.</i>" }
        ] }
      ]
    },
    {
      nav: "Glossary", kicker: "Lecture 1.1 glossary", title: "Start your personal computing glossary",
      blocks: [
        { t: "p", html: "Keep a <b>personal glossary</b> all semester (Word, Excel or OneNote). For each term, record: <b>term · word class · pronunciation · simple definition · example from computing · Arabic</b>. Here is the Lecture 1.1 glossary from the study guide." },
        { t: "glossary", plus: true, note: "The slides show two sample rows; the full list and the Arabic meanings come from the study guide. (U) = uncountable noun. Use <b>Test yourself</b> to hide the definitions, then select a term to check it.", items: [
          { term: "documentation", cls: "noun (U) · /ˌdɒkjʊmenˈteɪʃn/", def: "written information that explains how to use software and how it works", ex: "Read the documentation before you use a new library.", ar: "توثيق" },
          { term: "log in", cls: "phrasal verb · /lɒɡ ˈɪn/", def: "to enter your credentials (username and password) to start using a system", ex: "Log in to Moodle to see the course files.", ar: "تسجيل الدخول" },
          { term: "click / double-click", cls: "verb", def: "to press the mouse button on something (once / twice)", ex: "Click <b>Save</b>.", ar: "يضغط على زر الفأرة" },
          { term: "select", cls: "verb", def: "to choose an item from a list or menu", ex: "Select your language.", ar: "يختار" },
          { term: "enter / type", cls: "verb", def: "to write text or numbers with the keyboard", ex: "Enter your student ID.", ar: "يُدخل" },
          { term: "log in / log out", cls: "phrasal verb", def: "to start / end a session with a username and password", ex: "Log in to Moodle.", ar: "تسجيل دخول أو خروج" },
          { term: "download", cls: "verb", def: "to copy a file from the Internet (server → your PC)", ex: "Download the syllabus from Moodle.", ar: "تنزيل" },
          { term: "upload", cls: "verb", def: "to copy a file to the Internet (your PC → server)", ex: "Upload your project to GitHub / your assignment as a PDF.", ar: "تحميل" },
          { term: "install", cls: "verb", def: "to put new software on a device and to integrate it into the OS", ex: "Click here to install the app on your phone.", ar: "تثبيت" },
          { term: "update", cls: "verb", def: "to get the newest version", ex: "Install the latest update.", ar: "يُحدّث" }
        ] },
        { t: "callout", tone: "plus", plus: true, title: "Downloading a file vs installing an application", list: [
          "<b>Downloading</b> a file means copying it from a remote Internet server, often in a compressed form.",
          "<b>Installing</b> an application starts a chain of operations: the compressed file from the download stage is unpacked and integrated into your operating system, so that it is ready to run." ] },
        { t: "callout", tone: "tip", title: "Tips (Professional English in Use ICT, Unit 0)", list: [
          "Guess the meaning from context first, then check.",
          "Organize words by topic and by word family.",
          "Use a learner's dictionary for pronunciation and C/U (countable / uncountable).",
          "Always add a computing example, not only a translation." ] }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "English is the working language of much of computing: <b>code, interfaces, documentation, learning resources and global teamwork</b>.",
          "On-screen English uses <b>imperatives</b>, <b>short forms</b> and the <b>passive</b>: <i>Try again. File not found. Your changes have been saved.</i>",
          "Two words = verb (<b>log in, set up, back up</b>); one word = noun (<b>login, setup, backup</b>).",
          "Choose your words for your <b>audience</b>: technical or non-technical.",
          "Start your <b>personal glossary</b> today and add to it every lecture." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "Complete this sentence on paper or in the Teams chat:<br><i>“One place where I will use English in my IT studies this week is ___ because ___.”</i>" },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Add 10 terms from today to your glossary.",
            "Optional reading: Infotech Unit 1 (p. 2) or PEU ICT Unit 1 (p. 12).",
            "Next lecture (1.2): core vocabulary, abbreviations and word formation." ] }
        ] }
      ]
    }
  ],

  quiz: [
    { q: "In the line <code>if score &gt; 50:</code>, which word is an English keyword of the language?",
      options: ["score", "if", "50", "&gt;"], answer: 1,
      why: "<i>if</i> is a reserved English keyword. <i>score</i> is a variable name chosen by the programmer." },
    { q: "The message “Access denied” means:",
      options: ["the file is empty", "you do not have permission", "the Internet is slow", "the file was deleted"], answer: 1,
      why: "<i>denied</i> = refused: you do not have permission to open it." },
    { q: "Choose the correct sentence.",
      options: ["Please login to your account.", "Please log in to your account.", "Please logging in to your account.", "Please log-in your account."], answer: 1,
      why: "<i>log in</i> is a verb (two words); <i>login</i> is a noun or adjective." },
    { q: "You are explaining a problem to a non-technical user. Which message is best?",
      options: ["“The API returned HTTP 500.”", "“Something went wrong. Please try again in a few minutes.”", "“Exception in thread main.”", "“Check the server logs.”"], answer: 1,
      why: "Everyday words and one clear action suit a non-technical audience." },
    { q: "A short note in code that explains what the code does is a:",
      options: ["comment", "ticket", "feature", "bug"], answer: 0,
      why: "A comment explains the code to other people. In Python, comments start with <code>#</code>." },
    { q: "“Your changes have been saved.” Which feature of on-screen English is this?",
      options: ["an imperative", "the passive", "a short question", "a short form with small words left out"], answer: 1,
      why: "The passive says what happened to something: the changes <i>have been saved</i>." },
    { q: "Which sentence uses the one-word / two-word rule correctly?",
      options: ["Please backup your files every week.", "Make a backup before you install the update.", "The set up is easy.", "I need to setup my account."], answer: 1,
      why: "Two words = verb (<i>back up, set up</i>); one word = noun (<i>a backup, the setup</i>)." },
    { q: "You see: “This file is read-only. Save a copy to make changes.” What is the problem?",
      options: ["The file is too large to open.", "You can open the file, but you cannot change it.", "The file has been deleted.", "Your session has expired."], answer: 1,
      why: "Read-only means you can read (open) the file but not edit it. Save a copy, then edit the copy." },
    { q: "In the name <code>show_login_page</code>, which naming pattern did the developer use?",
      options: ["a yes/no question", "verb + noun (an action)", "a keyword of the language", "a comment"], answer: 1,
      why: "<i>show</i> (verb) + <i>login page</i> (noun) names an action. <i>is_logged_in</i> is the yes/no question." },
    { q: "In the reading, what does Lina do before she writes code?",
      options: ["She replies to a client's email.", "She writes a commit message.", "She checks the official documentation of the libraries she uses.", "She joins a meeting with a designer."], answer: 2,
      why: "<i>Before she writes code, she checks the official documentation of the programming libraries she uses.</i>" },
    { q: "In a project-management system, what is a <b>ticket</b>?",
      options: ["a password for logging in to the system", "a documented task entry that details a specific unit of work, such as a bug or a new feature", "a short note inside the code", "a file that has been downloaded"], answer: 1,
      why: "A ticket is a documented task entry that details a specific unit of work to be completed, e.g. a feature ticket or a bug ticket." },
    { q: "What is the difference between <i>downloading</i> a file and <i>installing</i> an application?",
      options: ["There is no difference.", "Downloading copies the file from a remote server; installing unpacks it and integrates it into the operating system so it is ready to run.", "Downloading sends a file to a server; installing copies it back.", "Installing gets the newest version; downloading removes the old one."], answer: 1,
      why: "Download = copy from a remote Internet server (often compressed). Install = unpack the downloaded file and integrate it into the OS so that it can run." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 0 <i>Learning vocabulary: tips and techniques</i> (p. 10); Unit 1 <i>Living with computers</i> (p. 12).",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Unit 1 <i>Living in a digital age</i> (p. 2).",
    "Glendinning, E. H., &amp; McEwan, J. (2006). <i>Oxford English for Information Technology</i> (2nd ed.). Oxford University Press. Used: Unit 1 <i>Computer Users</i>.",
    "Markel, M., &amp; Selber, S. A. (2025). <i>Technical Communication</i> (14th ed.). Macmillan Learning. Used: Ch. 1; Ch. 5 <i>Analyzing Your Audience and Purpose</i>.",
    "Myers, T., &amp; Buchanan, J. (2025). <i>English for IT Communication</i>. Routledge. Used: Ch. 1 <i>Audience and Purpose in IT</i>.",
    "W3Techs. (2026, October 10). <i>Usage statistics of content languages for websites</i>. Supplementary.",
    "Stack Overflow. (2025). <i>2025 Developer Survey</i>. Supplementary."
  ],
  refsNote: "Reading texts, dialogues, error messages, code snippets and exercises are original teaching materials written for this course."
};
