window.LECTURE = {
  code: "2.1", week: 2, guide: true,
  short: "Computer hardware vocabulary",
  title: "Computer hardware vocabulary: CPU, memory, storage, and input/output devices",
  intro: "Open the case and name what is inside. Learn the words for processing, memory and storage, read a spec sheet, and give upgrade advice with a reason.",
  words: ["CPU", "16 GB RAM", "NVMe SSD", "motherboard", "GPU", "cache", "USB-C", "1 TB"],
  outcomes: [
    "<b>Identify</b> the main internal components of a computer and state their functions.",
    "<b>Define</b> key terms for processing, memory and storage: CPU, core, cache, RAM, DDR5, SSD, NVMe.",
    "<b>Distinguish</b> memory from storage, and HDD, SATA SSD and NVMe SSD.",
    "<b>Expand</b> hardware abbreviations and use capacity units (KB–TB) correctly.",
    "<b>Use</b> hardware vocabulary to explain a problem and recommend an upgrade."
  ],
  prev: { href: "../lecture-1-3/", label: "Lecture 1.3" },
  next: { href: "../lecture-2-2/", label: "Lecture 2.2" },

  scenes: [
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 3 min", title: "Diagnose the problem",
      blocks: [
        { t: "reading", label: "A help-desk request", paras: [
          "“My laptop has a fast 8-core processor, but it freezes when I open Teams, twenty browser tabs and my code editor at the same time. It has 8 GB of RAM and a 1 TB hard disk drive. Do I need a new laptop?”" ] },
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Read the student's problem.",
          "With a partner, decide which part causes the problem.",
          "What would you upgrade? Give one reason." ],
          foot: "<b>Expected output:</b> one recommendation + one reason, e.g. <i>I'd upgrade the … because …</i>" },
        { t: "sub", html: "Parts to consider" },
        { t: "chips", items: ["processor", "RAM", "storage", "screen", "battery"] },
        { t: "p", html: "Keep your answer in mind. By the end of this lecture you will be able to explain it with the right terms (it comes back in the reading and in the group task)." }
      ]
    },
    {
      nav: "Inside the system unit", kicker: "Look inside", title: "Inside the system unit: key components",
      blocks: [
        { t: "p", html: "Parts to consider when buying a laptop: <b>processor, RAM, storage, screen, battery</b>." },
        { t: "unit", items: [
          { k: "cpu", title: "CPU + cooler", html: "the processor; the cooler removes heat from it" },
          { k: "ram", title: "RAM slots", html: "hold the [[memory modules::Arabic: <span lang='ar' dir='rtl'>وحدات الذاكرة</span>]]" },
          { k: "ssd", title: "M.2 SSD", html: "fast storage mounted on the motherboard" },
          { k: "gpu", title: "Graphics card (GPU)", html: "processes images, video and 3D graphics" },
          { k: "psu", title: "Power supply unit (PSU)", html: "[[converts AC from the wall into DC::Underlined in the study guide. AC = alternating current, from the wall socket; DC = direct current, which the components use.]]" },
          { k: "ports", title: "Ports", html: "connect peripherals (USB, HDMI, audio)" },
          { k: "mb", title: "Motherboard", html: "the main circuit board that connects everything" },
          { k: "fan", title: "Fan", html: "shown at the top of the case, next to the power supply unit" }
        ] }
      ]
    },
    {
      nav: "How the parts work together", kicker: "Data flow", title: "How the parts work together",
      blocks: [
        { t: "flow",
          nodes: [
            { icon: "⌨️", title: "Input devices", html: "<p>keyboard, mouse, touchpad, microphone, webcam, scanner</p>" },
            { icon: "🧠", title: "System unit", sys: true, html:
              "<div class='mini'><b>CPU (processor)</b><br><b>Control unit (CU):</b> directs and coordinates the flow of data<br><b>Arithmetic logic unit (ALU):</b> does calculations and comparisons</div>" +
              "<div class='mini light'><b>RAM</b> — main memory. Holds programs and data while the CPU uses them.</div>" },
            { icon: "🖥️", title: "Output devices", html: "<p>monitor, printer, speakers, headphones, projector</p>" }
          ],
          under: { icon: "💾", title: "Storage", html: "<p>keeps data when the power is off: SSD, hard disk drive, USB flash drive, cloud</p>" } },
        { t: "p", html: "Data flows from <b>input → CPU and RAM → output</b>. <b>Storage</b> keeps data permanently." }
      ]
    },
    {
      nav: "CPU and GPU", kicker: "Processing", title: "Processing: the CPU and the GPU",
      blocks: [
        { t: "table", head: ["Term", "Say it", "Meaning", "How it appears in a spec"], rows: [
          ["CPU (central processing unit)", "C-P-U", "the main processor: it carries out program instructions", "Processor: 8-core, up to 4.4 GHz"],
          ["core", "core", "one processing unit inside the CPU; more cores run more tasks in parallel", "8-core / 12-core"],
          ["clock speed", "GIG-a-hertz", "cycles per second, in gigahertz (GHz); base = normal, boost = maximum", "base 3.2 GHz, up to 4.4 GHz"],
          ["cache", "= <i>cash</i>", "very fast, small memory inside the CPU", "16 MB cache"],
          ["GPU (graphics processing unit)", "G-P-U", "a processor for images, video and 3D graphics", "integrated graphics / dedicated GPU, 8 GB"]
        ] }
      ]
    },
    {
      nav: "Memory or storage?", kicker: "A key difference", title: "Memory or storage?",
      blocks: [
        { t: "cards", cols: 2, items: [
          { icon: "⚡", title: "Memory", tone: "blue", list: [
            "<b>RAM:</b> holds the programs and data the CPU is using now",
            "<b>Volatile:</b> contents are lost when the power is off",
            "Current type: <b>DDR5</b> (or [[LPDDR5X::Low-power DDR5X.]] in thin laptops)",
            "Typical laptop: 8–32 GB",
            "<b>Firmware</b> (BIOS/UEFI): start-up instructions stored on a chip; traditionally called ROM" ] },
          { icon: "💾", title: "Storage", tone: "sun", list: [
            "Keeps the operating system, programs and files",
            "<b>Non-volatile:</b> data stays when the power is off",
            "Speed: <b>NVMe SSD &gt; SATA SSD &gt; HDD</b>",
            "Typical laptop: 256 GB – 2 TB",
            "Much larger than RAM, but slower" ] }
        ] },
        { t: "callout", tone: "warn", title: "Common confusion", html: "“My phone has 128 GB of memory” usually means <b>storage</b>. Say: <i>128 GB of storage and 8 GB of RAM</i>." },
        { t: "sub", html: "Try it: memory (RAM) or storage?" },
        { t: "pick", items: [
          { q: "Its contents are lost when the power is off.", options: ["Memory (RAM)", "Storage"], answer: 0, why: "RAM is <b>volatile</b>." },
          { q: "It keeps the operating system, programs and files.", options: ["Memory (RAM)", "Storage"], answer: 1, why: "Storage is <b>non-volatile</b>: data stays when the power is off." },
          { q: "A typical laptop has 256 GB – 2 TB of it.", options: ["Memory (RAM)", "Storage"], answer: 1, why: "Storage is much larger than RAM (typically 8–32 GB), but slower." },
          { q: "It holds the programs and data the CPU is using now.", options: ["Memory (RAM)", "Storage"], answer: 0, why: "That is the job of RAM, the main memory." }
        ] }
      ]
    },
    {
      nav: "Storage devices", kicker: "Where data lives", title: "Storage devices",
      blocks: [
        { t: "table", head: ["Device", "How it stores data", "Key features"], rows: [
          ["HDD (hard disk drive)", "magnetic: spinning platters + a read/write head [[(not flash memory)::Study guide: an HDD is magnetic, <b>not</b> a flash memory. SATA SSDs, NVMe SSDs and USB flash drives use flash memory.]]", "large and cheap per GB; slow; moving parts"],
          ["SATA SSD", "flash memory; SATA connection", "much faster than an HDD; no moving parts"],
          ["NVMe SSD", "flash memory; connects through PCIe", "several times faster than a SATA SSD; usually M.2 size"],
          ["USB flash drive / memory card", "flash memory", "small and portable"],
          ["optical disc (CD, DVD, Blu-ray)", "a laser reads and writes data", "rare in new computers"],
          ["cloud storage", "on remote servers on the Internet", "access from any device; needs a connection"]
        ] }
      ]
    },
    {
      nav: "Units of capacity", kicker: "Bits and bytes", title: "Units of storage capacity",
      blocks: [
        { t: "table", head: ["Unit", "Symbol", "Size (approx.)", "Example"], rows: [
          ["bit", "b", "0 or 1: the smallest unit", "network speed: 100 Mbps"],
          ["byte", "B", "8 bits", "one character, e.g. “A”"],
          ["kilobyte", "KB", "about 1,000 bytes", "a short text file"],
          ["megabyte", "MB", "about 1,000 KB", "a phone photo (a few MB)"],
          ["gigabyte", "GB", "about 1,000 MB", "RAM: 16 GB"],
          ["terabyte", "TB", "about 1,000 GB", "SSD: 1 TB"]
        ] },
        { t: "callout", tone: "tip", icon: "✍️", title: "Say and write it", list: [
          "16 GB = “sixteen gigabytes” (hard <i>g</i>)",
          "Write a space: <span class='good'>16 GB</span>, not <span class='bad'>16GB</span>",
          "<b>b</b> = bit, <b>B</b> = byte: 100 Mbps = megabits per second",
          "Binary units (1 KB = 1,024 bytes) and conversions: Week 4." ] }
      ]
    },
    {
      nav: "Input, output, ports", kicker: "Peripherals", title: "Input, output and the ports that connect them",
      blocks: [
        { t: "cards", cols: 3, items: [
          { icon: "⌨️", title: "Input devices", tone: "blue", list: ["keyboard, mouse, touchpad", "microphone, webcam", "scanner, barcode reader", "touchscreen (input + output)"] },
          { icon: "🖨️", title: "Output devices", tone: "mint", list: ["monitor, projector", "printer", "speakers, headphones", "touchscreen (input + output)"] },
          { icon: "🔌", title: "Common ports", tone: "sun", list: [
            "<b>USB-A:</b> older rectangular port", "<b>USB-C:</b> data, charging and display", "<b>HDMI:</b> video + audio to a screen", "<b>3.5 mm jack:</b> headphones", "<b>SD card reader</b>" ] }
        ] },
        { t: "callout", tone: "info", html: "A <b>touchscreen</b> is both input and output. Any device connected to the system unit is a <b>peripheral</b>." }
      ]
    },
    {
      nav: "Hardware abbreviations", kicker: "Reading specs", title: "Hardware abbreviations you will see in specs",
      blocks: [
        { t: "table", head: ["Abbreviation", "Full form", "Say it"], rows: [
          ["CPU / GPU", "central / graphics processing unit", "C-P-U / G-P-U"],
          ["RAM", "random access memory", "ram"],
          ["DDR5", "double data rate (5th generation)", "D-D-R five"],
          ["ROM", "read-only memory", "rom"],
          ["SSD / HDD", "solid-state drive / hard disk drive", "letters"],
          ["NVMe", "Non-Volatile Memory Express", "N-V-M-E"],
          ["PCIe", "Peripheral Component Interconnect Express", "P-C-I-E"],
          ["SATA", "Serial ATA (Serial AT Attachment)", "SAY-ta"],
          ["UEFI", "Unified Extensible Firmware Interface", "U-E-F-I"],
          ["USB / HDMI", "Universal Serial Bus / High-Definition Multimedia Interface", "letters"]
        ] },
        { t: "callout", tone: "tip", title: "Remember (Lecture 1.2)", list: [
          "Said as words (acronyms): RAM, ROM, SATA",
          "Said letter by letter (initialisms): CPU, SSD, NVMe",
          "<b>a</b> USB port · <b>an</b> SSD · <b>an</b> HDMI cable · <b>an</b> NVMe drive" ] }
      ]
    },
    {
      nav: "Reading: slow laptop", kicker: "Reading · Individual → pairs · 5 min", title: "Reading: why is my laptop slow?",
      blocks: [
        { t: "reading", label: "IT help-page article (original, written for this course)", paras: [
          "Many students ask the IT Help Desk why their laptops become slow. In most cases, the problem is not the processor but memory or storage.",
          "When you open a program, the operating system copies it from storage into RAM, because the CPU can read data from RAM much faster than from a drive. If you open many programs at the same time, the RAM fills up. The computer then moves some data back to the storage drive, which is much slower. This is why a laptop with only 8 GB of RAM can feel slow, even with a fast CPU.",
          "Storage matters too. A hard disk drive has spinning platters and a moving read/write head, so it takes longer to find data. A solid-state drive has no moving parts, and an NVMe SSD, which connects through PCIe, is usually several times faster than a SATA SSD.",
          "So before you buy a new laptop, check your RAM and your storage type. Adding RAM or replacing a hard disk with an SSD is often much cheaper, if your laptop allows upgrades."
        ] },
        { t: "sub", html: "A. True or false?" },
        { t: "pick", items: [
          { q: "The CPU reads data faster from RAM than from storage.", options: ["True", "False"], answer: 0, why: "<b>True.</b> The CPU reads data from RAM much faster than from a drive." },
          { q: "An HDD has no moving parts.", options: ["True", "False"], answer: 1, why: "<b>False.</b> An HDD has spinning platters and a moving read/write head; an SSD has no moving parts." },
          { q: "A SATA SSD is usually faster than an NVMe SSD.", options: ["True", "False"], answer: 1, why: "<b>False.</b> An NVMe SSD is usually several times faster than a SATA SSD." }
        ] },
        { t: "sub", html: "B. Answer in your own words" },
        { t: "reveal", items: [
          { q: "Why can a laptop with a fast CPU still feel slow?", a: "The RAM fills up, so the computer moves data to the much slower storage drive." },
          { q: "Name two cheaper alternatives to buying a new laptop.", a: "Add more RAM; replace the hard disk with an SSD (if the laptop allows upgrades)." }
        ] },
        { t: "sub", html: "C. Find a word that means…" },
        { t: "type", placeholder: "One word from the article", items: [
          { q: "a flat round disk inside an HDD", answers: ["platter", "platters", "a platter"], why: "<i>A hard disk drive has spinning <b>platters</b>…</i>" },
          { q: "make something better or newer (verb)", answers: ["upgrade", "upgrades", "to upgrade"], why: "<b>upgrade</b> (the article uses the noun: <i>if your laptop allows <b>upgrades</b></i>)." }
        ] }
      ]
    },
    {
      nav: "Match the terms", kicker: "Guided practice · Pairs · 3 min", title: "Practice: match the terms",
      blocks: [
        { t: "sub", html: "Word box" },
        { t: "chips", items: ["cache", "DDR5", "NVMe", "motherboard", "GPU", "core", "firmware", "peripheral"] },
        { t: "p", html: "Read each definition and type the correct term from the word box. Check your spelling!" },
        { t: "type", placeholder: "Term from the word box", items: [
          { q: "the main circuit board that connects all the components", answers: ["motherboard"], why: "<b>motherboard</b>" },
          { q: "a protocol for fast SSDs that connect through PCIe", answers: ["NVMe"], why: "<b>NVMe</b> (Non-Volatile Memory Express)" },
          { q: "the current mainstream generation of RAM", answers: ["DDR5"], why: "<b>DDR5</b> (double data rate, 5th generation)" },
          { q: "start-up software stored on a chip, e.g. BIOS or UEFI", answers: ["firmware"], why: "<b>firmware</b>" },
          { q: "very fast, small memory inside the CPU", answers: ["cache"], why: "<b>cache</b> (said like <i>cash</i>)" },
          { q: "one processing unit inside the CPU", answers: ["core"], why: "<b>core</b>" },
          { q: "a processor for images, video and 3D graphics", answers: ["GPU"], why: "<b>GPU</b> (graphics processing unit)" },
          { q: "a device outside the system unit that is connected to it", answers: ["peripheral"], why: "<b>peripheral</b>" }
        ] }
      ]
    },
    {
      nav: "Upgrade advice", kicker: "Group task · Groups of 3 · 5 min", title: "Group task: give upgrade advice",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Read the four situations.",
          "For each one, decide: <b>what is the problem?</b> and <b>what would you recommend?</b>",
          "Prepare to explain one case: <i>The problem is … I'd recommend … because …</i>" ],
          foot: "<b>Expected output:</b> one recommendation per situation; one group explains one case." },
        { t: "reveal", cta: "Suggested answer", items: [
          { n: "L", q: "<b>Lina:</b> 8 GB RAM, 512 GB NVMe SSD. Slow when Teams, 20 tabs and a code editor are open.", a: "Not enough RAM → upgrade to 16 GB (if it is not [[soldered::Permanently fused directly to the motherboard using melted metal. Arabic: <span lang='ar' dir='rtl'>ملحومة ومثبتة على اللوحة الأم</span>]])." },
          { n: "O", q: "<b>Omar:</b> 16 GB RAM, 1 TB HDD. Takes two minutes to start; programs open slowly.", a: "The HDD is slow → replace it with an SSD (NVMe if supported)." },
          { n: "S", q: "<b>Sara:</b> 16 GB RAM, 256 GB SSD, 98% full. She edits videos for a course project.", a: "Storage nearly full → a larger SSD, an external SSD or cloud storage." },
          { n: "K", q: "<b>Khaled:</b> integrated graphics. 3D games and rendering software are slow and jerky.", a: "Integrated graphics are too weak → a computer with a [[dedicated GPU::dGPU = dedicated or discrete GPU.]]." }
        ] }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "Inside the system unit: CPU + cooler, RAM, M.2 SSD, GPU, PSU, ports, motherboard.",
          "CPU specs: cores, clock speed (base / boost GHz), cache; GPU: integrated or dedicated.",
          "RAM (DDR5) is volatile working memory; storage is permanent: NVMe SSD &gt; SATA SSD &gt; HDD.",
          "Capacity: KB &lt; MB &lt; GB &lt; TB; write <i>16 GB</i> with a space.",
          "Explain problems with evidence: <i>The problem is … I'd recommend … because …</i>" ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "A friend's laptop has 8 GB of RAM and a 1 TB HDD. Write two sentences of advice using at least three terms from today." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Add 15 hardware terms to your glossary with an example from a real spec sheet.",
            "Optional: PEU ICT Units 2, 8, 9; Infotech Unit 3.",
            "Next: 2.2 Describing components and their functions." ] }
        ] },
        { t: "callout", tone: "teacher", title: "Lecturer's feedback note", html: "If you get Q1–Q3 of the check questions wrong, reread the article <i>“Why is my laptop slow?”</i> and review <i>Memory or storage?</i>" }
      ]
    }
  ],

  quiz: [
    { q: "A laptop is slow only when many programs are open. Which upgrade helps most?",
      options: ["more RAM", "a bigger monitor", "faster Wi-Fi", "a new keyboard"], answer: 0,
      why: "When RAM fills up, the computer moves data to the much slower storage drive. More RAM fixes that." },
    { q: "RAM is…",
      options: ["permanent storage", "volatile working memory", "a type of processor", "an output device"], answer: 1,
      why: "RAM is volatile working memory: its contents are lost when the power is off." },
    { q: "Which storage is usually the fastest?",
      options: ["NVMe SSD", "SATA SSD", "HDD", "DVD"], answer: 0,
      why: "An NVMe SSD connects through PCIe; it is faster than SATA SSDs and HDDs." },
    { q: "Which is the largest?",
      options: ["1 TB", "500 GB", "900 MB", "2,000 KB"], answer: 0,
      why: "1 TB = about 1,000 GB. (2,000 KB is only about 2 MB.)" },
    { q: "What does GPU stand for?",
      options: ["graphics processing unit", "general processing unit", "graphics power unit", "general power unit"], answer: 0,
      why: "GPU = graphics processing unit: a processor for images, video and 3D graphics." },
    { q: "Inside the CPU, what does the control unit (CU) do?",
      options: ["It does calculations and comparisons.", "It directs and coordinates the flow of data.", "It keeps data when the power is off.", "It converts AC from the wall into DC."], answer: 1,
      why: "The CU directs and coordinates the flow of data. Calculations and comparisons are done by the arithmetic logic unit (ALU)." },
    { q: "“My phone has 128 GB of memory.” What does this usually mean?",
      options: ["128 GB of RAM", "128 GB of storage", "128 GB of cache", "128 GB of firmware"], answer: 1,
      why: "People often say <i>memory</i> when they mean storage. Say: <i>128 GB of storage and 8 GB of RAM</i>." },
    { q: "A network speed is written as 100 Mbps. What does the small <b>b</b> stand for?",
      options: ["bytes", "bits", "binary", "boost"], answer: 1,
      why: "b = bit, B = byte. 100 Mbps = 100 megabits per second." },
    { q: "Which abbreviation is said as a word, not letter by letter?",
      options: ["CPU", "SSD", "NVMe", "SATA"], answer: 3,
      why: "SATA is said “SAY-ta” (an acronym), like RAM and ROM. CPU, SSD and NVMe are said letter by letter." },
    { q: "Omar's laptop has 16 GB of RAM and a 1 TB HDD. It takes two minutes to start and programs open slowly. What would you recommend?",
      options: ["Add more RAM.", "Replace the HDD with an SSD.", "Buy a computer with a dedicated GPU.", "Use a bigger monitor."], answer: 1,
      why: "16 GB of RAM is fine; the slow part is the HDD, with its spinning platters and moving read/write head. Replace it with an SSD (NVMe if supported)." },
    { q: "Lina can upgrade her RAM only “if it is not <b>soldered</b>”. What does <i>soldered</i> mean?",
      options: ["sold separately from the laptop", "permanently fused directly to the motherboard using melted metal", "inserted into a slot and easy to remove", "slower than DDR5"], answer: 1,
      why: "Soldered RAM is permanently fused to the motherboard, so it cannot be replaced or upgraded." },
    { q: "Which storage device does <b>not</b> use flash memory?",
      options: ["a SATA SSD", "an NVMe SSD", "a USB flash drive", "an HDD"], answer: 3,
      why: "An HDD is magnetic: it has spinning platters and a read/write head. SSDs and USB flash drives use flash memory." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 2 <i>A typical PC</i> (p. 14); Units 4–5 <i>Input devices</i> (pp. 18–21); Units 6–7 <i>Output devices</i> (pp. 22–25); Unit 8 <i>Processing</i> (p. 26); Unit 9 <i>Disks and drives</i> (p. 28).",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Unit 2 (p. 7); Unit 3 <i>Inside the system</i> (p. 11); Unit 5 (p. 22); Units 10–12 storage (pp. 48–61).",
    "Glendinning, E. H., &amp; McEwan, J. (2006). <i>Oxford English for Information Technology</i> (2nd ed.). Oxford University Press. Used: Unit 2 <i>Computer Architecture</i>; Unit 4 <i>Peripherals</i>.",
    "National Institute of Standards and Technology (NIST). (n.d.). <i>Prefixes for binary multiples</i>. Supplementary."
  ],
  refsNote: "The diagrams, article, situations and exercises are original teaching materials, not reproduced from the textbooks."
};
