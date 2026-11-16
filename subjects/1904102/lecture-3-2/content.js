window.LECTURE = {
  code: "3.2", week: 3,
  short: "Operating systems, applications and UI language",
  title: "Operating systems, applications, and user-interface language",
  intro: "Last lecture we classified software. Now look closely at the most important system software, the operating system, and at the language you read on screen: menus, buttons, messages and help pages.",
  words: ["Select Save", "dialog box", "Android", "Go to Settings > Privacy", "checkbox", "runs on", "Turn on Dark mode", "GUI"],
  outcomes: [
    "<b>Explain</b> the main functions of an operating system.",
    "<b>Distinguish</b> desktop, mobile, web and cross-platform applications.",
    "<b>Name</b> the elements of a graphical user interface (GUI).",
    "<b>Understand</b> UI instructions and system messages: <i>select, clear, enter, go to…</i>",
    "<b>Read</b> a help page and follow its instructions accurately."
  ],
  prev: { href: "../lecture-3-1/", label: "Lecture 3.1" },
  next: { href: "../lecture-3-3/", label: "Lecture 3.3" },

  scenes: [
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 3 min", title: "Your operating systems",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Tell your partner which operating systems you use (phone, laptop, lab PCs).",
          "Say one thing you like and one thing you dislike about one of them.",
          "Guess: which OS is used most in the world?" ],
          foot: "<b>Expected output:</b> two opinions and one guess for the class." },
        { t: "sub", html: "Useful language" },
        { t: "list", items: [
          "My phone runs (on) Android / iOS.",
          "My laptop has Windows 11 / macOS / Linux.",
          "I like it because it's fast / easy to use / customizable.",
          "It's annoying when it updates / restarts / …" ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "<i>runs on</i>: the OS runs on a device / the device runs Android. Spelling: <i>customizable</i> (AmE) / <i>customisable</i> (BrE). Most students guess Windows — check your guess in the next scene." }
      ]
    },
    {
      nav: "Which OS do people use?", kicker: "Real data", title: "Which operating systems do people use?",
      blocks: [
        { t: "stats", cols: 4, items: [
          { big: "42.5%", count: { to: 42.5, dec: 1, suffix: "%" }, html: "<b>Android:</b> mobile OS by Google", src: "StatCounter, Sept 2026" },
          { big: "29.0%", count: { to: 29.0, dec: 1, suffix: "%" }, html: "<b>Windows:</b> desktop OS by Microsoft", src: "StatCounter, Sept 2026" },
          { big: "19.5%", count: { to: 19.5, dec: 1, suffix: "%" }, html: "<b>iOS:</b> Apple's OS for the iPhone", src: "StatCounter, Sept 2026" },
          { big: "6.4%", count: { to: 6.4, dec: 1, suffix: "%" }, html: "<b>macOS:</b> Apple's desktop OS", src: "StatCounter, Sept 2026" }
        ] },
        { t: "list", items: [
          "Worldwide share of all platforms (phones, tablets, computers). Linux desktop: 1.7%.",
          "The figures measure page views on websites, not the number of devices sold.",
          "Most students use two operating systems every day: one mobile, one desktop." ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "<b>share</b> is a percentage of use, not of sales.",
          "Why is Android first? Most smartphones run Android, and phones are used more than computers for web browsing.",
          "Language: <i>Android has a 42.5% share</i> · <i>Android accounts for 42.5% of …</i> · <i>Windows is in second place</i>.",
          "The figures were checked on 21 October 2026 and change every month. StatCounter lists “OS X” (4.05%) and “macOS” (2.32%) separately; together they make the 6.4% shown." ] }
      ]
    },
    {
      nav: "What an OS does", kicker: "Six functions", title: "What does an operating system do?",
      blocks: [
        { t: "cards", cols: 3, items: [
          { icon: "🧠", title: "Manages the CPU and memory", html: "It decides which program uses the processor and RAM, and when. This allows multitasking." },
          { icon: "📁", title: "Manages files and storage", html: "It creates, saves, finds, copies and deletes files and folders." },
          { icon: "🖨️", title: "Controls devices", html: "It uses drivers to communicate with printers, cameras, keyboards and screens." },
          { icon: "🪟", title: "Provides the user interface", html: "A GUI (windows, icons, menus) or a command line where users type commands." },
          { icon: "▶️", title: "Runs applications", html: "It loads programs into memory and starts them; apps request resources from the OS." },
          { icon: "🛡️", title: "Protects the system", html: "User accounts, passwords, permissions and security updates." }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "<b>multitasking</b> = running several programs at the same time.",
          "<b>permission</b> = the right to do something (e.g. an app's permission to use the camera).",
          "<b>Command line:</b> Terminal (macOS, Linux) and PowerShell or Command Prompt (Windows) are command-line interfaces (CLI)." ] },
        { t: "pick", items: [
          { n: "?", q: "When you print a document from Word, which part of the system talks to the printer?", options: ["Word itself", "The OS, through the printer driver", "The firmware"], answer: 1, why: "The OS controls devices: it uses the printer driver to communicate with the printer." }
        ] }
      ]
    },
    {
      nav: "OS and applications", kicker: "Platforms and app types", title: "Operating systems and applications",
      blocks: [
        { t: "cards", cols: 2, items: [
          { icon: "💻", title: "Platforms", tone: "blue", list: [
            "<b>Desktop OS:</b> Windows · macOS · Linux (e.g. Ubuntu)",
            "<b>Mobile OS:</b> Android · iOS",
            "The app <b>runs on</b> Windows and macOS.",
            "It is <b>compatible with</b> iOS 17 or later.",
            "It is <b>installed on</b> the lab PCs.",
            "the latest version · a 64-bit version" ] },
          { icon: "📱", title: "Types of application", tone: "mint", list: [
            "<b>desktop app:</b> installed on a computer",
            "<b>mobile app:</b> downloaded from an app store",
            "<b>web app:</b> runs in a browser (e.g. Moodle)",
            "<b>native app:</b> built for one platform",
            "<b>cross-platform app:</b> works on several platforms" ] }
        ] },
        { t: "callout", tone: "info", html: "<b>GUI</b> (graphical user interface): users select icons and menus · <b>CLI</b> (command-line interface): users type commands. <b>WIMP</b> = windows, icons, menus, pointer." },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "Prepositions: runs <b>on</b> (a platform) · compatible <b>with</b> · installed <b>on</b> · available <b>for</b> (<i>available for Android and iOS</i>) · downloaded <b>from</b>.",
          "Pronunciation: GUI is often said /ˈɡuːi/ (“gooey”); CLI is spelled out: C-L-I." ] },
        { t: "pick", items: [
          { q: "Is Microsoft Teams a cross-platform app?", options: ["Yes", "No"], answer: 0, why: "Yes: it works on Windows, macOS, Android, iOS and the web." },
          { q: "Is Moodle a web app or a native app?", options: ["A web app", "A native app"], answer: 0, why: "A web app: it runs in a browser. (There is also a Moodle mobile app.)" }
        ] }
      ]
    },
    {
      nav: "Parts of a GUI", kicker: "Name what you see", title: "Parts of a graphical user interface",
      blocks: [
        { t: "p", html: "A simplified word processor with a Print dialog box. <b>Tap a name</b> (or a part of the window) to find it." },
        { t: "gui", items: [
          { k: "title", title: "1 · title bar", html: "shows the file and app name; it has the minimize (–), maximize (□) and close (×) buttons" },
          { k: "menu", title: "2 · menu bar", html: "the row of menus: File, Edit, View…" },
          { k: "tool", title: "3 · toolbar", html: "a row of buttons for common commands" },
          { k: "dialog", title: "4 · dialog box", html: "a small window that asks the user for information or a decision" },
          { k: "drop", title: "5 · drop-down list", html: "shows one option; select the arrow to see the others" },
          { k: "radio", title: "6 · radio buttons", html: "choose <b>one</b> option only" },
          { k: "text", title: "7 · text box", html: "you enter text or a value (here, the pages to print)" },
          { k: "check", title: "8 · checkbox", html: "turn an option on or off; you can select several" },
          { k: "btn", title: "9 · button", html: "select it to carry out an action: Print, Cancel" },
          { k: "scroll", title: "10 · scroll bar", html: "moves the document up and down" },
          { k: "status", title: "11 · status bar", html: "information about the document (page, word count, language)" }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "Spelling: Microsoft writes <i>checkbox</i> (one word) and <i>dialog box</i> (US spelling of <i>dialogue</i>). The definitions of the title bar, dialog box, drop-down list, radio buttons, checkbox, text box and status bar above come from the lecturer's notes." }
      ]
    },
    {
      nav: "Verbs for instructions", kicker: "Language focus", title: "Verbs for instructions on screen",
      blocks: [
        { t: "table", head: ["Verb", "Use with", "Example"], rows: [
          ["select", "buttons, menu items, checkboxes, links", "Select <b>Save</b>."],
          ["clear", "a checkbox (remove the tick)", "Clear the <b>Remember me</b> checkbox."],
          ["enter", "a value in a box", "Enter your student ID in the <b>Username</b> box."],
          ["open / close", "apps, files, folders, windows, dialog boxes", "Open File Explorer. Close the dialog box."],
          ["go to", "a menu, tab, page or website", "Go to <b>Settings</b> &gt; <b>Privacy</b>."],
          ["choose", "an option the user prefers", "Choose the theme that you want."],
          ["turn on / off", "a toggle switch", "Turn on <b>Dark mode</b>."],
          ["drag", "move an item with a mouse or finger", "Drag the file to the <b>Documents</b> folder."]
        ] },
        { t: "callout", tone: "tip", title: "How to read them", list: [
          "<b>Imperative:</b> base verb, no subject: <i>Select Save.</i>",
          "<b>&gt;</b> = then select the next item.",
          "Labels in <b>bold</b> match the words on screen.",
          "Guides say <i>select</i>, not <i>click on</i>: it works for mouse, touch and keyboard." ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "This follows the Microsoft Writing Style Guide (“Describing interactions with UI”). You will still see <i>click</i> and <i>tap</i> in many help pages; understand them, but use <i>select</i> when you write." }
      ]
    },
    {
      nav: "System messages", kicker: "Pairs · 4 min", title: "Reading system messages",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Read each message.",
          "Decide its type: <b>information · warning · error · confirmation · permission request</b>.",
          "Say what the user should do." ],
          foot: "<b>Expected output:</b> a type and an action for each message." },
        { t: "reveal", style: "msg", cta: "Type + action", items: [
          { q: "Updates are ready. Your device will restart at 11:30 p.m. Save your work before then.", a: "<b>Information</b> (or warning): save your work before 11:30 p.m., or restart earlier / reschedule." },
          { q: "Low disk space. You have less than 1 GB free on drive C:. Delete files you don't need.", a: "<b>Warning:</b> delete or move files (e.g. to cloud storage or an external drive)." },
          { q: "This file can't be opened. The file format is not supported.", a: "<b>Error:</b> open the file with another program, or convert it to a supported format." },
          { q: "Permanently delete 3 items? This action can't be undone. [Delete] [Cancel]", a: "<b>Confirmation:</b> select Delete only if you are sure; otherwise select Cancel. <i>can't be undone</i> = you cannot reverse it." },
          { q: "Your password was changed successfully.", a: "<b>Information:</b> no action needed." },
          { q: "StudyPlanner wants to use your camera. [Allow] [Don't allow]", a: "<b>Permission request:</b> select Allow only if the app needs the camera (e.g. to scan documents)." }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "Useful language: <i>can't be undone, not supported, permanently, successfully</i>. Notice the short, formal style: many messages have no subject (<i>Delete files you don't need</i>). Reasonable variations in your answers are accepted." }
      ]
    },
    {
      nav: "Reading: a help page", kicker: "Reading · Individual · 7 min", title: "Reading: a help page",
      blocks: [
        { t: "reading", label: "Help page for Nimbus OS, a fictional operating system (original) · about 160 words", paras: [
          "<b>Control your notifications</b>",
          "Notifications tell you about new messages, calendar events and system updates. They appear in the bottom-right corner of the screen for five seconds and are then saved in the Notification Centre. If you receive too many, you can change your settings.",
          "<b>To turn off notifications for one app</b><br>1. Open <b>Settings</b> and go to <b>System &gt; Notifications</b>.<br>2. Scroll down to the list of apps.<br>3. Turn off the toggle next to the app name.",
          "<b>To use Focus mode</b><br>Focus mode hides notifications for a period of time, for example during a lecture. Alarms and calls from your priority contacts still appear.<br>1. Select the <b>Notification Centre</b> icon on the taskbar.<br>2. Select <b>Focus</b>, and then choose <b>30 minutes</b>, <b>1 hour</b> or <b>Until I turn it off</b>.<br>3. To end Focus mode early, select <b>End session</b>.",
          "<b>Note:</b> Security software can still show critical alerts in Focus mode. You cannot turn off these alerts. Notifications are deleted automatically after seven days."
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "A help page usually has a short heading, a one-sentence explanation, numbered steps and a note. Skim the headings first: what two tasks does this page explain? Vocabulary: <b>toggle</b> = an on/off switch; <b>taskbar</b> = the bar at the bottom of the screen with app icons; <b>priority</b> = more important." },
        { t: "sub", html: "A. Scan for the answers" },
        { t: "reveal", items: [
          { q: "Where do notifications appear first? For how long?", a: "In the bottom-right corner of the screen, for five seconds." },
          { q: "What is the path to turn off notifications for one app?", a: "Settings &gt; System &gt; Notifications (then turn off the toggle next to the app name)." },
          { q: "Name two things that still appear in Focus mode.", a: "Any two of: alarms, calls from priority contacts, critical alerts from security software." },
          { q: "How can you stop Focus mode early?", a: "Select <b>End session</b>." },
          { q: "How long are notifications kept?", a: "Seven days." }
        ] },
        { t: "sub", html: "B. True or false?" },
        { t: "pick", items: [
          { q: "You can turn off critical security alerts.", options: ["True", "False"], answer: 1, why: "<b>False:</b> <i>You cannot turn off these alerts.</i>" },
          { q: "The instructions use the imperative.", options: ["True", "False"], answer: 0, why: "<b>True:</b> <i>Open, Scroll, Turn off, Select…</i>" }
        ] }
      ]
    },
    {
      nav: "Complete the instructions", kicker: "Guided practice · Pairs · 3 min", title: "Practice: complete the instructions",
      blocks: [
        { t: "p", html: "Complete each instruction with a verb from the box. Use each verb once." },
        { t: "chips", items: ["select", "clear", "enter", "open", "close", "go to", "turn on", "drag"] },
        { t: "type", placeholder: "Verb from the box", items: [
          { q: "________ your password in the Password box.", answers: ["enter"], why: "<b>Enter</b>: a value in a box." },
          { q: "________ the Settings app.", answers: ["open"], why: "<b>Open</b> the Settings app." },
          { q: "________ System &gt; Display.", answers: ["go to"], why: "<b>Go to</b> System &gt; Display." },
          { q: "________ Dark mode to make the screen darker.", answers: ["turn on"], why: "<b>Turn on</b> Dark mode (a toggle)." },
          { q: "________ the Show hidden files checkbox to hide these files.", answers: ["clear"], why: "<b>Clear</b> the checkbox: the user wants to hide the files, so the tick must be removed." },
          { q: "________ the file to the Documents folder.", answers: ["drag"], why: "<b>Drag</b> the file to the folder." },
          { q: "________ Save to keep your changes.", answers: ["select"], why: "<b>Select</b> Save." },
          { q: "________ the dialog box when you finish.", answers: ["close"], why: "<b>Close</b> the dialog box." }
        ] }
      ]
    },
    {
      extra: true, nav: "Talk your partner through it", kicker: "Speaking · Pairs · 6 min", title: "Speaking: talk your partner through it",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "A chooses a task and explains it in 4–6 steps.",
          "Use UI verbs and the names of interface elements.",
          "B follows on a phone or repeats the steps. Then swap." ],
          foot: "<b>Expected output:</b> two sets of spoken instructions, one each." },
        { t: "chips", items: ["turn on dark mode", "turn off notifications for one app", "uninstall an app", "connect to a Wi-Fi network", "change the language", "change the screen brightness"] },
        { t: "callout", tone: "teacher", title: "Model (lecturer's notes)", html: "<i>“First, open Settings. Then go to Display. Turn on the Dark mode toggle. If you want it every night, select Schedule and choose Sunset to sunrise.”</i><br>Steps differ between Android, iOS and Windows; any accurate path is accepted. Use sequence words: <i>first, then, next</i>." }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "The OS manages the CPU, memory, files and devices, provides the interface and runs apps.",
          "Apps: desktop · mobile · web · native · cross-platform; <i>runs on, compatible with</i>.",
          "GUI elements: title bar, menu bar, toolbar, dialog box, checkbox, radio button, text box…",
          "UI verbs: <i>select, clear, enter, go to, turn on/off, drag</i>; &gt; = next step.",
          "Help pages: heading → explanation → numbered steps → note." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "Read: <i>Go to Settings &gt; Apps, select StudyPlanner, and then clear the Run at startup checkbox.</i><br>What will happen? Write one sentence." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Find one help page for an app you use. Note five UI verbs.",
            "Optional: PEU ICT Unit 11 (p. 32); Infotech Unit 13 (p. 63).",
            "Next: 3.3 Describing software functions, installation, and use." ] }
        ] },
        { t: "reveal", cta: "Show answer", items: [
          { n: "✓", q: "Exit question: the lecturer's answer", a: "StudyPlanner will not start automatically when the computer starts (the user stops it running at startup)." }
        ] }
      ]
    }
  ],

  quiz: [
    { q: "A small window that asks the user for a decision is a ___ .",
      options: ["status bar", "toolbar", "dialog box", "title bar"], answer: 2,
      why: "A dialog box is a small window that asks the user for information or a decision." },
    { q: "___ the <b>Remember me</b> checkbox to remove the tick.",
      options: ["Clear", "Close", "Leave", "Enter"], answer: 0,
      why: "We <i>clear</i> a checkbox to remove the tick (and <i>select</i> it to add one)." },
    { q: "In <i>Go to Settings &gt; Privacy</i>, the symbol &gt; means…",
      options: ["greater than", "then select the next item", "close the window", "go back"], answer: 1,
      why: "In instructions, &gt; shows the path: then select the next item." },
    { q: "Which is a function of an operating system?",
      options: ["editing photos", "writing essays", "sending invoices", "managing memory and files"], answer: 3,
      why: "The OS manages the CPU, memory, files and devices. The others are jobs for applications." },
    { q: "A ___ app runs inside a web browser.",
      options: ["web", "native", "mobile", "desktop"], answer: 0,
      why: "A web app runs in a browser (e.g. Moodle)." },
    { q: "“This app isn't compatible with your device.” This means the app…",
      options: ["is not installed yet", "needs the internet", "cannot run on your device", "is free"], answer: 2,
      why: "<i>compatible with</i> = able to work with. Not compatible = it cannot run on your device." },
    { q: "In a dialog box, which element lets you choose <b>only one</b> option from a group?",
      options: ["checkboxes", "radio buttons", "a text box", "a scroll bar"], answer: 1,
      why: "Radio buttons: choose one option only. With checkboxes you can select several." },
    { q: "“Permanently delete 3 items? This action can't be undone. [Delete] [Cancel]” What type of message is this?",
      options: ["information", "error", "confirmation", "permission request"], answer: 2,
      why: "A confirmation asks you to confirm an action. Select Delete only if you are sure: it cannot be reversed." },
    { q: "Why do modern guides say <i>select</i> instead of <i>click on</i>?",
      options: ["<i>select</i> is shorter", "<i>select</i> works for mouse, touch and keyboard", "<i>click</i> is incorrect English", "<i>select</i> is only for phones"], answer: 1,
      why: "<i>select</i> is a generic verb that works with any input method. You will still see <i>click</i> and <i>tap</i>, and should understand them." },
    { q: "“Go to Settings &gt; Apps, select StudyPlanner, and then clear the <b>Run at startup</b> checkbox.” What will happen?",
      options: ["StudyPlanner will be uninstalled.", "StudyPlanner will start every time the computer starts.", "StudyPlanner will not start automatically when the computer starts.", "StudyPlanner will be updated."], answer: 2,
      why: "Clearing the checkbox removes the tick, so the option is turned off: the app no longer runs at startup." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 11 <i>Operating systems and the GUI</i> (p. 32).",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Unit 13 <i>The operating system (OS)</i> (p. 63).",
    "Glendinning, E. H., &amp; McEwan, J. (2006). <i>Oxford English for Information Technology</i> (2nd ed.). Oxford University Press. Used: Unit 6 <i>Operating Systems</i>; Unit 7 <i>Graphical User Interfaces</i>.",
    "Myers, T., &amp; Buchanan, J. (2025). <i>English for IT Communication</i>. Routledge. Used: Ch. 6 <i>User documents in SDLC</i>.",
    "StatCounter Global Stats. (2026). <i>Operating system market share worldwide, September 2026</i>. Supplementary.",
    "Microsoft. (n.d.). <i>Describing interactions with UI</i>. Microsoft Writing Style Guide. Supplementary."
  ],
  refsNote: "The interface drawing, system messages, help page (Nimbus OS is fictional), exercises and answers are original teaching materials."
};
