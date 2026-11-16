window.LECTURE = {
  code: "1.2", week: 1, guide: true,
  short: "Vocabulary, abbreviations and word formation",
  title: "Core computing vocabulary, abbreviations, and word formation",
  intro: "Learn the core terms every IT student needs, how computing words are shortened and pronounced, and how to build new words from smaller parts.",
  words: ["hardware", "USB", "re + boot", "malware", "GUI", "un + install", "the cloud", "keyboard"],
  outcomes: [
    "<b>Define and use</b> core computing terms, including uncountable nouns and common collocations.",
    "<b>Distinguish</b> initialisms, acronyms, clippings and blends, and pronounce common examples.",
    "<b>Expand</b> common computing abbreviations and choose <i>a</i> or <i>an</i> correctly.",
    "<b>Form</b> computing words with prefixes, suffixes and compounds.",
    "<b>Choose</b> the correct word-family form (verb, noun, adjective, person) in a sentence."
  ],
  prev: { href: "../lecture-1-1/", label: "Lecture 1.1" },
  next: { href: "../lecture-1-3/", label: "Lecture 1.3" },

  scenes: [
    {
      nav: "Warm-up", kicker: "Warm-up · Pairs · 3 min", title: "What do these letters stand for?",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Work with a partner.", "Write the full form of each abbreviation.", "Tick the ones you use every day.", "Bonus: what does Wi-Fi stand for?" ],
          foot: "<b>Expected output:</b> a full form for each item. Try first, then tap to check." },
        { t: "reveal", cta: "Full form", items: [
          { q: "IT", a: "<b>Information Technology</b>" },
          { q: "PC", a: "<b>personal computer</b>" },
          { q: "app", a: "<b>application</b> (a clipping: a short part of the word)" },
          { q: "USB", a: "<b>Universal Serial Bus</b>" },
          { q: "PDF", a: "<b>Portable Document Format</b>" },
          { q: "FAQ", a: "<b>frequently asked questions</b>" },
          { q: "AI", a: "<b>Artificial Intelligence</b>" },
          { n: "★", q: "Wi-Fi (bonus)", a: "<b>Wireless Fidelity</b> — the full form given in the study guide. (Wi-Fi began as a brand name, so you may also read that it has no official full form.)" }
        ] }
      ]
    },
    {
      nav: "What a computer does", kicker: "Core concept", title: "What a computer does",
      blocks: [
        { t: "p", html: "A computer <b>takes in</b> data, <b>processes</b> it, <b>gives out</b> results and <b>stores</b> information for later." },
        { t: "flow",
          nodes: [
            { icon: "⌨️", title: "Input", html: "<p>Data goes <b>into</b> the computer.</p><p><i>You type a password.</i></p>" },
            { icon: "⚙️", title: "Process", html: "<p>The computer <b>works on</b> the data.</p><p><i>It checks if the password is correct.</i></p>" },
            { icon: "🖥️", title: "Output", html: "<p>Results come <b>out</b>.</p><p><i>The screen shows “Welcome!”</i></p>" }
          ],
          under: { icon: "💾", title: "[[Storage::Study guide: the storage stage happens <b>before, after and while</b> processing data.]]", html: "<p>Data is <b>saved</b> for later.</p><p><i>Your files stay on the device or in the cloud.</i></p>" } },
        { t: "pipe", plus: true, title: "A closer look: where the data waits",
          lead: "<b>INPUT</b> (data) → <b>PROCESSING</b> → <b>OUTPUT</b> (information). Data is held in temporary storage before it is processed, and in permanent storage afterwards.",
          rows: [{ steps: [
            { n: "Input" }, { a: "" },
            { n: "Registers / RAM", sub: "Storage 1: temporary" }, { a: "(a) fetching", key: true },
            { n: "CPU processing", tone: "dark" }, { a: "" },
            { n: "Output" }, { a: "" },
            { n: "SSD / HDD", sub: "Storage 2: permanent" }
          ] }],
          cap: "The process of retrieving data from memory to store it in the CPU registers, marked <b>(a)</b>, is called <b>fetching</b>." },
        { t: "pipe", plus: true, title: "Hardware-level input processing pipeline",
          rows: [
            { steps: [
              { n: "Peripheral" }, { a: "packet of x, y coordinates" },
              { n: "USB controller", tone: "dark" }, { a: "interrupt" },
              { n: "CPU", tone: "dark" }
            ] },
            { label: "Data", steps: [
              { n: "USB controller" }, { a: "read" },
              { n: "CPU registers" }, { a: "write" },
              { n: "RAM", tone: "accent" }, { a: "fetching", key: true },
              { n: "CPU registers", tone: "dark", sub: "when the CPU is ready to handle and process it" }
            ] }
          ] },
        { t: "list", items: [
          "<b>data</b> (U): raw facts, numbers and characters [[that have no meaning yet::Study guide: data <b>represents INPUT</b>.]]",
          "<b>information</b> (U): [[data that has meaning for people::Study guide: information <b>represents OUTPUT</b>.]]",
          "Key verbs: <i>input, process, output, store, save, retrieve</i>",
          "The parts that do each job come in <b>Week 2</b>." ] }
      ]
    },
    {
      nav: "Core terms", kicker: "Vocabulary", title: "Core computing terms",
      blocks: [
        { t: "p", html: "<b>(U)</b> = uncountable noun, <b>(C)</b> = countable noun." },
        { t: "table", head: ["Term", "Word class", "Simple definition", "Example"], rows: [
          ["hardware", "noun (U)", "the physical parts of a computer system that you can touch", "The lab has new hardware."],
          ["software", "noun (U)", "programs that tell a computer what to do", "We installed new software in the lab."],
          ["program / application (app)", "noun (C)", "software that does a particular job", "A web browser is an application."],
          ["file / folder", "noun (C)", "a named unit of saved data / a container for files", "Save the file in your “English” folder."],
          ["network", "noun (C)", "computers and devices connected to share data", "The university network connects all the labs."],
          ["the cloud", "noun", "storage and services you use over the Internet", "My notes are saved in the cloud."],
          ["user", "noun (C)", "a person who uses a computer or system", "Every user has a password."],
          ["device", "noun (C)", "a piece of equipment, e.g. a phone, laptop or tablet", "Switch off your devices during the exam."]
        ] }
      ]
    },
    {
      nav: "Common errors", kicker: "Accuracy", title: "Common errors: countability and collocations",
      blocks: [
        { t: "table", plain: true, head: ["✗ Not this", "✓ Say this", "Why"], rows: [
          ["<span class='bad'>I installed two softwares.</span>", "<span class='good'>I installed two programs.</span>", "<i>software, hardware, information, data</i> are usually uncountable: no <i>-s</i>."],
          ["<span class='bad'>Can you give me an information?</span>", "<span class='good'>Can you give me some information?</span>", "Uncountable: no <i>a/an</i>; use <i>some</i> or <i>a piece of</i>."],
          ["<span class='bad'>I made a download of the file.</span>", "<span class='good'>I downloaded the file.</span>", "Use the verb, not <i>make a</i> + noun."],
          ["<span class='bad'>Let's do the program.</span>", "<span class='good'>Let's run the program.</span>", "Collocation: <i>run / launch</i> a program; <i>write</i> code."],
          ["<span class='bad'>Enter to the website.</span>", "<span class='good'>Go to (or visit) the website.</span>", "We <i>enter</i> data or a password, but we <i>go to</i> a website."]
        ] },
        { t: "sub", html: "Useful collocations" },
        { t: "chips", items: ["<b>run</b> a program", "<b>install</b> an app", "<b>save</b> a file", "<b>enter</b> data", "<b>connect to</b> a network", "<b>store</b> data in the cloud"] },
        { t: "sub", html: "Try it" },
        { t: "pick", items: [
          { q: "We need ___ about the new lab.", options: ["an information", "some information", "informations"], answer: 1, why: "<i>information</i> is uncountable: no <i>a/an</i> and no <i>-s</i>." },
          { q: "Double-click the icon to ___ the program.", options: ["do", "run", "enter"], answer: 1, why: "The collocation is <i>run</i> (or <i>launch</i>) a program." },
          { q: "___ the website and download the form.", options: ["Enter to", "Go to"], answer: 1, why: "We <i>go to</i> (or <i>visit</i>) a website; we <i>enter</i> data or a password." }
        ] }
      ]
    },
    {
      nav: "Abbreviation types", kicker: "Short forms", title: "Abbreviations: four common types",
      blocks: [
        { t: "table", head: ["Type", "How we say it", "Examples"], rows: [
          ["Initialism", "letter by letter", "PC /ˌpiː ˈsiː/, CPU, USB, HDMI, NVMe, URL, PDF, IT, FAQ, PCIe"],
          ["Acronym", "as one word", "GUI /ˈɡuːi/ (“gooey”), JPEG /ˈdʒeɪpeɡ/, PIN, SaaS /sæs/, SATA, RAM, ROM"],
          ["Clipping", "a short part of a word", "app (application), info (information), admin (administrator), spec (specification)"],
          ["Blend", "parts of two words joined", "malware (malicious + software), pixel (picture + element), emoticon (emotion + icon), bit (binary + digit)"]
        ] },
        { t: "callout", tone: "warn", icon: "🔤", title: "a or an?", list: [
          "Choose by the first <b>sound</b>, not the first letter.",
          "<b>an</b> HTML file (/eɪtʃ/), <b>an</b> FAQ page (/ef/), <b>an</b> IT manager (/aɪ/)",
          "<b>a</b> USB cable (/juː/), <b>a</b> URL, <b>a</b> PDF file",
          "Plurals: PCs, URLs (no apostrophe).",
          "In writing, give the full form first: <i>Graphical User Interface (GUI)</i>." ] }
      ]
    },
    {
      nav: "Practice: abbreviations", kicker: "Guided practice · Pairs · 3 min", title: "Practice: abbreviations",
      blocks: [
        { t: "sub", html: "A. Full forms", hint: "Write the full form, then tap to check." },
        { t: "reveal", cta: "Full form", items: [
          { q: "URL", a: "<b>Uniform Resource Locator</b> (a web address)" },
          { q: "GUI", a: "<b>Graphical User Interface</b>" },
          { q: "ICT", a: "<b>Information and Communication(s) Technology</b>" },
          { q: "OS", a: "<b>Operating System</b>" },
          { q: "HTML", a: "<b>HyperText Markup Language</b>" },
          { q: "AI", a: "<b>Artificial Intelligence</b>" }
        ] },
        { t: "sub", html: "B. <i>a</i> or <i>an</i>?", hint: "Say the abbreviation aloud first!" },
        { t: "pick", items: [
          { n: 7, q: "___ USB port", options: ["a", "an"], answer: 0, why: "<b>a</b> USB port: USB starts with the sound /juː/." },
          { n: 8, q: "___ HTML page", options: ["a", "an"], answer: 1, why: "<b>an</b> HTML page: H is said /eɪtʃ/, a vowel sound." },
          { n: 9, q: "___ URL", options: ["a", "an"], answer: 0, why: "<b>a</b> URL: U is said /juː/." },
          { n: 10, q: "___ FAQ section", options: ["a", "an"], answer: 1, why: "<b>an</b> FAQ section: F is said /ef/, a vowel sound." },
          { n: 11, q: "___ IT manager", options: ["a", "an"], answer: 1, why: "<b>an</b> IT manager: I is said /aɪ/." },
          { n: 12, q: "___ PDF file", options: ["a", "an"], answer: 0, why: "<b>a</b> PDF file: P is said /piː/, a consonant sound." }
        ] }
      ]
    },
    {
      nav: "Word formation", kicker: "Building blocks", title: "Word formation: building computing words",
      blocks: [
        { t: "p", html: "Many computing words are built from smaller parts. If you know the parts, you can often guess the meaning." },
        { t: "builder", items: [
          { parts: [["un", "prefix"], ["install", "root"]], result: "uninstall", meaning: "remove a program from a device" },
          { parts: [["re", "prefix"], ["boot", "root"]], result: "reboot", meaning: "start a computer again" },
          { parts: [["program", "root"], ["er", "suffix"]], result: "programmer", meaning: "a person who writes programs" },
          { parts: [["inter", "prefix"], ["act", "root"], ["ive", "suffix"]], result: "interactive", meaning: "the user and the system communicate" }
        ] },
        { t: "callout", tone: "info", title: "Four ways to build words", html: "<b>prefixes</b> (<i>reboot</i>) · <b>suffixes</b> (<i>programmer</i>) · <b>compounds</b> (key + board → <i>keyboard</i>) · <b>blends and clippings</b> (<i>malware, app</i>)" }
      ]
    },
    {
      nav: "Prefixes", kicker: "Front of the word", title: "Prefixes: change the meaning",
      blocks: [
        { t: "table", head: ["Prefix", "Meaning", "Computing examples"], rows: [
          ["un-", "not; reverse an action", "uninstall, unzip, unformatted"],
          ["re-", "again", "restart, reboot, reinstall, refresh"],
          ["de-", "reverse; remove", "decode, decompress, debug"],
          ["pre-", "before", "preview, preinstalled"],
          ["inter-", "between; connected", "Internet, interface, interactive"],
          ["multi-", "many", "multimedia, multitasking, multiplayer"],
          ["micro-", "very small", "microchip, microcontroller"],
          ["cyber-", "related to computers and the Internet", "cybersecurity, cybercrime, cyberattack"],
          ["e-", "electronic", "email, e-commerce, e-learning"],
          ["tele-", "at a distance", "telecommunications, teleconference"]
        ] },
        { t: "callout", tone: "tip", title: "Notes", list: [
          "A prefix changes the <b>meaning</b>, not the word class: <i>install</i> (verb) → <i>uninstall</i> (verb).",
          "Hyphen or not? <i>email</i> (usual), <i>e-commerce</i>, <i>e-learning</i>. Check a dictionary.",
          "PEU ICT Unit 33 (p. 76): common prefixes, verb prefixes, <i>e-</i> and <i>cyber-</i>." ] }
      ]
    },
    {
      nav: "Suffixes", kicker: "End of the word", title: "Suffixes: change the word class",
      blocks: [
        { t: "table", head: ["Suffix", "Makes a…", "Computing examples"], rows: [
          ["-er / -or", "noun: person or device", "user, developer, programmer; printer, scanner"],
          ["-ist / -yst", "noun: person", "specialist, scientist, analyst"],
          ["-tion / -sion", "noun: process or result", "installation, configuration, compression"],
          ["-ment", "noun: process or result", "development, management, deployment"],
          ["-ity", "noun: quality (status)", "security, compatibility, connectivity"],
          ["-ware", "noun: type of software", "software, malware, freeware, firmware"],
          ["-ize / -ise", "verb: make or become", "digitize, optimize, customize"],
          ["-able / -ible", "adjective: can be done", "portable, programmable, compatible"],
          ["-al / -ic", "adjective", "digital, technical, electronic"],
          ["-less", "adjective: without", "[[wireless ≈ cordless::Study guide: <b>wireless</b> is used for signals; <b>cordless</b> for tangible things that have no cord.]]"]
        ] },
        { t: "callout", tone: "tip", title: "Notes", list: [
          "<i>-ize</i> (US) and <i>-ise</i> (UK) are both correct. Choose one and be consistent.",
          "<i>-ware</i> nouns are uncountable: <i>some malware</i>, not <span class='bad'>a malware</span>.",
          "PEU ICT Unit 34 (p. 78): common suffixes, word families, and “We love ‘wares’”." ] }
      ]
    },
    {
      nav: "Word families", kicker: "One root, many forms", title: "Word families",
      blocks: [
        { t: "table", head: ["Verb", "Noun (thing / process)", "Noun (person / [[agent::<b>Agent:</b> the doer of the action, e.g. an AI which <b>perceives</b> its environment (input), does <b>reasoning</b> and processing, then autonomously <b>executes</b> code.]])", "Adjective"], rows: [
          ["program", "program, programming", "programmer", "programmable"],
          ["install", "installation", "installer†", "installed"],
          ["compute", "computation", "computer", "computational"],
          ["connect", "connection, connectivity", "–", "connected"],
          ["analyse / analyze", "analysis", "analyst", "analytical"],
          ["secure", "security", "–", "secure"]
        ] },
        { t: "callout", tone: "info", title: "How to use it", list: [
          "Before you write, ask: do I need a <b>verb</b>, a <b>noun</b>, an <b>adjective</b> or a <b>person</b>?",
          "<i>The ___ of the app took five minutes.</i> → after <i>the</i>, we need a noun → <b>installation</b>",
          "†An <i>installer</i> is usually a program that installs software, not a person." ] }
      ]
    },
    {
      nav: "Compounds", kicker: "Two words, one meaning", title: "Compounds",
      blocks: [
        { t: "cards", cols: 2, items: [
          { icon: "🧩", title: "Compound nouns", tone: "blue", list: [
            "noun + noun: <i>keyboard, database, username, password, website, screenshot, e-book, filename / file name</i>",
            "verb + particle → noun: <i>download, upload, backup, login, setup, printout</i>",
            "Spelling varies: one word (<i>database</i>), two words (<i>file name / filename</i>) or hyphen (<i>e-book</i>). Check a dictionary." ] },
          { icon: "🔗", title: "Compound adjectives", tone: "mint", list: [
            "<i>user-friendly</i> software", "<i>open-source</i> code", "a <i>high-speed</i> connection", "a <i>built-in</i> camera",
            "Use a hyphen before a noun: <i>a user-friendly app</i>." ] }
        ] },
        { t: "callout", tone: "tip", icon: "🗣️", title: "Pronunciation", html: "Compound nouns are usually stressed on the <b>first</b> part: <b>KEY</b>board, <b>DA</b>tabase, <b>PASS</b>word, <b>WEB</b>site, <b>SCREEN</b>shot." }
      ]
    },
    {
      nav: "Practice: the right form", kicker: "Guided practice · Pairs · 5 min", title: "Practice: choose the right form",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Read each sentence.", "Decide: do you need a verb, noun, adjective or person?", "Write the correct form of the word in brackets.", "Compare with your partner." ],
          foot: "<b>Expected output:</b> 8 words, correctly spelled." },
        { t: "type", placeholder: "Correct form", items: [
          { q: "A ________ writes and tests code. <i>(program)</i>", answers: ["programmer"], why: "<b>programmer</b>: person (<i>-er</i>); double <i>m</i>." },
          { q: "The ________ of the new software took ten minutes. <i>(install)</i>", answers: ["installation"], why: "<b>installation</b>: noun after <i>the</i> (<i>-ation</i>)." },
          { q: "Many cafés offer free ________ Internet access. <i>(wire)</i>", answers: ["wireless"], why: "<b>wireless</b>: adjective, without wires (<i>-less</i>)." },
          { q: "Please ________ your computer to finish the update. <i>(start)</i>", answers: ["restart"], why: "<b>restart</b>: verb, start again (<i>re-</i>)." },
          { q: "Strong passwords improve the ________ of your account. <i>(secure)</i>", answers: ["security"], why: "<b>security</b>: noun after <i>the</i> (<i>-ity</i>)." },
          { q: "This app is not ________ with older phones. <i>(compatibility)</i>", answers: ["compatible"], why: "<b>compatible</b>: adjective after <i>is not</i> (<i>-ible</i>)." },
          { q: "________ is software that is designed to damage a computer. <i>(malicious + software)</i>", answers: ["malware"], why: "<b>Malware</b>: a blend of <i>malicious</i> + <i>software</i>." },
          { q: "You need a ________ and a password to log in. <i>(user + name)</i>", answers: ["username", "user name"], why: "<b>username</b>: a compound noun." }
        ] }
      ]
    },
    {
      extra: true, nav: "Word-builder challenge", kicker: "Groups of 3 · 4 min", title: "Word-builder challenge",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "In 2 minutes, build as many real computing words as you can.",
          "Use one prefix and/or one suffix with a root.",
          "Choose two of your words and write one sentence for each.",
          "The group with the most correct words reads its list." ],
          foot: "<b>Expected output:</b> a list of words + two sentences." },
        { t: "cards", cols: 3, items: [
          { icon: "◀", title: "Prefixes", tone: "blue", html: "un- · re- · inter- · multi- · cyber- · e-" },
          { icon: "●", title: "Roots", tone: "sun", html: "install · load · boot · net · face · act · media · task · security · crime · mail · book · code" },
          { icon: "▶", title: "Suffixes", tone: "mint", html: "-er · -ation · -able · -ive · -ing" }
        ] },
        { t: "reveal", cta: "Show examples", items: [
          { n: "✓", q: "Some words you can build from these blocks", a: "uninstall · reinstall · installer · installation · reload · reboot · Internet · interface · interact · interactive · multimedia · multitask · multitasking · cybersecurity · cybercrime · email · e-book · loading · booting · coding" }
        ] }
      ]
    },
    {
      nav: "Glossary", kicker: "Lecture 1.2 glossary", title: "Glossary: core computing terms",
      blocks: [
        { t: "glossary", plus: true, note: "The terms are from the slides; the Arabic meanings come from the study guide. (C) = countable, (U) = uncountable. Use <b>Test yourself</b> to hide the definitions, then select a term to check it.", items: [
          { term: "information", cls: "noun (U)", def: "data that has meaning for people", ex: "", ar: "معلومات" },
          { term: "hardware", cls: "noun (U)", def: "the physical (tangible) parts of a computer system that you can touch", ex: "The lab has new hardware.", ar: "مُعدّات" },
          { term: "software", cls: "noun (U)", def: "programs that tell the computer what to do", ex: "We installed new software in the lab.", ar: "برمجيات" },
          { term: "program / app", cls: "noun (C)", def: "software that does a particular job", ex: "A web browser is an application.", ar: "برنامج" },
          { term: "file", cls: "noun (C)", def: "a named unit of saved data", ex: "Save the file in your “English” folder.", ar: "ملف" },
          { term: "folder", cls: "noun (C)", def: "a container for files", ex: "Save the file in your “English” folder.", ar: "مجلد" },
          { term: "network", cls: "noun (C)", def: "computers and devices connected in order to share data", ex: "The university network connects all the labs.", ar: "شبكة" },
          { term: "the cloud", cls: "noun", def: "storage and services you use over the Internet", ex: "My notes are saved in the cloud.", ar: "سحابة" },
          { term: "user", cls: "noun (C)", def: "a person who uses a computer or system", ex: "Every user has a password.", ar: "مُستخدم" },
          { term: "device", cls: "noun (C)", def: "a piece of equipment, e.g. a phone, laptop or tablet", ex: "Switch off your devices during the exam.", ar: "جهاز" }
        ] }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "Core terms: <i>hardware, software, data, information, file, network, cloud, user, device</i>.",
          "Uncountable: <i>software, hardware, data, information</i>: no <i>-s</i> and no <i>a/an</i>.",
          "Abbreviations: initialisms (<i>USB</i>), acronyms (<i>GUI</i>), clippings (<i>app</i>), blends (<i>malware</i>). <i>a/an</i> depends on the first sound.",
          "Word formation: prefixes (<i>re-, un-, inter-</i>), suffixes (<i>-er, -tion, -ity, -able, -ware</i>), compounds (<i>keyboard, user-friendly</i>)." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "Write one abbreviation with its full form, one word with a prefix or suffix, and one compound noun. Use one of them in a computing sentence." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Add today's words to your glossary, with word families.",
            "Optional: PEU ICT Units 33–35 (pp. 76–81); Infotech acronyms list (p. 168).",
            "Next lecture (1.3): IT study, skills, careers and roles." ] }
        ] }
      ]
    }
  ],

  quiz: [
    { q: "Which abbreviation is pronounced as a word (an acronym)?",
      options: ["USB", "PDF", "GUI", "URL"], answer: 2,
      why: "GUI is said /ˈɡuːi/ (“gooey”). USB, PDF and URL are said letter by letter (initialisms)." },
    { q: "Choose the correct sentence.",
      options: ["I downloaded three softwares.", "I downloaded three programs.", "I downloaded three software.", "I downloaded a softwares."], answer: 1,
      why: "<i>software</i> is uncountable, so use a countable noun such as <i>programs</i>." },
    { q: "The prefix <i>re-</i> in <i>reinstall</i> means:",
      options: ["not", "again", "before", "between"], answer: 1,
      why: "<i>reinstall</i> = install again." },
    { q: "Which word names a person?",
      options: ["installation", "programmable", "developer", "security"], answer: 2,
      why: "<i>-er</i> = person. The others are a noun (process), an adjective and a noun (quality)." },
    { q: "“Click ______ to see the document before you print it.”",
      options: ["preview", "review", "overview", "interview"], answer: 0,
      why: "<i>pre-</i> = before; <i>view</i> = look at." },
    { q: "Which pair of articles is correct?",
      options: ["a HTML page · an USB cable", "an HTML page · a USB cable", "an HTML page · an USB cable", "a HTML page · a USB cable"], answer: 1,
      why: "Choose by the first sound: HTML starts with /eɪtʃ/ (vowel sound → <i>an</i>); USB starts with /juː/ (consonant sound → <i>a</i>)." },
    { q: "<i>malware</i> (malicious + software) is an example of:",
      options: ["an initialism", "an acronym", "a clipping", "a blend"], answer: 3,
      why: "A blend joins parts of two words. Other blends: <i>pixel</i> (picture + element), <i>emoticon</i> (emotion + icon)." },
    { q: "“Strong passwords improve the ______ of your account.”",
      options: ["secure", "security", "securely", "securing"], answer: 1,
      why: "After <i>the</i> we need a noun: <i>security</i> (<i>-ity</i> = quality)." },
    { q: "“Let's ______ the program to see if it works.”",
      options: ["do", "run", "go", "enter"], answer: 1,
      why: "The collocation is <i>run</i> (or <i>launch</i>) a program." },
    { q: "What is the difference between <i>data</i> and <i>information</i>?",
      options: ["Data is countable; information is uncountable.", "Data is raw facts, numbers and characters; information is data that has meaning for people.", "Data is stored in the cloud; information is stored on the device.", "There is no difference."], answer: 1,
      why: "Both are uncountable. <i>Data</i> = raw facts, numbers, characters; <i>information</i> = data that has meaning for people." },
    { q: "The process of retrieving data from memory to store it in the CPU registers is called…",
      options: ["fetching", "an interrupt", "output", "uploading"], answer: 0,
      why: "Fetching: data is retrieved from memory (RAM) into the CPU registers when the CPU is ready to handle and process it." },
    { q: "In the model INPUT → PROCESSING → OUTPUT, which statement is correct?",
      options: ["Information is the input and data is the output.", "Data is the input and information is the output.", "Both the input and the output are called data.", "Storage happens only after the output stage."], answer: 1,
      why: "Data (raw facts, numbers and characters) represents the input; information (data that has meaning for people) represents the output. Storage happens before, after and while processing." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 0 (p. 10); Unit 2C <i>Functions of a PC</i> (p. 14); Unit 33 <i>Prefixes</i> (p. 76); Unit 34 <i>Suffixes</i> (p. 78); Unit 35 <i>Compounds</i> (p. 80); Unit 36 <i>Collocations</i> (p. 82).",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Unit 1 (p. 2); Unit 2 <i>Computer essentials</i> (p. 7); Glossary (p. 156); Acronyms and abbreviations (p. 168).",
    "Glendinning, E. H., &amp; McEwan, J. (2006). <i>Oxford English for Information Technology</i> (2nd ed.). Oxford University Press. Used: Unit 1 <i>Computer Users</i>; glossary of computing terms and abbreviations.",
    "Cambridge Dictionary (online). Recommended for checking pronunciation (IPA) and countability (C/U). Supplementary."
  ],
  refsNote: "Reading texts, dialogues, error messages, code snippets and exercises are original teaching materials written for this course."
};
