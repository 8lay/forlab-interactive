window.LECTURE = {
  code: "2.3", week: 2, guide: true,
  short: "Reading specifications and comparing devices",
  title: "Reading computer specifications and comparing devices",
  intro: "Read a spec sheet like the ones in shops and on websites, say the numbers aloud, separate facts from marketing claims, and compare devices to recommend the right one.",
  words: ["4.4 GHz", "512 GB SSD", "up to 12 hours", "lighter than", "60 Wh", "the most powerful", "14-inch", "as fast as"],
  outcomes: [
    "<b>Interpret</b> common specification labels, units and abbreviations (GHz, GB, SSD, Wh, Hz).",
    "<b>Read aloud</b> numbers, decimals and measurements accurately.",
    "<b>Scan</b> a spec sheet and read a product page critically (facts, claims, small print).",
    "<b>Compare</b> devices with comparatives, superlatives and <i>as … as</i>.",
    "<b>Recommend</b> a device for a user and support it with evidence from the specs."
  ],
  prev: { href: "../lecture-2-2/", label: "Lecture 2.2" },
  next: { href: "../lecture-3-1/", label: "Lecture 3.1" },

  scenes: [
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 2 min", title: "What matters to you?",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "You are buying a laptop for university.",
          "Rank the features from 1 (most important) to 6.",
          "Explain your number 1: <i>For me, … is the most important because …</i>" ],
          foot: "<b>Expected output:</b> a ranking and one sentence." },
        { t: "chips", items: ["price", "screen size", "battery life", "storage", "weight", "processor speed"] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "We know the names of the parts and how to describe them. Today we read specification sheets (specs) and compare devices.",
          "<i>the most important</i> is a superlative: it previews today's comparison language.",
          "<b>battery life</b> = how long the battery lasts.",
          "All laptop models in this lecture (NovaBook 14, Orion 16, Atlas 13) are <b>fictional</b>, created for teaching. Their specifications are realistic but not taken from any real product. Prices are in Jordanian dinars (JD) and are illustrative only." ] }
      ]
    },
    {
      nav: "Facts, claims, small print", kicker: "Read critically", title: "Scan a spec sheet and read a product page critically",
      blocks: [
        { t: "cards", cols: 3, plus: true, items: [
          { icon: "✅", title: "Facts", tone: "blue", html: "Details that can be measured, checked and proven true. They stay the same no matter who reads them.", foot: "<i>e.g. 8-core, 16 MB cache</i>" },
          { icon: "💬", title: "Claims", tone: "sun", html: "Statements that promote the product and describe how good it is. They sound impressive but are not always measured or proven.", foot: "<i>e.g. “blazing fast”, “up to 2× faster”</i>" },
          { icon: "🔍", title: "Small print", tone: "rose", html: "Conditions, limits and exceptions written in tiny text, often marked with an asterisk (*). It changes how a claim should be read.", foot: "<i>e.g. “*tested at 50% brightness”</i>" }
        ] }
      ]
    },
    {
      nav: "Reading a spec sheet", kicker: "Labels, values, units", title: "How to read a specification sheet",
      blocks: [
        { t: "table", head: ["Spec", "What it tells you", "Example", "Better if…"], rows: [
          ["Processor (CPU)", "speed and power", "8-core, [[up to 4.4 GHz::<i>up to</i> = the max (boost) speed.]]", "more cores, higher GHz"],
          ["Memory (RAM)", "how many tasks it can run at once", "16 GB", "more"],
          ["Storage", "space for files and programs", "512 GB SSD", "more; SSD is faster than HDD"],
          ["Display", "size, sharpness, smoothness", "[[14-inch::The diagonal size of the screen.]], [[1920 × 1200::The resolution in pixels (width × height).]], [[60 Hz::Refresh rate: how many times per second the image is updated. 120 Hz looks smoother.]]", "depends on the user"],
          ["Battery", "how long it works without power", "[[60 Wh::Watt-hours = battery capacity. This is a <b>fact</b>. (70 Wh means that the device can deliver 70 watts continuously for an hour.)]], [[up to 12 hours::Battery time is the manufacturer&#39;s figure for a specific test, e.g. video playback; real use is often shorter. Read it as a <b>claim</b>.]]", "more"],
          ["Weight", "how easy it is to carry", "1.35 kg", "less (lighter)"],
          ["Ports", "what you can connect", "2 × USB-C, 1 × HDMI", "more types"]
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes: the units", list: [
          "<b>GHz</b> = gigahertz (clock speed). <i>Up to</i> means the maximum (boost) speed, not the normal speed.",
          "<b>Display:</b> 14-inch = the diagonal size of the screen; 1920 × 1200 = the resolution in pixels (width × height); 60 Hz = refresh rate (how many times per second the image is updated; 120 Hz looks smoother).",
          "<b>Wh</b> = watt-hours (battery capacity). Battery time (<i>up to 12 hours</i>) is the manufacturer's figure for a specific test, e.g. video playback; real use is often shorter.",
          "<b>HDMI</b> connects a monitor or projector; <b>USB-C</b> is a small, reversible connector used for data, charging and displays.",
          "For most specs bigger is better, but for <b>weight</b> and <b>price</b>, less is better. <i>Depends</i> reminds you to think about the user." ] }
      ]
    },
    {
      nav: "Numbers aloud", kicker: "Speaking accuracy", title: "Reading numbers and symbols aloud",
      blocks: [
        { t: "p", html: "Say each one aloud first, then tap to check." },
        { t: "reveal", cta: "Say it", items: [
          { n: "🔊", q: "16 GB", a: "<b>sixteen gigabytes</b> (informal: <i>sixteen gigs</i>)" },
          { n: "🔊", q: "512 GB", a: "<b>five hundred and twelve gigabytes</b>" },
          { n: "🔊", q: "4.4 GHz", a: "<b>four point four gigahertz</b>" },
          { n: "🔊", q: "a 14-inch screen", a: "<b>a fourteen-inch screen</b>" },
          { n: "🔊", q: "1920 × 1200", a: "<b>nineteen twenty by twelve hundred</b>" },
          { n: "🔊", q: "1.35 kg", a: "<b>one point three five kilograms</b> (kilos)" },
          { n: "🔊", q: "2 × USB-C", a: "<b>two USB-C ports</b>" },
          { n: "🔊", q: "Wi-Fi 6E", a: "<b>Wi-Fi six E</b>" },
          { n: "🔊", q: "JD 520", a: "<b>five hundred and twenty dinars</b>" }
        ] },
        { t: "callout", tone: "warn", title: "Watch out", list: [
          "Decimal point: 4.4 = <i>four <b>point</b> four</i>, not <span class='bad'>four comma four</span>.",
          "After <i>point</i>, say each digit: 1.35 = <i>one point three five</i>.",
          "Before a noun, no plural: <span class='good'>a 14-inch screen</span>, not <span class='bad'>a 14-inches screen</span>.",
          "× = <i>by</i> for size (1920 × 1200: <i>1920 by 1200</i>), <i>times</i> in maths (2 × 3 = 6: <i>2 times 3 equals 6</i>).",
          "The <b>E</b> in Wi-Fi 6E stands for <i>Extended</i>, because Wi-Fi 6E extends Wi-Fi 6 to use a new wireless [[frequency band: 6 GHz::Older Wi-Fi 6 operated on the 2.4 GHz and 5 GHz frequency bands.]]." ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "In British English <i>five hundred <b>and</b> twelve</i> is standard; American English often drops <i>and</i>. Both are understood. A common mistake is reading a resolution as <span class='bad'>nineteen hundred twenty multiply twelve hundred</span>." }
      ]
    },
    {
      nav: "Processor speed", kicker: "GHz and bits", title: "Processor speed",
      blocks: [
        { t: "cards", cols: 2, items: [
          { icon: "⏱️", title: "Clock speed", tone: "blue", list: [
            "CPU speed = clock speed = cycles per second, measured in <b>GHz</b>.",
            "<b>4.4 GHz</b> means the processor completes <b>4.4 billion clock cycles per second</b>.",
            "<b>Clock cycle:</b> a timing signal (tick) that coordinates the processor's operations." ] },
          { icon: "📏", title: "Word size", tone: "mint", list: [
            "The amount of data the processor can handle [[in a single operation::Also: the number of bits the CPU handles as a single unit in one operation.]].",
            "<b>32-bit:</b> 4 bytes per word.", "<b>64-bit:</b> 8 bytes per word." ] }
        ] },
        { t: "stats", items: [
          { big: "4.4", count: { to: 4.4, dec: 1 }, html: "billion clock cycles per second (4.4 GHz)" },
          { big: "64", count: { to: 64, dec: 0 }, html: "bits handled in one operation (64-bit processor)" },
          { big: "281.6", count: { to: 281.6, dec: 1 }, html: "billion bits per second: 4.4 billion × 64 bits — <b>theoretical</b>, assuming one 64-bit operation per clock cycle" }
        ] },
        { t: "callout", tone: "tip", title: "Remember", list: [
          "<b>GHz</b> measures how fast the processor clock runs.",
          "<b>32-bit / 64-bit</b> describes the processor's data width.",
          "Actual performance depends on (1) the processor architecture and (2) the number of operations / [[instructions executed per cycle::Words processed per cycle = operations per cycle.]]." ] },
        { t: "callout", tone: "plus", plus: true, title: "Worked example: a 2.3 GHz, 64-bit processor", html: "Here the word size is 64 bits = 8 bytes. Assuming one 64-bit operation per clock cycle (tick):<br><b>64 × 2.3 × 10<sup>9</sup> = 147.2 billion bits/second = 18.4 billion bytes/second</b> (theoretical)." },
        { t: "clock", plus: true, ghz: 2.3, bits: 64 }
      ]
    },
    {
      nav: "Scan a spec sheet", kicker: "Reading task · Individual · 5 min", title: "Reading task: scan a spec sheet",
      blocks: [
        { t: "callout", tone: "teacher", title: "From the lecturer's notes: how to scan", html: "Don't read every word. Read the question, find the <b>key word</b> (RAM, storage, ports), then look <b>only</b> at that row." },
        { t: "p", html: "<b>NovaBook 14</b>: a fictional laptop, created for this lesson." },
        { t: "table", head: ["Feature", "NovaBook 14"], rows: [
          ["Processor", "8-core, up to 4.4 GHz"], ["Memory (RAM)", "16 GB"], ["Storage", "512 GB SSD"],
          ["Display", "14-inch, 1920 × 1200, 60 Hz"], ["Graphics", "integrated"], ["Battery", "60 Wh, up to 12 hours (video playback)"],
          ["Weight", "1.35 kg"], ["Ports", "2 × USB-C, 1 × USB-A, 1 × HDMI, headphone jack"], ["Wireless", "Wi-Fi 6E, Bluetooth 5.3"],
          ["Webcam", "1080p"], ["Price", "JD 520"]
        ] },
        { t: "callout", tone: "info", title: "Notes on the slide", list: [
          "<b>4.4 GHz</b> is equivalent to 4.4 billion clock cycles per second.",
          "<b>60 Hz</b> is the refresh rate: the screen refreshes its image 60 times per second. This is suitable for everyday tasks, studying, office work, watching videos and general browsing. Screens with 120 Hz or higher can look smoother when scrolling or gaming.",
          "<b>60 Wh</b> (watt-hour) is the battery's energy capacity. A higher Wh rating generally means the battery can store more energy and potentially last longer before needing to be recharged." ] },
        { t: "sub", html: "Scan for the answers" },
        { t: "reveal", items: [
          { q: "How much RAM does the NovaBook 14 have?", a: "16 GB — or, in an informal tone, [[16 gigs of RAM::<i>gigs</i> is informal for gigabytes.]]." },
          { q: "What type of storage does it use, and how big is it?", a: "an SSD, 512 GB" },
          { q: "What is the screen size?", a: "14 inches" },
          { q: "How many USB ports does it have in total?", a: "<b>three:</b> 2 × USB-C + 1 × USB-A. (The most commonly missed question: count both types of USB port.)" },
          { q: "Can you connect it to a projector with an HDMI cable?", a: "Yes: it has an HDMI port. (Monitor / projector ⇔ HDMI.)" },
          { q: "How long does the battery last?", a: "up to 12 hours (video playback). <i>Up to</i> = a maximum, under test conditions." },
          { q: "True or false: it weighs more than 1.5 kg.", a: "<b>False:</b> it weighs 1.35 kg." }
        ] }
      ]
    },
    {
      nav: "Facts, claims, small print", kicker: "Critical reading · Individual → pairs · 4 min", title: "Reading: facts, claims and small print",
      blocks: [
        { t: "reading", label: "Product page for the fictional NovaBook 14 (written for this lesson)", paras: [
          "<b>Power through your day.</b> The NovaBook 14 combines an 8-core processor with 16 GB of fast DDR5 memory, so you can run Teams, your browser and your code editor at the same time without slowing down.",
          "<b>All-day battery.</b> With up to 12 hours of battery life¹, the NovaBook 14 keeps going from your first lecture to your last lab session.",
          "<b>Light enough to take anywhere.</b> At just 1.35 kg, it is lighter than most 15-inch laptops.",
          "<b>Plenty of space.</b> A 512 GB SSD² gives you room for your projects, and the laptop starts in seconds.",
          "<small>¹ Tested with local video playback at 150 nits screen brightness, Wi-Fi off. Battery life varies with use and settings.<br>² 1 GB = 1 billion bytes. Formatted capacity is less; part of the drive is used by the operating system and preinstalled software.</small>"
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "A <b>fact</b> can be measured or checked (1.35 kg, 16 GB). A <b>claim</b> is persuasive language that the specs do not prove. Footnotes (small print) often limit a claim." },
        { t: "sub", html: "A. Fact or marketing claim?" },
        { t: "pick", items: [
          { q: "“At just 1.35 kg”", options: ["Fact", "Marketing claim"], answer: 0, why: "A weight can be measured and checked." },
          { q: "“Power through your day”", options: ["Fact", "Marketing claim"], answer: 1, why: "Persuasive language; nothing here can be measured." },
          { q: "“without slowing down”", options: ["Fact", "Marketing claim"], answer: 1, why: "A claim: it depends on the workload and is not proven by the specs." }
        ] },
        { t: "sub", html: "B. Read the small print" },
        { t: "reveal", items: [
          { q: "How was the 12-hour battery life measured?", a: "Local video playback, 150 nits brightness, Wi-Fi off." },
          { q: "Will a student get 12 hours using Teams over Wi-Fi? Why / why not?", a: "Probably not: Wi-Fi, video calls and a brighter screen use more power." },
          { q: "Why is the usable storage less than 512 GB?", a: "The operating system and preinstalled software use part of the raw drive capacity (and 1 GB is counted as 1 billion bytes)." },
          { q: "Find one comparison in the text.", a: "<i>lighter than most [[15-inch::Before a noun, no plural: <i>15-inch laptops</i>, not <i>15-inches laptops</i>.]] laptops</i>" }
        ] },
        { t: "callout", tone: "info", title: "Remark", list: [
          "<b>Local playback:</b> video stored on your device.",
          "<b>nits:</b> a unit used to measure screen brightness (cd/m²). 150 nits is a typical test setting and is dimmer than most people use indoors." ] },
        { t: "callout", tone: "plus", plus: true, title: "Why 512 GB is never 512 GB", list: [
          "<b>Formatted capacity:</b> the portion of a drive's total (raw) capacity that remains available for storing data after the file system has been created and the space reserved for the operating system and preinstalled software has been subtracted.",
          "<b>Decimal GB (GB):</b> 1 GB = 1,000,000,000 bytes (10<sup>9</sup>). Used by drive manufacturers.",
          "<b>Binary GB (GiB):</b> 1 GiB = 1,073,741,824 bytes (2<sup>30</sup>). Used by Windows (which labels it “GB”) and by RAM.",
          "The binary unit is about 7.4% larger, which is why a drive sold as 1000 GB shows up as about 931 GB in Windows." ] },
        { t: "gib", plus: true, gb: 1000 }
      ]
    },
    {
      nav: "Language of comparison", kicker: "Language focus", title: "The language of comparison",
      blocks: [
        { t: "table", head: ["Pattern", "Example"], rows: [
          ["short adjective + -er than", "The Atlas 13 is <b>lighter than</b> the Orion 16."],
          ["more + long adjective + than", "The Orion 16 is <b>more powerful than</b> the Atlas 13."],
          ["the + -est / the most", "The Atlas is <b>the cheapest</b>; the Orion is <b>the most expensive</b>."],
          ["good → better → best", "The NovaBook has a <b>better</b> battery life than the Orion."],
          ["(not) as + adjective + as", "The Atlas 13 is <b>not as fast as</b> the Orion 16."],
          ["more / less + noun + than", "The Orion 16 has <b>more storage than</b> the NovaBook 14."],
          ["twice / four times as much … as", "The Orion has <b>four times as much RAM as</b> the Atlas."],
          ["whereas / while", "The Orion is powerful, <b>whereas</b> the Atlas is light and cheap."]
        ] },
        { t: "callout", tone: "warn", title: "Avoid these errors", list: [
          "<span class='bad'>more faster</span> → <span class='good'>faster</span>",
          "<span class='bad'>lighter from</span> → <span class='good'>lighter than</span>",
          "<span class='bad'>the most cheap</span> → <span class='good'>the cheapest</span>",
          "<span class='bad'>a laptop fast</span> → <span class='good'>a fast laptop</span>",
          "<span class='bad'>more RAMs</span> → <span class='good'>more RAM</span>",
          "Use numbers: <i>150 g lighter than…</i>" ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", list: [
          "One-syllable adjectives (<i>fast, light, cheap, big</i>) → <i>-er / -est</i>; two-syllable adjectives ending in <i>-y</i> (<i>heavy, easy</i>) → <i>-ier / -iest</i>; longer adjectives (<i>powerful, expensive, portable</i>) → <i>more / most</i>.",
          "Irregular: <i>good – better – best; bad – worse – worst</i>.",
          "<b>as much … as</b> for uncountable nouns (RAM, storage, memory); <b>as many … as</b> for countable nouns (ports, cores).",
          "<i>whereas / while</i> contrast two facts in one sentence (useful in written comparisons)." ] }
      ]
    },
    {
      nav: "Comparative vs superlative", kicker: "Grammar rules", title: "Comparative vs. superlative adjectives",
      blocks: [
        { t: "cards", cols: 2, items: [
          { icon: "⚖️", title: "Comparative", tone: "blue", html: "compare <b>two</b> things<br><i>Laptop A is <b>cheaper than</b> Laptop B.</i>" },
          { icon: "🏆", title: "Superlative", tone: "sun", html: "compare one with a <b>group</b> (3 or more)<br><i>Laptop A is <b>the cheapest</b> of all three.</i>" }
        ] },
        { t: "table", head: ["Rule", "Comparative (2 things)", "Superlative (3 or more)"], rows: [
          ["Short adjectives", "adjective + -er + than", "the + adjective + -est"],
          ["Ends in -e", "add -r + than", "add -st"],
          ["Short vowel + consonant", "double last letter + -er", "double last letter + -est"],
          ["Ends in -y", "change y to i + -er", "change y to i + -est"],
          ["Long adjectives", "more + adjective + than", "the most + adjective"],
          ["Irregular adjective", "good → better (than)", "good → the best"]
        ] },
        { t: "callout", tone: "tip", title: "Remember", html: "Comparative → <b>than</b> · Superlative → <b>the</b> · Avoid: <span class='bad'>more faster</span> / <span class='bad'>most cheapest</span>" },
        { t: "sub", html: "Try it" },
        { t: "type", placeholder: "Correct form", items: [
          { q: "big → comparative: “This screen is ________ than that one.”", answers: ["bigger"], why: "Short vowel + consonant: double the last letter + <i>-er</i> → <b>bigger</b>." },
          { q: "easy → superlative: “This is the ________ laptop to carry.”", answers: ["easiest"], why: "Ends in <i>-y</i>: change <i>y</i> to <i>i</i> + <i>-est</i> → <b>easiest</b>." },
          { q: "portable → comparative: “A tablet is ________ than a desktop.” (two words)", answers: ["more portable"], why: "Long adjective: <b>more portable</b>." }
        ] }
      ]
    },
    {
      nav: "Compare three laptops", kicker: "The comparison table", title: "Compare three laptops",
      blocks: [
        { t: "table", head: ["Feature", "NovaBook 14", "Orion 16", "Atlas 13"], rows: [
          ["Processor", "8-core, up to 4.4 GHz", "12-core, up to 5.0 GHz", "4-core, up to 3.8 GHz"],
          ["RAM", "16 GB", "32 GB", "8 GB"],
          ["Storage", "512 GB SSD", "1 TB SSD", "256 GB SSD"],
          ["Display", "14-inch, 1920 × 1200, 60 Hz", "16-inch, 2560 × 1600, 120 Hz", "13.3-inch, 1920 × 1080, 60 Hz"],
          ["Graphics", "integrated", "dedicated", "integrated"],
          ["Battery", "up to 12 hours", "up to 8 hours", "up to 9 hours"],
          ["Weight", "1.35 kg", "2.10 kg", "1.20 kg"],
          ["Ports", "2 × USB-C, USB-A, HDMI", "3 × USB-C, 2 × USB-A, HDMI", "2 × USB-C"],
          ["Price", "JD 520", "JD 1,150", "JD 390"]
        ] },
        { t: "p", html: "<small><i>All three models are fictional, created for this lesson. Specifications are realistic but not from real adverts.</i></small>" },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "<b>Integrated</b> graphics = the graphics processor is part of the CPU chip. <b>Dedicated</b> = a separate GPU with its own memory (better for games, 3D and video editing)." },
        { t: "sub", html: "The lecturer's quick questions", hint: "Answer in a full sentence, then tap to check." },
        { t: "reveal", items: [
          { q: "Which laptop is the lightest?", a: "The Atlas 13 is the lightest: 1.20 kg." },
          { q: "Which has the most RAM?", a: "The Orion 16: 32 GB." },
          { q: "Which has the best battery life?", a: "The NovaBook 14: up to 12 hours." },
          { q: "Is the Atlas 13 as powerful as the Orion 16?", a: "No, it isn't. It has 4 cores; the Orion has 12." },
          { q: "How much more expensive is the Orion than the NovaBook?", a: "JD 630 more expensive (1,150 − 520)." }
        ] }
      ]
    },
    {
      nav: "Complete the comparisons", kicker: "Guided practice · Pairs · 4 min", title: "Practice: complete the comparisons",
      blocks: [
        { t: "p", html: "Use the comparison table above. Write the correct form of the word in brackets, and check the facts: is your sentence true?" },
        { t: "type", placeholder: "Correct form", items: [
          { q: "The Orion 16 is ________ than the NovaBook 14. <i>(heavy)</i>", answers: ["heavier"], why: "<b>heavier</b> (2.10 kg vs 1.35 kg); <i>y → ier</i>." },
          { q: "The Atlas 13 is the ________ of the three laptops. <i>(light)</i>", answers: ["lightest"], why: "<b>lightest</b> (1.20 kg)." },
          { q: "The NovaBook's battery lasts ________ than the Orion's. <i>(long)</i>", answers: ["longer"], why: "<b>longer</b> (12 h vs 8 h)." },
          { q: "The Orion 16 is the ________ laptop. <i>(expensive)</i> (two words)", answers: ["most expensive"], why: "<b>most expensive</b> (JD 1,150)." },
          { q: "The NovaBook 14 has a ________ battery life than the Atlas 13. <i>(good)</i>", answers: ["better"], why: "<b>better</b> (12 h vs 9 h)." },
          { q: "The NovaBook 14 is 150 g ________ than the Atlas 13. <i>(heavy)</i>", answers: ["heavier"], why: "<b>heavier</b> (1.35 − 1.20 = 0.15 kg)." }
        ] },
        { t: "pick", items: [
          { n: 7, q: "The Orion 16 has four times ________ RAM ________ the Atlas 13.", options: ["as much … as", "as many … as", "more … than"], answer: 0, why: "<b>as much … as</b> (32 GB vs 8 GB); RAM is uncountable." },
          { n: 8, q: "The Atlas 13 is not ________ powerful ________ the Orion 16.", options: ["more … than", "as … as", "so … than"], answer: 1, why: "<b>not as … as</b>." }
        ] }
      ]
    },
    {
      extra: true, nav: "Recommend a laptop", kicker: "Group task · Groups of 3 · 8 min", title: "Group task: recommend a laptop",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Read the three user profiles.",
          "Choose the best laptop for each user; use the comparison table.",
          "Write a 60–80-word recommendation for one user, with facts, not claims.",
          "One group presents (1 min)." ],
          foot: "<b>Success checklist:</b> 3 reasons from the specs · comparatives / superlatives · precise numbers · one limitation" },
        { t: "callout", tone: "teacher", title: "Lecturer's remark on this slide", html: "Because of the time limit, students do this task <b>individually at home</b>." },
        { t: "reveal", cta: "Suggested answer", items: [
          { n: "1", q: "<b>Sara</b> — first-year IT student. Carries the laptop to campus every day; long battery life; Moodle, Teams, programming practice. Budget: up to JD 550.",
            a: "<b>NovaBook 14:</b> within budget (JD 520), the longest battery life (up to 12 h), light (1.35 kg).<br><i>“We recommend the NovaBook 14 for Sara because its battery lasts longer than the other laptops' (up to 12 hours). It is also much lighter than the Orion 16 (1.35 kg vs 2.10 kg), so it is easy to carry to campus.”</i>" },
          { n: "2", q: "<b>Khaled</b> — game design student. 3D graphics and video editing at home; large, smooth screen. Budget: up to JD 1,200.",
            a: "<b>Orion 16:</b> dedicated graphics, 12 cores, 32 GB RAM, a 16-inch 120 Hz screen; JD 1,150 is within budget.<br><i>“The Orion 16 is the best choice for Khaled because it is the most powerful laptop and it has dedicated graphics. Its screen is larger and smoother than the others (16-inch, 120 Hz).”</i>" },
          { n: "3", q: "<b>Huda</b> — office assistant. Emails, documents and video calls; very light. Budget: up to JD 400.",
            a: "<b>Atlas 13:</b> the only laptop within JD 400 (JD 390) and the lightest (1.20 kg).<br><i>“We recommend the Atlas 13 for Huda because it is the cheapest and the lightest laptop. It is not as powerful as the Orion 16, but it is fine for emails, documents and video calls.”</i>" }
        ] },
        { t: "callout", tone: "teacher", title: "From the lecturer's notes", html: "A strong recommendation also names <b>one limitation</b> (e.g. <i>It is not as powerful as the Orion 16, but…</i>). Other choices are accepted if you justify them with accurate data — but check the budget first." }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "A spec sheet lists labels + values + units: <i>Storage: 512 GB SSD</i>.",
          "Read numbers clearly: <i>four point four gigahertz; a 14-inch screen</i>.",
          "Scan for key words; read product pages critically: facts vs claims, check the small print.",
          "Compare: <i>lighter than · the most powerful · not as fast as · twice as much … as</i>.",
          "Recommend with evidence: reasons + numbers from the specs." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "Using the comparison table, write:<br>1. one comparison (<i>The … is …-er than …</i>)<br>2. one recommendation (<i>I recommend the … for … because …</i>)." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Find a real laptop advert online and list 5 specs in your glossary. Remember: <i>up to</i> values are maximums.",
            "Optional: Infotech Units 3–4; PEU ICT Unit 38.",
            "Next week (Week 3): software terminology." ] }
        ] },
        { t: "callout", tone: "teacher", title: "A good exit answer (lecturer's notes)", html: "<i>“The Atlas 13 is JD 130 cheaper than the NovaBook 14. I recommend the Orion 16 for a game designer because it has dedicated graphics and 32 GB of RAM.”</i>" }
      ]
    }
  ],

  quiz: [
    { q: "How do you read <b>512 GB</b>?",
      options: ["five hundred twelve gigabits", "five hundred and twelve gigabytes", "five one two G B", "fifty-one point two gigabytes"], answer: 1,
      why: "<i>five hundred and twelve gigabytes</i>: capital B = bytes." },
    { q: "Choose the correct sentence.",
      options: ["The Atlas is more light than the Orion.", "The Atlas is lighter than the Orion.", "The Atlas is lighter from the Orion.", "The Atlas is more lighter than the Orion."], answer: 1,
      why: "<i>lighter than</i>: no <i>more</i> with a short adjective, and <i>than</i>, not <i>from</i>." },
    { q: "A product page says “up to 12 hours of battery life”. This means…",
      options: ["it always lasts 12 hours", "12 hours is a maximum under test conditions", "12 hours is the minimum", "it charges in 12 hours"], answer: 1,
      why: "<i>up to</i> = a maximum, measured under test conditions (see the small print)." },
    { q: "Battery life: NovaBook 14 up to 12 hours, Orion 16 up to 8 hours, Atlas 13 up to 9 hours. Which sentence is true?",
      options: ["The NovaBook 14 has the longest battery life.", "The Orion 16 has a longer battery life than the Atlas 13.", "The Atlas 13 has the longest battery life.", "The Orion 16's battery lasts as long as the NovaBook's."], answer: 0,
      why: "12 h is more than 9 h and 8 h, so the NovaBook 14 has the longest battery life." },
    { q: "The Orion 16 has ___ storage than the Atlas 13.",
      options: ["more", "most", "many", "much"], answer: 0,
      why: "<i>more</i> + noun + <i>than</i>." },
    { q: "Which is correct?",
      options: ["a 14-inches screen", "a 14-inch screen", "a screen 14-inch", "a 14 inches screen"], answer: 1,
      why: "Before a noun there is no plural: <i>a 14-inch screen</i>." },
    { q: "Which phrase from the product page is a <b>fact</b>, not a marketing claim?",
      options: ["“Power through your day”", "“without slowing down”", "“At just 1.35 kg”", "“Plenty of space”"], answer: 2,
      why: "A fact can be measured or checked (1.35 kg). The others are persuasive language that the specs do not prove." },
    { q: "“The Orion has four times as ___ RAM as the Atlas.”",
      options: ["many", "much", "more", "most"], answer: 1,
      why: "<i>as much … as</i> for uncountable nouns (RAM, storage); <i>as many … as</i> for countable nouns (ports, cores)." },
    { q: "In “14-inch, 1920 × 1200, 60 Hz”, what does <b>60 Hz</b> tell you?",
      options: ["the battery capacity", "the processor's clock speed", "the refresh rate: the screen updates its image 60 times per second", "the resolution in pixels"], answer: 2,
      why: "Hz on a display is the refresh rate. Battery capacity is in Wh, clock speed in GHz, and 1920 × 1200 is the resolution." },
    { q: "Khaled is a game design student who needs 3D graphics and video editing. Which spec matters most for him?",
      options: ["the lowest weight", "dedicated graphics (a separate GPU with its own memory)", "the lowest price", "integrated graphics"], answer: 1,
      why: "A dedicated GPU is better for games, 3D and video editing; that is why the Orion 16 is recommended for Khaled." },
    { q: "A 2.3 GHz, 64-bit processor carries out one 64-bit operation per clock cycle. In theory, how many bits does it handle per second?",
      options: ["2.3 billion", "64 billion", "147.2 billion", "18.4 billion"], answer: 2,
      why: "64 × 2.3 × 10<sup>9</sup> = 147.2 billion bits per second (= 18.4 billion bytes per second). This is theoretical: real performance also depends on the architecture and the instructions executed per cycle." },
    { q: "A drive sold as 1000 GB shows up as about 931 GB in Windows. Why?",
      options: ["About 7% of every drive is always broken.", "The manufacturer counts 1 GB as 1,000,000,000 bytes, but Windows counts in binary units of 1,073,741,824 bytes and still labels them “GB”.", "Windows hides files that are larger than 1 GB.", "The drive loses capacity every time it is formatted."], answer: 1,
      why: "Decimal GB = 10<sup>9</sup> bytes (drive manufacturers); binary GiB = 2<sup>30</sup> bytes (Windows, RAM). The binary unit is about 7.4% larger, so the same drive shows a smaller number." }
  ],

  refs: [
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Unit 3 <i>Inside the system</i> (p. 11); Unit 4 <i>Buying a computer</i> (p. 16); Unit 8 <i>Choosing a printer</i> (p. 37; comparatives).",
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 38 <i>Qualifying and comparing</i> (p. 86).",
    "Markel, M., &amp; Selber, S. A. (2025). <i>Technical Communication</i> (14th ed.). Macmillan Learning. Used: Ch. 12 <i>Creating Graphics</i>.",
    "Myers, T., &amp; Buchanan, J. (2025). <i>English for IT Communication</i>. Routledge. Used: Ch. 2 <i>Design Principles in IT</i>."
  ],
  refsNote: "NovaBook 14, Orion 16 and Atlas 13 are fictional models; all specification tables, prices, profiles and exercises are original teaching materials."
};
