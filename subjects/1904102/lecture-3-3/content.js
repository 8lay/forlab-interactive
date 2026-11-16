window.LECTURE = {
  code: "3.3", week: 3,
  short: "Describing software functions, installation and use",
  title: "Describing software functions, installation, and use",
  intro: "You can classify software and understand the language on screen. Now describe software yourself: what it does, what it needs, and how it is installed.",
  words: ["lets users…", "is installed", "requirements", "First, … Finally, …", "allows users to…", "freemium", "are copied", "runs on"],
  outcomes: [
    "<b>Describe</b> what software does: <i>lets users…, allows users to…, supports…</i>",
    "<b>Distinguish</b> functions, features, platforms, requirements and licence.",
    "<b>Read</b> system requirements and decide if software will run on a computer.",
    "<b>Describe</b> an installation process with the passive and sequence words.",
    "<b>Write</b> a structured description of a piece of software (100–130 words)."
  ],
  prev: { href: "../lecture-3-2/", label: "Lecture 3.2" },
  next: { href: "../lecture-4-1/", label: "Lecture 4.1" },

  scenes: [
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 2 min", title: "Guess the app",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "A thinks of an app but does not say its name.",
          "A describes it in three sentences: type, what it does, one feature.",
          "B guesses. Then swap." ],
          foot: "<b>Expected output:</b> two descriptions and two guesses." },
        { t: "sub", html: "Useful language" },
        { t: "list", items: [
          "It's a type of … app.", "It lets you … / You can use it to …", "It has a … / It comes with …", "It's free / You pay every month." ] },
        { t: "reveal", cta: "Guess, then check", items: [
          { n: "?", q: "The lecturer's model: <i>“It's a type of communication app. It lets you send messages and make video calls. It has groups and voice notes.”</i> Which app is it?", a: "<b>WhatsApp.</b> Listen for the error <span class='bad'>lets you to</span> — the next scene corrects it." }
        ] }
      ]
    },
    {
      nav: "What software does", kicker: "Language focus", title: "Describing what software does",
      blocks: [
        { t: "table", head: ["Pattern", "Example"], rows: [
          ["X is a/an [type] application that …", "PageNest <b>is a note-taking application that</b> stores notes in the cloud."],
          ["X lets users + verb", "It <b>lets users record</b> audio."],
          ["X allows / enables users to + verb", "It <b>allows teams to edit</b> the same notebook."],
          ["X can + verb", "It <b>can convert</b> handwriting into text."],
          ["X supports + noun", "It <b>supports</b> PDF and Word files."],
          ["X comes with / includes + noun", "It <b>comes with</b> 40 templates."],
          ["X runs on / is available for + platform", "It <b>is available for</b> Android and iOS."]
        ] },
        { t: "callout", tone: "warn", icon: "🧠", title: "Grammar check", list: [
          "<i>lets</i> + verb, no <i>to</i>: <span class='good'>lets users record</span>.",
          "<i>allows / enables</i> + object + <i>to</i>: <span class='good'>allows users to record</span> (not <span class='bad'>allows to record</span>).",
          "<i>supports / includes</i> + noun.",
          "Present simple: software always does this." ] },
        { t: "sub", html: "Try it" },
        { t: "pick", items: [
          { q: "The app lets users ___ files with classmates.", options: ["share", "to share", "sharing"], answer: 0, why: "<i>lets</i> + object + verb, no <i>to</i>." },
          { q: "It allows ___ offline.", options: ["to work", "users to work", "users work"], answer: 1, why: "<i>allows</i> + object + <i>to</i> + verb." },
          { q: "It ___ PDF and Word files.", options: ["supports", "supports to", "is support"], answer: 0, why: "<i>supports</i> + noun." }
        ] }
      ]
    },
    {
      nav: "Function, feature, requirement?", kicker: "Pairs · 3 min", title: "Function, feature or requirement?",
      blocks: [
        { t: "p", html: "Read the facts about <b>Lumen Photo</b>, a fictional photo editor, and label each one." },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes: definitions", list: [
          "<b>function</b> = what the software does (an action)",
          "<b>feature</b> = a part, tool or property of the software",
          "<b>platform</b> = the OS it runs on",
          "<b>requirement</b> = the hardware or software it needs" ] },
        { t: "pick", items: [
          { q: "It removes red-eye from photos automatically.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 0, why: "Function: an action the software performs." },
          { q: "It comes with more than 40 filters.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 1, why: "Feature: tools that are part of the software. (<i>Function</i> is accepted if you explain: “it applies filters”.)" },
          { q: "It runs on Windows and macOS.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 2, why: "Platform: the operating systems it runs on." },
          { q: "It requires 8 GB of RAM.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 3, why: "Requirement: hardware it needs." },
          { q: "It is free for students; a business licence costs JD 60 a year.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 4, why: "Licence / price." },
          { q: "It lets users resize hundreds of photos at once.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 0, why: "Function: what it does." },
          { q: "It has a dark interface with customizable toolbars.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 1, why: "Feature: a property of the software." },
          { q: "It needs a graphics card with 4 GB of VRAM for 3D effects.", options: ["Function", "Feature", "Platform", "Requirement", "Licence / price"], answer: 3, why: "Requirement: hardware it needs." }
        ] }
      ]
    },
    {
      nav: "System requirements", kicker: "Reading specs · Pairs · 4 min", title: "Reading system requirements",
      blocks: [
        { t: "p", html: "<b>CodeCanvas 3</b>, a fictional code editor: system requirements." },
        { t: "table", head: ["", "Minimum", "Recommended"], rows: [
          ["Operating system", "Windows 10 (64-bit), macOS 13, Ubuntu 22.04", "Windows 11, macOS 15, Ubuntu 24.04"],
          ["Processor", "2-core, 64-bit", "4-core or better"],
          ["Memory (RAM)", "4 GB", "16 GB"],
          ["Free storage", "2 GB", "10 GB on an SSD"],
          ["Display", "1280 × 720", "1920 × 1080 or higher"],
          ["Internet", "required to activate the licence and install updates", "same"]
        ] },
        { t: "reveal", items: [
          { q: "What is the difference between <i>minimum</i> and <i>recommended</i>?", a: "<b>Minimum</b> = the lowest specification on which the software can run; <b>recommended</b> = the specification for good performance." },
          { q: "Omar has Windows 11, a 4-core CPU, 8 GB RAM and 50 GB free on an SSD. Can he use CodeCanvas? Which part is below the recommended level?", a: "Yes, he meets the minimum requirements. His <b>RAM</b> (8 GB) is below the recommended 16 GB (the program may be slower with large projects)." },
          { q: "Can you activate it offline?", a: "No: an internet connection is required to activate the licence." },
          { q: "Will it run on 32-bit Windows 10?", a: "No: Windows 10 must be the 64-bit version." },
          { q: "Complete: It runs ___ Ubuntu and is compatible ___ macOS 13.", a: "runs <b>on</b> Ubuntu · compatible <b>with</b> macOS 13" }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes: useful language", html: "<i>meets the requirements</i> · <i>is below / above the recommended level</i> · <i>requires</i> · <i>is required</i>" }
      ]
    },
    {
      nav: "How software is installed", kicker: "The process", title: "How software is installed: the process",
      blocks: [
        { t: "cards", cols: 4, items: [
          { icon: "1", title: "Check requirements", html: "The system requirements <b>are checked</b>: OS, RAM, free space." },
          { icon: "2", title: "Download", html: "The installer <b>is downloaded</b> from the developer's website or an app store." },
          { icon: "3", title: "Run the installer", html: "The installer <b>is opened</b>, and the user <b>is asked</b> for permission to make changes." },
          { icon: "4", title: "Accept the licence", html: "The licence agreement <b>is displayed</b> and <b>must be accepted</b>." },
          { icon: "5", title: "Choose options", html: "The install location and options, such as a desktop shortcut, <b>are selected</b>." },
          { icon: "6", title: "Copy files", html: "The program files <b>are copied</b> to the drive, and shortcuts <b>are created</b>." },
          { icon: "7", title: "Restart or launch", html: "The computer <b>is restarted</b> if necessary, and the app <b>is launched</b>." },
          { icon: "8", title: "Activate and update", html: "The licence <b>is activated</b>, and the latest updates <b>are installed</b>." }
        ] },
        { t: "sub", html: "Sequence words" },
        { t: "chips", items: ["First, …", "Next, …", "Then, …", "After that, …", "Once the files are copied, …", "Finally, …"] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "This is a typical <b>desktop</b> installation; mobile apps from an app store combine steps 2–6 automatically.",
          "Who downloads the installer? The user. Who copies the files? The installer. Why does the description not say who? Because the <b>process</b> is what matters — so we use the passive.",
          "<b>installer</b> = the program that installs another program; <b>install location</b> = the folder where the files are saved; <b>activate</b> = make a licence work (often with a key or by signing in).",
          "Pronunciation: in<b>STALL</b>er · insta<b>LLA</b>tion · <b>LAUNCHED</b> /lɔːntʃt/ · <b>AC</b>tivated." ] }
      ]
    },
    {
      nav: "The passive", kicker: "Grammar", title: "The passive for describing processes",
      blocks: [
        { t: "table", plain: true, head: ["Active", "→ Passive"], rows: [
          ["The installer copies the files.", "The files <b>are copied</b> (by the installer)."],
          ["The user accepts the licence.", "The licence <b>is accepted</b>."],
          ["The system creates a shortcut.", "A shortcut <b>is created</b>."]
        ] },
        { t: "callout", tone: "info", icon: "🧪", title: "Form", html: "<b>is / are + past participle</b> (<i>copied, created, displayed, installed</i>)" },
        { t: "sub", html: "When do we use it?" },
        { t: "list", items: [
          "The process is more important than the person.",
          "The person is unknown or obvious (the user, the system).",
          "In technical descriptions: <i>Updates are installed automatically.</i>",
          "With modals: <i>The licence must be accepted. The app can be installed on 3 devices.</i>" ] },
        { t: "callout", tone: "warn", html: "Describing a process ≠ giving instructions. Instructions use the imperative (<i>Run the installer.</i>); you will write them in Week 10." },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "Missing <i>be</i>: <span class='bad'>The files copied to the drive</span> means the files did the copying.",
          "Wrong participle: <span class='bad'>is download</span> → <span class='good'>is downloaded</span>; <span class='bad'>are wrote</span> → <span class='good'>are written</span>.",
          "Irregular participles you need: <i>written, run (is run), sent, shown, built, chosen</i>.",
          "Agreement: singular subject → <i>is</i>; plural → <i>are</i> (<i>The program files are copied</i>)." ] },
        { t: "sub", html: "Try it: make it passive" },
        { t: "type", placeholder: "is / are + past participle", items: [
          { q: "The system displays a message. → A message ________ .", answers: ["is displayed"], why: "<b>is displayed</b>: singular subject." },
          { q: "The installer creates shortcuts. → Shortcuts ________ .", answers: ["are created"], why: "<b>are created</b>: plural subject." },
          { q: "The developer writes the code. → The code ________ .", answers: ["is written"], why: "<b>is written</b>: irregular participle." }
        ] }
      ]
    },
    {
      nav: "An automatic update", kicker: "Guided practice · Pairs · 4 min", title: "Practice: an automatic update",
      blocks: [
        { t: "p", html: "Complete each sentence with the passive form of the verb. Then decide the correct order." },
        { t: "type", placeholder: "Passive form", items: [
          { q: "a) The computer ________ , and the new version starts. <i>(restart)</i>", answers: ["is restarted"], why: "<b>is restarted</b>" },
          { q: "b) A notification ________ to tell the user that an update is available. <i>(display)</i>", answers: ["is displayed"], why: "<b>is displayed</b>" },
          { q: "c) The update ________ in the background. <i>(download)</i>", answers: ["is downloaded"], why: "<b>is downloaded</b>: <i>update</i> is singular → <i>is</i>." },
          { q: "d) The old files ________ with new ones. <i>(replace)</i>", answers: ["are replaced"], why: "<b>are replaced</b>: plural subject." },
          { q: "e) The update file ________ for errors. <i>(check)</i>", answers: ["is checked"], why: "<b>is checked</b>" },
          { q: "f) The user ________ to restart the computer. <i>(ask)</i>", answers: ["is asked"], why: "<b>is asked</b>" }
        ] },
        { t: "reveal", cta: "Show the order", items: [
          { n: "↕", q: "What is the correct order of sentences a–f?", a: "<b>b → c → e → d → f → a</b><br><i>First, a notification is displayed. Then the update is downloaded and checked. After that, the old files are replaced. Finally, the user is asked to restart the computer.</i>" }
        ] }
      ]
    },
    {
      nav: "Model description", kicker: "Reading · Individual · 6 min", title: "Reading: a model software description",
      blocks: [
        { t: "reading", label: "Product description of PageNest, a fictional app (original) · about 190 words", paras: [
          "<b>PageNest 4: notes that follow you</b>",
          "<span class='pn'>1</span>PageNest is a note-taking application for students and small teams. It lets users write notes, record audio and add photos and PDF files to the same page. All notes are synchronised automatically, so a note that is created on a laptop appears on a phone a few seconds later.",
          "<span class='pn'>2</span>Key features include handwriting recognition, which converts handwritten notes into searchable text, and an offline mode: notes can be edited without an internet connection and are synchronised later. With shared notebooks, up to 20 users can edit the same notebook at the same time.",
          "<span class='pn'>3</span>PageNest runs on Windows, macOS, Android and iOS. The basic version is free. PageNest Pro costs JD 3 per month and adds 100 GB of cloud storage.",
          "<span class='pn'>4</span>The app is installed in a few minutes. First, the installer is downloaded from the PageNest website or an app store. When it is run, the licence agreement is displayed and must be accepted. The program files are then copied to the device, and a shortcut is created. Finally, the user signs in, and existing notes are downloaded from the cloud."
        ] },
        { t: "sub", html: "A. Which paragraph describes…" },
        { t: "pick", items: [
          { q: "platforms and price?", options: ["[1]", "[2]", "[3]", "[4]"], answer: 2, why: "Paragraph 3: <i>runs on Windows, macOS, Android and iOS … free … JD 3 per month</i>." },
          { q: "the installation process?", options: ["[1]", "[2]", "[3]", "[4]"], answer: 3, why: "Paragraph 4: <i>The app is installed in a few minutes. First, …</i>" },
          { q: "what the app does?", options: ["[1]", "[2]", "[3]", "[4]"], answer: 0, why: "Paragraph 1: the definition and main function." },
          { q: "special features?", options: ["[1]", "[2]", "[3]", "[4]"], answer: 1, why: "Paragraph 2: <i>Key features include…</i>" }
        ] },
        { t: "sub", html: "B. Language and content" },
        { t: "reveal", items: [
          { q: "Find four passive verbs in paragraph 4.", a: "Any four of: <i>is installed, is downloaded, is run, is displayed, must be accepted, are copied, is created, are downloaded</i>." },
          { q: "What licence model is PageNest? (see Lecture 3.1)", a: "<b>Freemium:</b> the basic version is free; Pro costs money (a subscription for the extra features)." },
          { q: "What happens to notes that are edited offline?", a: "They are synchronised later (when the device is online)." }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "Notice the structure you will copy: <b>definition and main function → key features → platforms and licence → installation</b>. Spelling: <i>synchronised</i> (BrE) / <i>synchronized</i> (AmE); both are correct if used consistently." }
      ]
    },
    {
      nav: "Writing task", kicker: "Writing task · Individual · 9 min", title: "Writing task: describe a piece of software",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Choose software you know: a code editor, a messaging app, a web browser, Moodle, a game or your own choice.",
          "Write 100–130 words in four parts (see the plan).",
          "Use two of the patterns for describing what software does, and two passive sentences." ],
          foot: "<b>Expected output:</b> a 100–130-word description." },
        { t: "cards", cols: 2, items: [
          { icon: "1", title: "Definition and main function", tone: "blue", html: "<i>X is a … application that …</i>" },
          { icon: "2", title: "Key features (2–3)", tone: "mint", html: "<i>Key features include … / It comes with …</i>" },
          { icon: "3", title: "Platforms and licence", tone: "sun", html: "<i>It runs on … · It is free / open source / costs …</i>" },
          { icon: "4", title: "Installation or updates", tone: "rose", html: "<i>It is downloaded from … · Updates are installed …</i>" }
        ] },
        { t: "chips", items: ["so", "which", "such as", "First, …", "Finally, …"] },
        { t: "sub", html: "Model answers from the lecturer's notes", hint: "Write your own first, then compare." },
        { t: "reveal", cta: "Show model", items: [
          { n: "A", q: "Visual Studio Code (about 110 words)", a: "Visual Studio Code (VS Code) is a free source-code editor that is developed by Microsoft. It lets programmers write, edit and debug code in many languages, such as Python, JavaScript and C++. Key features include syntax highlighting, code completion and an integrated terminal, so users can run commands without leaving the editor. Thousands of extensions can be added to support new languages and tools. VS Code runs on Windows, macOS and Linux. It is installed in a few minutes: the installer is downloaded from the official website, the licence agreement is accepted, and the files are copied to the computer. New versions are released regularly and can be installed automatically." },
          { n: "B", q: "A web browser (about 105 words)", a: "A web browser is an application that lets users find, open and display web pages. It reads HTML, CSS and JavaScript and turns them into the pages that we see on the screen. Most browsers include tabs, bookmarks, a private mode and a password manager, and many of them support extensions. Popular browsers, such as Chrome, Firefox and Edge, are available for Windows, macOS, Android and iOS, and they are free to download. A browser is usually installed from the developer's website or an app store; on many devices, one is pre-installed. Updates are installed automatically, so security problems are fixed quickly." }
        ] }
      ]
    },
    {
      extra: true, nav: "Peer check", kicker: "Pairs · 2 min", title: "Peer check",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Swap descriptions with a partner.", "Check it with the list.", "Write one positive comment and one suggestion." ],
          foot: "<b>Expected output:</b> two comments for your partner." },
        { t: "callout", tone: "info", icon: "☑️", title: "Checklist", list: [
          "It starts with a definition: <i>X is a … that …</i>",
          "It has all four parts of the plan.",
          "<i>lets</i> + verb · <i>allows users to</i> + verb",
          "Two passive sentences: <i>is / are</i> + past participle",
          "Platforms and licence are clear.",
          "It is 100–130 words." ] },
        { t: "callout", tone: "teacher", title: "Feedback language (lecturer's notes)", html: "<i>“Your definition is clear.” · “I think you need ‘are’ here.” · “Maybe add the platforms.”</i>" }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "Describe software: <i>is a … application that · lets users + verb · allows users to + verb · supports + noun</i>.",
          "Separate <b>function · feature · platform · requirement · licence</b>.",
          "Requirements: <b>minimum</b> (lowest to run) vs <b>recommended</b> (good performance).",
          "Processes: passive (<i>is/are</i> + past participle) + sequence words.",
          "A description: definition → features → platforms and licence → installation." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "Write two sentences about an app you use:<br>1. a function (<i>It lets / allows …</i>)<br>2. a passive sentence about how it is installed or updated." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Finish or revise your description and upload it to Moodle (if set).",
            "Optional: PEU ICT Unit 39 (p. 88).",
            "Next: Week 4, number systems terminology." ] }
        ] },
        { t: "callout", tone: "teacher", title: "A good exit answer (lecturer's notes)", html: "<i>“Moodle lets students submit assignments and take quizzes online. It is installed on the university's servers, and updates are installed by the IT team.”</i>" }
      ]
    }
  ],

  quiz: [
    { q: "PageNest ___ users to record audio.",
      options: ["lets", "makes", "can", "allows"], answer: 3,
      why: "<i>allows users <b>to</b> record</i>. <i>lets</i> has no <i>to</i>: <i>lets users record</i>." },
    { q: "Which sentence is passive?",
      options: ["The installer copies the files.", "The files are copied to the drive.", "Copy the files.", "The user copied the files."], answer: 1,
      why: "Passive = <i>is / are</i> + past participle: <i>are copied</i>." },
    { q: "Minimum requirements are…",
      options: ["the lowest specification needed to run", "the best specification", "the price of the licence", "the number of users"], answer: 0,
      why: "Minimum = the lowest specification on which the software can run; recommended = the specification for good performance." },
    { q: "___ the licence is accepted, the files are copied.",
      options: ["Finally", "First of all", "Once", "Next"], answer: 2,
      why: "<i>Once</i> = after / when; it joins two clauses." },
    { q: "The app runs ___ Android and is compatible ___ iOS 17.",
      options: ["in / to", "on / with", "at / for", "on / to"], answer: 1,
      why: "<i>runs on</i> a platform; <i>compatible with</i>." },
    { q: "Basic version free; Pro costs JD 3 a month. This is a ___ model.",
      options: ["open-source", "freeware", "trial", "freemium"], answer: 3,
      why: "Freemium: the basic version is free; extra features cost money." },
    { q: "“It requires 8 GB of RAM.” What kind of information is this?",
      options: ["a function", "a feature", "a platform", "a requirement"], answer: 3,
      why: "A requirement is the hardware or software that the program needs." },
    { q: "A program needs: minimum 4 GB RAM, recommended 16 GB RAM. Omar's laptop has 8 GB. Which statement is correct?",
      options: ["He cannot run the program.", "He meets the minimum, but his RAM is below the recommended level.", "He meets the recommended requirements.", "His RAM is above the recommended level."], answer: 1,
      why: "8 GB is above the minimum (4 GB), so the program runs, but below the recommended 16 GB, so it may be slower with large projects." },
    { q: "“The program files ___ to the drive, and a shortcut is created.”",
      options: ["is copied", "copied", "are copied", "are copy"], answer: 2,
      why: "Plural subject (<i>files</i>) → <i>are</i> + past participle: <i>are copied</i>." },
    { q: "“It lets users ___ hundreds of photos at once.”",
      options: ["resize", "to resize", "resizing", "resized"], answer: 0,
      why: "<i>lets</i> + object + verb, with no <i>to</i>." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 37 <i>Defining and classifying</i> (p. 84); Unit 39 <i>Describing technical processes</i> (p. 88).",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Unit 14 <i>Word processing</i> (p. 68); Unit 15 <i>Spreadsheets and databases</i> (p. 73).",
    "Markel, M., &amp; Selber, S. A. (2025). <i>Technical Communication</i> (14th ed.). Macmillan Learning. Used: Ch. 20 <i>Writing Definitions, Descriptions, and Instructions</i>.",
    "Myers, T., &amp; Buchanan, J. (2025). <i>English for IT Communication</i>. Routledge. Used: Ch. 6 <i>User documents in SDLC</i>.",
    "Glendinning, E. H., &amp; McEwan, J. (2006). <i>Oxford English for Information Technology</i> (2nd ed.). Oxford University Press. Used: Unit 8 <i>Applications Programs</i>."
  ],
  refsNote: "PageNest, Lumen Photo and CodeCanvas are fictional; the installation diagram, product facts, system requirements, exercises and model answers are original teaching materials."
};
