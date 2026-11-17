window.LECTURE = {
  code: "3.1", week: 3,
  short: "Software terminology and types of software",
  title: "Software terminology and types of software",
  intro: "In Week 2 we described the hardware: the parts you can touch. Now we move to software: the programs that make the hardware useful. Learn its layers, its types, its licences and the words that go with it.",
  words: ["operating system", "driver", "open source", "patch", "is a type of", "firmware", "compiler", "up to date"],
  outcomes: [
    "<b>Define</b> core software terms: program, application, source code, driver, firmware, update, patch.",
    "<b>Classify</b> software into system, application and programming software.",
    "<b>Use</b> classification language: <i>is a type of, includes, can be divided into, such as</i>.",
    "<b>Explain</b> common licence types: proprietary, open source, freeware, freemium, subscription.",
    "<b>Use</b> software word families and collocations accurately (<i>install → installation, installer</i>)."
  ],
  prev: { href: "../lecture-2-3/", label: "Lecture 2.3" },
  next: { href: "../lecture-3-2/", label: "Lecture 3.2" },

  scenes: [
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 3 min", title: "The software in your day",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Write down five programs or apps you used today (phone or laptop).",
          "With your partner, put them into two groups: <b>helps me do a task</b> · <b>makes the device work</b>.",
          "Can you find a program that does not fit either group?" ],
          foot: "<b>Expected output:</b> two groups of programs and one question for the class." },
        { t: "sub", html: "Useful language" },
        { t: "list", items: [
          "I used … to … (<i>I used Teams to join a lecture.</i>)",
          "… helps me (to) … / … lets me …",
          "I'm not sure where … goes. Maybe it's…",
          "I think … is part of the operating system." ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "The two groups are a first idea of <b>application software</b> vs <b>system software</b>.",
          "Likely answers — task group: Teams, Moodle, WhatsApp, a web browser, Word, a calculator, a game. Device group: Android or iOS, Windows, antivirus, an update.",
          "Not sure about the app store, the camera app or the settings app? Good: those items show that the categories need definitions.",
          "<i>software</i> is uncountable. Not <span class='bad'>softwares</span>, but <span class='good'>several pieces of software / several programs</span>." ] }
      ]
    },
    {
      nav: "Layers of software", kicker: "From hardware to user", title: "Layers of software",
      blocks: [
        { t: "p", html: "Each layer uses the layer below it." },
        { t: "layers", items: [
          { icon: "🙂", title: "User", html: "you: a student, a programmer, a customer", tone: "user" },
          { icon: "🧩", title: "Application software", html: "web browser · word processor · Moodle · games: helps users do tasks" },
          { icon: "🪟", title: "Operating system (OS)", html: "Windows · macOS · Linux · Android · iOS: manages the hardware and runs applications" },
          { icon: "🔧", title: "Device drivers and utilities", html: "printer driver · antivirus · backup tool: connect devices; maintain the system" },
          { icon: "💡", title: "Firmware", html: "BIOS / UEFI: stored on a chip; starts the computer" },
          { icon: "🖥️", title: "Hardware", html: "CPU · RAM · SSD · GPU (Week 2)", tone: "hw" }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes: walk down the layers", html: "When you use Moodle (application), it runs on Windows or Android (OS). The OS uses a driver to talk to the printer. When you switch on the computer, the firmware starts first and loads the OS." },
        { t: "sub", html: "Key terms" },
        { t: "list", items: [
          "<b>program</b> = a set of instructions that a computer follows",
          "<b>application (app)</b> = a program for a user task",
          "<b>code / source code</b> = instructions written by programmers in a language such as Python",
          "<b>executable file</b> = a file the computer can run (e.g. .exe)",
          "<b>version / release</b> = one edition of a program (version 2.1)",
          "<b>bug</b> = an error in a program",
          "<b>update / patch</b> = a small change that fixes bugs or security problems" ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes: key terms", list: [
          "<i>program</i> is the computing spelling even in British English; <i>programme</i> = a TV programme.",
          "<i>application</i> and <i>app</i> mean the same; <i>app</i> is informal and very common for mobile software.",
          "Source code is human-readable; an executable is the version the computer runs (produced by a compiler).",
          "Pronunciation: ap<b>PLI</b>cation /ˌæplɪˈkeɪʃn/ · <b>FIRM</b>ware · ex<b>EC</b>utable /ɪɡˈzekjətəbl/ · <b>U</b>tility /juːˈtɪləti/." ] },
        { t: "sub", html: "Concept check" },
        { t: "pick", items: [
          { q: "Is Moodle system software or application software?", options: ["System software", "Application software"], answer: 1, why: "Moodle helps users do a task, so it is application software." },
          { q: "What starts first when you switch on a PC?", options: ["The operating system", "The firmware", "A device driver"], answer: 1, why: "The firmware (BIOS / UEFI) starts first and loads the OS." }
        ] }
      ]
    },
    {
      nav: "Three main types", kicker: "Classification", title: "Three main types of software",
      blocks: [
        { t: "p", html: "Software <b>can be divided into</b> three main types. Each type <b>includes</b> several groups." },
        { t: "cards", cols: 3, items: [
          { icon: "⚙️", title: "System software", tone: "blue", html: "<b>runs and controls the computer</b>", list: [
            "operating systems", "device drivers", "utility programs (backup, antivirus, disk cleanup)", "firmware (BIOS / UEFI)" ] },
          { icon: "🧩", title: "Application software", tone: "mint", html: "<b>helps users do specific tasks</b>", list: [
            "productivity: word processors, spreadsheets", "communication: web browsers, email clients", "creative: photo and video editors", "education and business: Moodle, accounting software" ] },
          { icon: "🛠️", title: "Programming software", tone: "sun", html: "<b>helps developers create software</b>", list: [
            "code editors and IDEs", "compilers and interpreters", "debuggers", "version control tools (e.g. Git)" ] }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes: definitions", list: [
          "<b>IDE</b> (integrated development environment) = a program that combines a code editor, a debugger and tools to run code.",
          "<b>compiler</b> = translates the whole source code into an executable before it runs; <b>interpreter</b> = translates and runs code line by line (Python is usually interpreted).",
          "<b>debugger</b> = a tool that helps programmers find and fix bugs.",
          "<b>version control</b> = a system that records every change to the code (Git is the most widely used).",
          "Boundaries: some classifications treat firmware as a separate category, and antivirus is sometimes called <i>security software</i>. Both are accepted if you explain your reasoning." ] }
      ]
    },
    {
      nav: "Language for classifying", kicker: "Language focus", title: "Language for classifying",
      blocks: [
        { t: "table", head: ["Purpose", "Pattern", "Example"], rows: [
          ["Main classes", "There are two / three main types of …", "<b>There are three main types of</b> software: system, application and programming software."],
          ["General → specific", "X can be divided into … / X is classified into …", "Application software <b>can be divided into</b> several groups."],
          ["Specific → general", "X is a type of Y / X is a kind of Y", "A device driver <b>is a type of</b> system software."],
          ["Members", "X includes … / X consists of …", "System software <b>includes</b> the OS, drivers and utilities."],
          ["Examples", "… such as … / for example, …", "Utilities, <b>such as</b> backup tools, maintain the system."]
        ] },
        { t: "callout", tone: "warn", icon: "🧠", title: "Grammar check", list: [
          "<i>a type of</i> + noun, no article: <span class='good'>a type of software</span>.",
          "<i>consist of</i> is active: not <span class='bad'>is consisted of</span>.",
          "<i>such as</i> comes inside a sentence; <i>For example,</i> can start one.",
          "<i>e.g.</i> only in notes and tables." ] },
        { t: "sub", html: "Concept check (from the lecturer's notes)" },
        { t: "pick", items: [
          { q: "Which is more general?", options: ["software", "a printer driver"], answer: 0, why: "A printer driver is a type of (system) software." },
          { q: "Software ___ three main types.", options: ["is divide into", "is divided into", "divided into"], answer: 1, why: "Passive: <i>is divided into</i>." }
        ] }
      ]
    },
    {
      nav: "Licence types", kicker: "How software is distributed", title: "Licence types",
      blocks: [
        { t: "table", head: ["Type", "What it means", "Examples"], rows: [
          ["Proprietary", "Owned by a company. Users buy a licence to use it; the source code is usually not public.", "Windows, Microsoft Office"],
          ["Open source", "The source code is public, and the licence allows anyone to study, change and share it.", "Linux, LibreOffice, Python"],
          ["Freeware", "Free to use, but the source code is not public.", "Adobe Acrobat Reader"],
          ["Freemium", "The basic version is free; extra features cost money.", "many mobile apps"],
          ["Subscription", "Users pay every month or year; often runs in the cloud (SaaS).", "Microsoft 365"],
          ["Free trial / shareware", "Free for a limited time or with limited features; then users pay.", "a 30-day trial"]
        ] },
        { t: "p", html: "<small><i>Open source = more than free access: see the Open Source Initiative, The Open Source Definition (supplementary).</i></small>" },
        { t: "sub", html: "Licence or license?" },
        { t: "table", head: ["Region", "Noun (the permit / agreement)", "Verb (to grant permission)"], rows: [
          ["British English (UK)", "licen<b>c</b>e", "licen<b>s</b>e"],
          ["American English (US)", "licen<b>s</b>e", "licen<b>s</b>e"]
        ] },
        { t: "p", html: "<small>For example: <i>Users buy a <b>licence</b></i> (noun, British spelling). <i>The software is <b>licensed</b> to one user</i> (verb).</small>" },
        { t: "callout", tone: "warn", title: "“Free” has two meanings", list: [
          "<b>Free of charge</b> (“free as in free coffee”) is not the same as <b>open source</b> (“free as in freedom”).",
          "Freeware can be free of charge but closed; open-source software can be sold.",
          "Open source means more than being able to see the code: the licence must also allow anyone to share it and to change it.",
          "<b>SaaS</b> = software as a service." ] },
        { t: "reveal", items: [
          { n: "?", q: "Moodle is open source. What can a university do with it?", a: "Download it free, change it, add plugins, and run it on its own servers." }
        ] }
      ]
    },
    {
      nav: "Word families", kicker: "Vocabulary", title: "Word families and collocations",
      blocks: [
        { t: "table", head: ["Verb", "Noun(s)", "Collocations and example"], rows: [
          ["install", "installation, installer", "run the installer · The installation takes five minutes."],
          ["update", "update", "install updates · Keep your apps up to date."],
          ["upgrade", "upgrade", "upgrade to the Pro version · paid version"],
          ["license", "licence (BrE) / license (AmE)", "accept the licence agreement · licensed to one user"],
          ["—", "compatibility", "compatible with Android 12 or later"],
          ["download / upload", "download / upload", "download an app from an app store · upload a file to Moodle"],
          ["run / launch / open", "—", "run a program · launch an app · quit / close an app"]
        ] },
        { t: "callout", tone: "warn", title: "Watch out", list: [
          "<i>software</i> is uncountable: <span class='good'>a piece of software, two programs</span>, never <span class='bad'>softwares</span>.",
          "<b>update</b> = a small change to the same version; <b>upgrade</b> = a move to a newer version or a better edition.",
          "<i>up to date</i> after a verb; <i>up-to-date</i> before a noun: <i>up-to-date software</i>." ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "Pronunciation: in<b>STALL</b> · insta<b>LLA</b>tion /ˌɪnstəˈleɪʃn/ · <b>UP</b>date (noun; the verb is often up<b>DATE</b>) · compati<b>BI</b>lity.",
          "Common errors: <span class='bad'>I installed a software</span> · <span class='bad'>compatible to</span> → <span class='good'>compatible with</span>.",
          "<i>download from Moodle to my laptop</i> is correct, but <span class='bad'>upload from Moodle</span> is not: upload = send <b>to</b> a server." ] },
        { t: "sub", html: "Try it" },
        { t: "pick", items: [
          { q: "This app is compatible ___ Android 12 or later.", options: ["to", "with", "for"], answer: 1, why: "<i>compatible with</i>." },
          { q: "Make sure you use ___ software.", options: ["up to date", "up-to-date"], answer: 1, why: "Before a noun, use hyphens: <i>up-to-date software</i>." },
          { q: "I moved from the free edition to the Pro version. That is an…", options: ["update", "upgrade"], answer: 1, why: "An <b>upgrade</b> is a move to a newer version or a better edition." }
        ] }
      ]
    },
    {
      nav: "Classify the software", kicker: "Guided practice · Pairs · 5 min", title: "Practice: classify the software",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Classify each item: system, application or programming software.",
          "Write a sentence for four items with <i>is a type of</i> or <i>includes</i>.",
          "Mark one item you are not sure about. Prepare a reason." ],
          foot: "<b>Model (from the lecturer's notes):</b> <i>Windows 11 is an operating system. An operating system is a type of system software.</i>" },
        { t: "pick", items: [
          { q: "Windows 11", options: ["System", "Application", "Programming"], answer: 0, why: "System: an operating system." },
          { q: "a printer driver", options: ["System", "Application", "Programming"], answer: 0, why: "System: a device driver." },
          { q: "a disk cleanup tool", options: ["System", "Application", "Programming"], answer: 0, why: "System: a utility." },
          { q: "an antivirus program", options: ["System", "Application", "Programming"], answer: 0, why: "System: a utility (sometimes called security software)." },
          { q: "a compiler", options: ["System", "Application", "Programming"], answer: 2, why: "Programming software." },
          { q: "a web browser", options: ["System", "Application", "Programming"], answer: 1, why: "Application software (communication)." },
          { q: "a spreadsheet program", options: ["System", "Application", "Programming"], answer: 1, why: "Application software (productivity)." },
          { q: "a video editor", options: ["System", "Application", "Programming"], answer: 1, why: "Application software (creative)." },
          { q: "a code editor (e.g. VS Code)", options: ["System", "Application", "Programming"], answer: 2, why: "Programming software." },
          { q: "UEFI firmware", options: ["System", "Application", "Programming"], answer: 0, why: "System: firmware (some classifications treat firmware as a separate category)." },
          { q: "an email client", options: ["System", "Application", "Programming"], answer: 1, why: "Application software (communication)." },
          { q: "a Python interpreter", options: ["System", "Application", "Programming"], answer: 2, why: "Programming software." }
        ] },
        { t: "callout", tone: "info", title: "Model sentences", html: "<i>A printer driver <b>is a type of</b> system software.</i> · <i>Programming software <b>includes</b> compilers, interpreters and code editors.</i>" }
      ]
    },
    {
      nav: "Reading", kicker: "Reading · Individual · 7 min", title: "Reading: the software you never see",
      blocks: [
        { t: "reading", label: "Reading text (original, written for this course) · about 200 words", paras: [
          "<span class='pn'>1</span>When people talk about software, they usually mean the applications they use every day: a web browser, a messaging app or a spreadsheet program. However, much of the software in a computer works in the background, and most users never see it.",
          "<span class='pn'>2</span>The most important example is the operating system. It controls the hardware, manages files and memory, and allows applications to run. Below the operating system is firmware, such as UEFI, which is stored on a chip on the motherboard and starts the computer. Device drivers are small programs that allow the operating system to communicate with hardware such as printers and graphics cards. Utility programs, for example backup tools, help to maintain the system.",
          "<span class='pn'>3</span>Software is also distributed under different licences. Proprietary software is owned by a company: users pay for a licence, but they usually cannot see the source code. The source code of open-source software, such as the Linux kernel, is public, and its licence allows anyone to study, change and share it.",
          "<span class='pn'>4</span>Finally, all software needs updates. Updates fix bugs, close security holes and sometimes add new features. Installing them quickly is one of the simplest ways to keep a computer safe."
        ] },
        { t: "sub", html: "A. True or false?" },
        { t: "pick", items: [
          { q: "Most users never see some of the software in their computer.", options: ["True", "False"], answer: 0, why: "<b>True</b> (paragraph 1)." },
          { q: "Firmware is stored on the SSD.", options: ["True", "False"], answer: 1, why: "<b>False:</b> it is stored on a chip on the motherboard." },
          { q: "Drivers help the OS communicate with hardware.", options: ["True", "False"], answer: 0, why: "<b>True</b> (paragraph 2)." },
          { q: "Open-source software is always free of charge.", options: ["True", "False"], answer: 1, why: "<b>False.</b> The text says only that the source code is public and that the licence allows anyone to study, change and share it; it never says the software costs nothing. “Open source” is not the same as “free of charge”: open-source software can be sold." },
          { q: "Updates only add new features.", options: ["True", "False"], answer: 1, why: "<b>False:</b> updates fix bugs, close security holes and sometimes add features." }
        ] },
        { t: "sub", html: "B. Find a word in the text that means…" },
        { t: "type", placeholder: "One word from the text", items: [
          { q: "an error in a program (para. 4)", answers: ["bug", "bugs", "a bug"], why: "<b>bug</b>" },
          { q: "given or sold to users (para. 3)", answers: ["distributed"], why: "<b>distributed</b>" },
          { q: "keep in good condition (para. 2)", answers: ["maintain", "to maintain"], why: "<b>maintain</b>" }
        ] },
        { t: "reveal", items: [
          { n: "+", q: "Follow-up: why does the writer say installing updates quickly keeps a computer safe?", a: "Because updates close security holes." }
        ] }
      ]
    },
    {
      extra: true, nav: "Recommend software", kicker: "Speaking · Groups of 3 · 7 min", title: "Speaking: recommend the right software",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Take one scenario.", "Which types of software does the user need?", "Choose a licence type. Why?", "Present your advice in one minute." ],
          foot: "<b>Success checklist:</b> <i>is a type of / includes / such as</i> · two or more types of software · one licence choice + <i>because</i>" },
        { t: "reveal", cta: "Suggested content", items: [
          { n: "A", q: "<b>Sami's bakery.</b> Sami needs to write invoices and keep a list of customers. He has one old laptop and a small budget. He is worried about losing his files.",
            a: "Application software (a spreadsheet or accounting program, a word processor); an open-source office suite or a freemium invoicing app because of the budget; system software: a backup utility or cloud storage to protect his files." },
          { n: "B", q: "<b>Student media club.</b> 8 members design posters and edit short videos. They work together on club laptops. They can pay for one subscription only.",
            a: "Application software (creative: image editor, video editor; communication: a shared drive); one subscription for the main editor, or open-source tools to avoid costs; cloud storage for teamwork." },
          { n: "C", q: "<b>First-year programmer.</b> Lina wants to learn Python at home. Her laptop has 8 GB of RAM. She wants free tools that many developers use.",
            a: "Programming software (a Python interpreter, a code editor or IDE, Git); open-source and free tools, so no licence cost; 8 GB of RAM is enough for a code editor." }
        ] },
        { t: "callout", tone: "teacher", title: "Model opening (lecturer's notes)", html: "<i>“Sami needs two types of application software: a spreadsheet program and an accounting program. A free option is an open-source office suite, such as LibreOffice, because his budget is small…”</i> Other reasoned answers are accepted." }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "Layers: hardware → firmware → drivers/utilities → OS → applications → user.",
          "Three main types: <b>system</b>, <b>application</b> and <b>programming</b> software.",
          "Classify with <i>is a type of · includes · can be divided into · such as</i>.",
          "Licences: proprietary · open source · freeware · freemium · subscription · trial.",
          "<i>software</i> is uncountable; <i>update</i> ≠ <i>upgrade</i>." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "Write two sentences:<br>1. Classify a program you use (<i>X is a type of …</i>).<br>2. Say what licence it has, and why that matters to you." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Revise the word families and collocations.",
            "Optional: PEU ICT Unit 11 (p. 32) and Unit 37 (p. 84).",
            "Next: 3.2 Operating systems, applications, and user-interface language." ] }
        ] },
        { t: "callout", tone: "teacher", title: "A good exit answer (lecturer's notes)", html: "<i>“Moodle is a type of application software; more specifically, it is a learning management system. It is open source, so the university can change it and add plugins without paying for a licence.”</i>" }
      ]
    }
  ],

  quiz: [
    { q: "A device driver is a type of ___ software.",
      options: ["application", "system", "programming", "multimedia"], answer: 1,
      why: "System software includes operating systems, device drivers, utilities and firmware." },
    { q: "Which is application software?",
      options: ["UEFI firmware", "a printer driver", "a spreadsheet program", "a compiler"], answer: 2,
      why: "A spreadsheet program helps users do a task. Firmware and drivers are system software; a compiler is programming software." },
    { q: "Choose the correct sentence.",
      options: ["I installed three softwares.", "I installed three software programs.", "I installed a software.", "I installed three software."], answer: 1,
      why: "<i>software</i> is uncountable: say <i>software programs</i>, <i>programs</i> or <i>pieces of software</i>." },
    { q: "Keep your apps ___ .",
      options: ["up to date", "up-to-date", "update", "updating"], answer: 0,
      why: "After a verb, no hyphens: <i>up to date</i>. Before a noun: <i>up-to-date software</i>." },
    { q: "___ software lets users study, change and share its source code.",
      options: ["Proprietary", "Freeware", "Open-source", "Trial"], answer: 2,
      why: "The source code of open-source software is public, and its licence allows anyone to study, change and share it." },
    { q: "A small update that fixes a bug is often called a ___ .",
      options: ["patch", "driver", "licence", "installer"], answer: 0,
      why: "A patch is a small change that fixes bugs or security problems." },
    { q: "What is the difference between an <i>update</i> and an <i>upgrade</i>?",
      options: ["There is no difference.", "An update is a small change to the same version; an upgrade is a move to a newer version or a better edition.", "An update costs money; an upgrade is always free.", "An update is for hardware; an upgrade is for software."], answer: 1,
      why: "<i>update</i> = a small change to the same version; <i>upgrade</i> = a move to a newer version or a better edition (e.g. to the Pro version)." },
    { q: "Adobe Acrobat Reader is free to use, but its source code is not public. What type of software is it?",
      options: ["open source", "freeware", "subscription", "freemium"], answer: 1,
      why: "Freeware is free of charge but closed. “Free” does not automatically mean open source." },
    { q: "When you switch on a computer, which software starts first?",
      options: ["the web browser", "the operating system", "the firmware (BIOS / UEFI)", "a utility program"], answer: 2,
      why: "The firmware is stored on a chip, starts the computer and loads the operating system." },
    { q: "Choose the correct sentence.",
      options: ["System software is consisted of the OS, drivers and utilities.", "System software consists of the OS, drivers and utilities.", "System software consist the OS, drivers and utilities.", "System software is consist of the OS, drivers and utilities."], answer: 1,
      why: "<i>consist of</i> is active: <i>X consists of …</i>, not <i>is consisted of</i>." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 11 <i>Operating systems and the GUI</i> (p. 32); Unit 36 <i>Collocations</i> (p. 82); Unit 37 <i>Defining and classifying</i> (p. 84).",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Module 4 <i>Basic software</i> (p. 62); Glossary (p. 156).",
    "Glendinning, E. H., &amp; McEwan, J. (2006). <i>Oxford English for Information Technology</i> (2nd ed.). Oxford University Press. Used: Unit 8 <i>Applications Programs</i>.",
    "Open Source Initiative. (2007, March 22). <i>The Open Source Definition</i> (Version 1.9). Supplementary."
  ],
  refsNote: "The layers diagram, reading text, scenarios, exercises and answers are original teaching materials."
};
