window.LECTURE = {
  code: "2.2", week: 2, guide: true,
  short: "Describing components and their functions",
  title: "Describing computer components and their functions",
  intro: "You know the names of the parts. Now say what each one does, define it in one sentence, describe where it is, and write a clear technical description.",
  words: ["is used to…", "processes", "a device that…", "is mounted on", "stores", "allows users to…", "supplies", "is connected to"],
  outcomes: [
    "<b>Use</b> five sentence patterns to describe the function of a component.",
    "<b>Choose</b> accurate verbs for functions: <i>process, store, display, supply, connect…</i>",
    "<b>Define</b> a component with a relative clause: <i>An SSD is a storage device that…</i>",
    "<b>Describe</b> where a component is and how it is connected.",
    "<b>Write</b> a structured technical description (90–120 words) and present it orally."
  ],
  prev: { href: "../lecture-2-1/", label: "Lecture 2.1" },
  next: { href: "../lecture-2-3/", label: "Lecture 2.3" },

  scenes: [
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 3 min", title: "Explain it to a non-specialist",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Choose one internal component: <b>CPU, RAM, NVMe SSD, GPU</b> or <b>PSU</b>.",
          "Explain what it does in two sentences, for someone who is not an IT student.",
          "Your partner asks one follow-up question to check the explanation." ],
          foot: "<b>Expected output:</b> a two-sentence explanation + one question from your partner." },
        { t: "sub", html: "Think about" },
        { t: "list", items: [
          "Which words will a non-specialist <b>not</b> understand?",
          "Can you use a comparison? (<i>RAM is like a desk…</i>)",
          "Does your explanation say what it <b>does</b>, not only what it <b>is</b>?" ] }
      ]
    },
    {
      nav: "Five function patterns", kicker: "Language focus", title: "Five patterns for describing function",
      blocks: [
        { t: "table", head: ["Pattern", "Example"], rows: [
          ["X + verb (present simple)", "The CPU <b>processes</b> instructions."],
          ["X is used to + verb", "A scanner <b>is used to copy</b> documents."],
          ["X is used for + verb-ing", "A scanner <b>is used for copying</b> documents."],
          ["The function of X is to + verb", "<b>The function of</b> RAM <b>is to hold</b> data temporarily."],
          ["X allows / enables users to + verb", "A webcam <b>allows users to make</b> video calls."]
        ] },
        { t: "callout", tone: "warn", icon: "🧠", title: "Grammar check", list: [
          "Use the <b>present simple</b>: it describes what a part always does.",
          "Singular subject → verb + <i>-s</i>: <i>The fan cool<b>s</b> the CPU.</i>",
          "<i>used <b>to</b></i> + verb · <i>used <b>for</b></i> + -ing",
          "Not the same as <i>I used to play football</i> (a past habit)." ] },
        { t: "sub", html: "Try it" },
        { t: "pick", items: [
          { q: "A projector is used ___ images on a wall or screen.", options: ["to display", "to displays", "to displaying"], answer: 0, why: "<i>is used to</i> + verb (or <i>is used for displaying</i>)." },
          { q: "A microphone is used for ___ sound.", options: ["record", "to record", "recording"], answer: 2, why: "<i>is used for</i> + <b>-ing</b>." },
          { q: "The function of the fan is ___ the CPU.", options: ["cools", "to cool", "cooling for"], answer: 1, why: "<i>The function of X is to</i> + verb." }
        ] }
      ]
    },
    {
      nav: "Verbs for functions", kicker: "Vocabulary", title: "Verbs for functions",
      blocks: [
        { t: "table", head: ["Verb", "Typical component", "Example"], rows: [
          ["process", "CPU", "The CPU processes data and instructions."],
          ["store", "SSD, hard disk drive", "An SSD stores files permanently."],
          ["hold", "RAM", "RAM holds data while programs are running."],
          ["display", "monitor", "The monitor displays text and images."],
          ["connect", "motherboard, cable", "The motherboard connects all the components."],
          ["supply", "power supply unit", "The PSU supplies power to the components."],
          ["convert", "power supply unit", "The PSU converts AC from the wall socket into DC."],
          ["cool", "[[fan, heat sink::<b>Heat sink:</b> absorbs heat from the processor. <b>Fan:</b> dissipates heat (<span lang='ar' dir='rtl'>تبديد</span>), causing its intensity to gradually diminish.]]", "The fan cools the CPU."],
          ["transfer", "USB cable, port", "A USB cable transfers data between devices."]
        ] }
      ]
    },
    {
      nav: "Defining a component", kicker: "The definition formula", title: "Defining a component",
      blocks: [
        { t: "builder", key: [["A/An + term", "root"], ["is a/an + class", "prefix"], ["that / which + function", "suffix"]], items: [
          { parts: [["An SSD", "root"], ["is a storage device", "prefix"], ["that uses flash memory.", "suffix"]] },
          { parts: [["A monitor", "root"], ["is an output device", "prefix"], ["that displays images.", "suffix"]] },
          { parts: [["The motherboard", "root"], ["is a circuit board", "prefix"], ["which connects all the parts.", "suffix"]] }
        ] },
        { t: "callout", tone: "info", icon: "🧪", title: "The definition formula", html: "<b>A/An + term</b> + <b>is a/an + class</b> + <b>that / which + function</b>" },
        { t: "sub", html: "Class words (general nouns)" },
        { t: "chips", items: ["an input device / an output device", "a storage device", "a component", "a circuit board", "a processor", "a peripheral"] },
        { t: "p", html: "<small><i>Sources: PEU ICT Unit 37 “Defining and classifying” (p. 84); Infotech Unit 3, language work: defining relative clauses.</i></small>" }
      ]
    },
    {
      nav: "Find the error", kicker: "Accuracy check · Pairs · 3 min", title: "Accuracy check: find and correct the error",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Each sentence has one error.",
          "Find it and correct it with your partner.",
          "Name the rule: verb form, agreement, preposition…" ],
          foot: "<b>Expected output:</b> six corrected sentences + the rule for each. Correct each one first, then tap to compare." },
        { t: "reveal", cta: "Show correction", items: [
          { q: "<span class='bad' style='text-decoration:none'>A printer is a device that it prints documents.</span>", a: "<b>A printer is a device that prints documents.</b> Rule: the pronoun <i>it</i> is [[redundant::Arabic: <span lang='ar' dir='rtl'>زائد عن الحاجة</span>]]; <i>that</i> already refers to the printer." },
          { q: "<span class='bad' style='text-decoration:none'>The CPU the main processor of the computer.</span>", a: "<b>The CPU is the main processor of the computer.</b> Rule: every sentence needs a verb (here, <i>is</i>)." },
          { q: "<span class='bad' style='text-decoration:none'>The keyboard allow users to enter text.</span>", a: "<b>The keyboard allows users to enter text.</b> Rule: agreement — singular subject → verb + <i>-s</i>." },
          { q: "<span class='bad' style='text-decoration:none'>A webcam is used for make video calls.</span>", a: "<b>A webcam is used for making video calls.</b> (Also correct: <i>is used to make</i>.) Rule: <i>used for</i> + -ing." },
          { q: "<span class='bad' style='text-decoration:none'>RAM is store data while programs are running.</span>", a: "<b>RAM stores data while programs are running.</b> (Also correct: <i>RAM is used to store data…</i>) Rule: verb form — present simple, no <i>is</i> before the verb." },
          { q: "<span class='bad' style='text-decoration:none'>The SSD connected to the motherboard.</span>", a: "<b>The SSD is connected to the motherboard.</b> Rule: passive = <i>be</i> + past participle." }
        ] },
        { t: "p", html: "<small><i>These corrections match the ones given in the Quiz 1 study guide.</i></small>" }
      ]
    },
    {
      nav: "Where is it?", kicker: "Location and connection", title: "Inside the system unit: where is it?",
      blocks: [
        { t: "unit", items: [
          { k: "cpu", title: "CPU + cooler", html: "The CPU <b>is mounted on</b> the motherboard." },
          { k: "ram", title: "RAM slots", html: "The RAM modules <b>are inserted into</b> slots next to the CPU." },
          { k: "ssd", title: "M.2 SSD", html: "The SSD <b>is located</b> below the CPU." },
          { k: "gpu", title: "Graphics card (GPU)", html: "The graphics card <b>is connected to</b> the motherboard." },
          { k: "psu", title: "Power supply unit (PSU)", html: "The power supply unit is <b>at the top of</b> the case." },
          { k: "mb", title: "Motherboard", html: "The motherboard connects all the components." },
          { k: "fan", title: "Fan", html: "The fan cools the CPU." },
          { k: "ports", title: "Ports", html: "They connect peripherals (USB, HDMI, audio)." }
        ] },
        { t: "callout", tone: "info", title: "Passive", html: "<b>be + past participle</b>: <i>is connected, are inserted</i>." }
      ]
    },
    {
      nav: "Model description", kicker: "Reading · Individual · 5 min", title: "Reading: a model technical description",
      blocks: [
        { t: "reading", label: "Model description (original, written for this course)", paras: [
          "<span class='pn'>1</span>An NVMe SSD (solid-state drive) is a storage device that uses flash memory to store data permanently. It connects to the computer through the PCIe interface, which makes it much faster than older SATA drives.",
          "<span class='pn'>2</span>A typical M.2 NVMe SSD is a small, thin circuit board, about 22 mm wide and 80 mm long. It has no moving parts, so it is silent and more resistant to shock than a hard disk drive. Some models have a metal heat sink on top to keep them cool.",
          "<span class='pn'>3</span>It is inserted into an M.2 slot on the motherboard and held in place by a small screw.",
          "<span class='pn'>4</span>Its main function is to store the operating system, programs and user files. Because it can read and write data several times faster than a SATA SSD, the computer starts quickly and large files open almost immediately."
        ] },
        { t: "sub", html: "A. What is the job of each paragraph?" },
        { t: "pick", items: [
          { n: "[1]", q: "Paragraph 1", options: ["Function: what does it do?", "Definition: what is it?", "Location: where is it?", "Features: what does it look like?"], answer: 1, why: "It defines the term: <i>An NVMe SSD is a storage device that…</i>" },
          { n: "[2]", q: "Paragraph 2", options: ["Function: what does it do?", "Definition: what is it?", "Location: where is it?", "Features: what does it look like?"], answer: 3, why: "It describes size, shape and features: small, thin, no moving parts, a heat sink." },
          { n: "[3]", q: "Paragraph 3", options: ["Function: what does it do?", "Definition: what is it?", "Location: where is it?", "Features: what does it look like?"], answer: 2, why: "It says where the SSD is: in an M.2 slot on the motherboard." },
          { n: "[4]", q: "Paragraph 4", options: ["Function: what does it do?", "Definition: what is it?", "Location: where is it?", "Features: what does it look like?"], answer: 0, why: "<i>Its main function is to store…</i>" }
        ] },
        { t: "sub", html: "B. Language and content" },
        { t: "reveal", items: [
          { q: "Find two passive verbs.", a: "<i>is inserted</i> and <i>(is) held</i> — both in paragraph 3: <i>It <b>is inserted</b> into an M.2 slot … and <b>held</b> in place by a small screw.</i>" },
          { q: "Find a word that means <i>forever, not temporary</i>.", a: "<b>permanently</b> (paragraph 1: <i>to store data permanently</i>)." },
          { q: "Give two reasons why an NVMe SSD is fast or reliable.", a: "<b>Fast:</b> it connects through the PCIe interface and reads and writes data several times faster than a SATA SSD. <b>Reliable:</b> it has no moving parts, so it is more resistant to shock than a hard disk drive." }
        ] },
        { t: "p", html: "<small><i>These answers match the ones given in the Quiz 1 study guide.</i></small>" }
      ]
    },
    {
      nav: "Complete the descriptions", kicker: "Guided practice · Pairs · 4 min", title: "Practice: complete the descriptions",
      blocks: [
        { t: "p", html: "Write the correct form of the word in brackets, or choose the correct word. Check with your partner: is the verb correct?" },
        { t: "type", placeholder: "Correct form", items: [
          { q: "The power supply unit ________ electricity to all the components. <i>(supply)</i>", answers: ["supplies"], why: "<b>supplies</b>: singular subject; <i>y → ies</i>." },
          { q: "A graphics card is used ________ images and video. <i>(process)</i>", answers: ["to process", "for processing"], why: "<b>to process</b> (also correct: <i>for processing</i>)." },
          { q: "The function of the fan is ________ the CPU. <i>(cool)</i>", answers: ["to cool"], why: "<b>to cool</b>: <i>the function of X is to</i> + verb." },
          { q: "A microphone allows users ________ their voice. <i>(record)</i>", answers: ["to record"], why: "<b>to record</b>: <i>allows users to</i> + verb." }
        ] },
        { t: "pick", items: [
          { n: 5, q: "RAM is a type of memory ________ holds data temporarily.", options: ["that", "who", "where"], answer: 0, why: "<b>that</b> (or <i>which</i>); <i>who</i> is for people." },
          { n: 6, q: "The RAM modules are inserted ________ slots on the motherboard.", options: ["into", "at", "from"], answer: 0, why: "<b>into</b>: movement inside a slot." },
          { n: 7, q: "The SSD ________ to the motherboard. <i>(connect, passive)</i>", options: ["connects", "is connected", "connecting"], answer: 1, why: "<b>is connected</b>: passive = <i>be</i> + past participle." }
        ] }
      ]
    },
    {
      nav: "Writing task", kicker: "Writing task · Individual · 8 min", title: "Writing task: describe a component",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Choose: <b>CPU cooler, graphics card, power supply unit, DDR5 RAM module</b> or <b>webcam</b>.",
          "Write 90–120 words: <b>definition → features → location → function</b>.",
          "Use three function patterns and one passive." ],
          foot: "<b>Expected output:</b> a 90–120-word description." },
        { t: "cards", cols: 2, items: [
          { icon: "🏷️", title: "Class words", tone: "blue", html: "input device · output device · component · circuit board · expansion card" },
          { icon: "⚙️", title: "Verbs", tone: "mint", html: "process · supply · display · capture · convert · cool · [[dissipate (heat)::What <b>fans</b> do: they dissipate heat.]] · render" },
          { icon: "📍", title: "Location", tone: "sun", html: "is mounted on · is inserted into · is connected to · is built into · is attached to" },
          { icon: "✨", title: "Features", tone: "rose", html: "compact · rectangular · lightweight · fan-cooled · external · internal · removable" }
        ] },
        { t: "callout", tone: "teacher", title: "Lecturer's note on this slide", html: "Because of the time limit, students do this task <b>individually as homework</b>. One student is selected at random to present it in class in the coming lecture." }
      ]
    },
    {
      extra: true, nav: "Peer check", kicker: "Pairs · 3 min", title: "Peer check and read aloud",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Swap descriptions with a partner.",
          "Check the description with the checklist. Write one short comment.",
          "Read your own description aloud to your partner." ],
          foot: "<b>Expected output:</b> one comment for your partner." },
        { t: "callout", tone: "info", icon: "☑️", title: "Checklist", list: [
          "It starts with a definition: <i>A/An … is a/an … that …</i>",
          "It is 90–120 words.",
          "It describes features and location (with a passive).",
          "It uses at least three function patterns.",
          "Every sentence has a subject and a verb.",
          "Verbs agree with singular subjects (<i>-s</i>)." ] }
      ]
    },
    {
      nav: "Guess the component", kicker: "Speaking · Pairs · 3 min", title: "Speaking: guess the component",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "A chooses a component but does not say its name.",
          "A describes it in 2–3 sentences: class, location, function.",
          "B guesses. Then swap roles.",
          "Useful language: <i>It's a device that… / It's used to… / It's connected to…</i>" ],
          foot: "<b>Expected output:</b> at least 3 descriptions each." },
        { t: "chips", items: ["projector", "speakers", "scanner", "touchpad", "motherboard", "SSD", "cache", "GPU", "fan", "microphone", "printer", "USB flash drive"] },
        { t: "callout", tone: "teacher", title: "Lecturer's note on this slide", html: "Because of the time limit, students do this <b>individually as homework</b>. One student is selected at random to present it in class in the coming lecture." }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "Function patterns: <i>X processes… · is used to… · is used for -ing · the function of X is to… · allows users to…</i>",
          "Definition: <i>A/An <b>term</b> is a/an <b>class</b> that <b>function</b>.</i>",
          "Location and connection: passive: <i>is mounted on, is inserted into, is connected to</i>.",
          "Structure a description: <b>definition → features → location → function</b> in 90–120 words." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "Write two sentences about a component:<br>1. a definition (<i>A/An … is a/an … that …</i>)<br>2. its function (<i>It is used to …</i>)." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Revise your 90–120-word description and upload it to Moodle (if set).",
            "Optional: PEU ICT Unit 37; Infotech Units 2–3.",
            "Next: 2.3 Reading specifications and comparing devices." ] }
        ] }
      ]
    }
  ],

  quiz: [
    { q: "Choose the correct sentence.",
      options: ["A printer is a device that it prints documents.", "A printer is a device that prints documents.", "A printer a device that prints documents.", "A printer is a device prints documents."], answer: 1,
      why: "No extra <i>it</i> after <i>that</i>; the sentence needs <i>is</i> and the relative pronoun <i>that</i>." },
    { q: "A webcam is used for ___ video calls.",
      options: ["make", "making", "to make", "made"], answer: 1,
      why: "<i>used for</i> + -ing." },
    { q: "The power supply unit ___ electricity to the components.",
      options: ["supplies", "displays", "stores", "prints"], answer: 0,
      why: "The PSU <i>supplies</i> power to the components." },
    { q: "The RAM modules are inserted ___ slots on the motherboard.",
      options: ["on", "into", "at", "from"], answer: 1,
      why: "<i>into</i>: movement inside a slot." },
    { q: "Which sentence describes a function?",
      options: ["The SSD is 80 mm long.", "The SSD stores files permanently.", "The SSD is on the motherboard.", "The SSD is small and flat."], answer: 1,
      why: "<i>stores files permanently</i> says what it does. The others describe features or location." },
    { q: "“The function of RAM is ______ data temporarily.”",
      options: ["hold", "holds", "to hold", "holding for"], answer: 2,
      why: "<i>The function of X is to</i> + verb." },
    { q: "Which sentence is about a past habit, <b>not</b> about the function of a device?",
      options: ["A scanner is used to copy documents.", "I used to play football.", "A webcam is used for making video calls.", "The function of the fan is to cool the CPU."], answer: 1,
      why: "<i>I used to play football</i> describes a past habit. <i>is used to</i> + verb describes a function." },
    { q: "Which sentence follows the definition formula (term + class + function)?",
      options: ["An SSD is a storage device that uses flash memory.", "An SSD is very fast and has no moving parts.", "An SSD is inserted into an M.2 slot.", "SSD is when you store files."], answer: 0,
      why: "<i>An SSD</i> (term) <i>is a storage device</i> (class) <i>that uses flash memory</i> (function). The others give features or location, or are not a definition." },
    { q: "Complete the sentence with a passive: “The SSD ______ to the motherboard.”",
      options: ["connects", "is connected", "connecting", "is connect"], answer: 1,
      why: "Passive = <i>be</i> + past participle: <i>is connected</i>." },
    { q: "What is the recommended order for a structured technical description?",
      options: ["function → location → features → definition", "definition → features → location → function", "features → definition → function → location", "location → function → definition → features"], answer: 1,
      why: "Definition → features → location → function, as in the model description of the NVMe SSD." },
    { q: "A fan and a heat sink both help to cool the processor. What does a <b>heat sink</b> do?",
      options: ["It absorbs heat from the processor.", "It supplies power to the processor.", "It converts AC into DC.", "It stores heat permanently."], answer: 0,
      why: "The heat sink absorbs heat from the processor; the fan dissipates the heat, so that its intensity gradually diminishes." },
    { q: "“A printer is a device that <u>it</u> prints documents.” Why is <i>it</i> wrong?",
      options: ["<i>it</i> should be <i>its</i>", "<i>it</i> is a redundant pronoun: <i>that</i> already refers to the printer", "<i>it</i> must come before <i>that</i>", "a printer is not a device"], answer: 1,
      why: "In a relative clause, <i>that</i> already stands for the noun, so a second pronoun is redundant: <i>a device that prints documents</i>." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 2C <i>Functions of a PC</i> (p. 14); Unit 37 <i>Defining and classifying</i> (p. 84).",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Unit 2 (p. 7); Unit 3 <i>Inside the system</i> (p. 11); Unit 5 (p. 22).",
    "Markel, M., &amp; Selber, S. A. (2025). <i>Technical Communication</i> (14th ed.). Macmillan Learning. Used: Ch. 20 <i>Writing Definitions, Descriptions, and Instructions</i>.",
    "Glendinning, E. H., &amp; McEwan, J. (2006). <i>Oxford English for Information Technology</i> (2nd ed.). Oxford University Press. Used: Unit 2 <i>Computer Architecture</i>."
  ],
  refsNote: "The system-unit diagram, model description, exercises and model answers are original teaching materials."
};
