window.LECTURE = {
  code: "4.1", week: 4,
  short: "Number systems terminology",
  title: "Number systems terminology: decimal, binary, octal, and hexadecimal",
  intro: "Colour codes, IP addresses, file permissions, memory addresses: computing is full of numbers that are not written in ordinary decimal. Learn the words to name, read and explain them.",
  words: ["0x2F", "1011₂", "base 16", "bit", "#FF0000", "place value", "chmod 755", "2⁸"],
  outcomes: [
    "<b>Define</b> key terms: number system, base, digit, bit, place value, power.",
    "<b>Compare</b> decimal, binary, octal and hexadecimal: base, digits and uses.",
    "<b>Explain</b> place value in decimal and binary.",
    "<b>Say</b> numbers, powers and notations aloud correctly.",
    "<b>Use</b> word parts and sentence patterns to describe number systems."
  ],
  prev: { href: "../lecture-3-3/", label: "Lecture 3.3" },
  next: null,

  scenes: [
    {
      extra: true, nav: "Warm-up", kicker: "Warm-up · Pairs · 3 min", title: "Numbers you see in computing",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Look at the five examples.", "Where would you see each one?", "Which ones are <b>not</b> normal decimal numbers? How do you know?" ],
          foot: "<b>Expected output:</b> a place and a guess for each example. Guess first, then tap to check." },
        { t: "reveal", style: "msg", cta: "Which system?", items: [
          { q: "#1F4E79 (in a web page's style sheet)", a: "<b>Hexadecimal</b> — a colour code. The # sign and the letters (F, E) show that it is hex." },
          { q: "192.168.1.10 (on a Wi-Fi router label)", a: "<b>Decimal</b> — an address made of four decimal numbers separated by dots. It uses only the digits 0–9." },
          { q: "chmod 755 (in a Linux terminal)", a: "<b>Octal</b> — a file-permission code in Linux. Octal uses only the digits 0–7." },
          { q: "01001000 01101001 (in a textbook)", a: "<b>Binary</b> — only the digits 0 and 1, in groups of eight bits." },
          { q: "0x7FFF (in C or Python code)", a: "<b>Hexadecimal</b> — the prefix 0x in code means hex." }
        ] },
        { t: "p", html: "<small><i>The slide gives the examples only; these answers follow the rules taught later in this lecture.</i></small>" }
      ]
    },
    {
      nav: "Key terms", kicker: "Vocabulary", title: "Key terms for number systems",
      blocks: [
        { t: "table", head: ["Term", "Meaning", "Example"], rows: [
          ["number system", "a way of writing numbers with a fixed set of digits", "decimal, binary"],
          ["base (radix)", "how many different digits a system uses", "binary is base 2"],
          ["digit", "one symbol in a number", "7 in 375"],
          ["bit (binary digit)", "one digit in binary: 0 or 1", "1011 has 4 bits"],
          ["place value", "the value of a position in a number", "the 5 in 352 means 50"],
          ["power (exponent)", "how many times a number is multiplied by itself", "2³ = 2 × 2 × 2 = 8"],
          ["notation", "the way a number is written to show its base", "1011₂ · 0b1011 · 0x2F · 17₈"]
        ] },
        { t: "cards", cols: 2, items: [
          { icon: "🔢", title: "Note: 0x2F", tone: "sun", html: "Say <i>“zero X two F”</i> (or <i>“hexadecimal two F”</i>). <b>0x</b> means the number is written in hexadecimal (base 16)." },
          { icon: "🔢", title: "Note: 0b1011", tone: "mint", html: "<b>0b</b> means the number is written in binary (base 2). <b>1011</b> is the binary number." }
        ] }
      ]
    },
    {
      nav: "Four number systems", kicker: "Compare", title: "Four number systems",
      blocks: [
        { t: "table", head: ["System", "Base", "Digits", "255 is written…", "Where we see it"], rows: [
          ["Decimal", "10", "0–9", "255", "everyday numbers: prices, marks, dates"],
          ["Binary", "2", "0, 1", "11111111", "inside the computer: all data is stored and processed as bits"],
          ["Octal", "8", "0–7", "377", "file permissions in Linux (<span class='mono'>chmod 755</span>)"],
          ["Hexadecimal (hex)", "16", "0–9, A–F", "FF", "colour codes (#FF0000), memory addresses, error codes"]
        ] },
        { t: "callout", tone: "tip", icon: "🔠", title: "Hex digits", list: [
          "A = 10 · B = 11 · C = 12 · D = 13 · E = 14 · F = 15",
          "<b>0x</b> in code = hex: <span class='mono'>0xFF</span>",
          "<b>#</b> in colour codes = hex: <span class='mono'>#FF0000</span> = red" ] }
      ]
    },
    {
      nav: "Place value", kicker: "What each position is worth", title: "Place value",
      blocks: [
        { t: "sub", html: "Decimal (base 10): 352" },
        { t: "table", plain: true, head: ["10²", "10¹", "10⁰"], rows: [
          ["100", "10", "1"],
          ["<b>3</b>", "<b>5</b>", "<b>2</b>"]
        ] },
        { t: "p", html: "3 × 100 + 5 × 10 + 2 × 1 = <b>352</b>" },
        { t: "sub", html: "Binary (base 2): 1011" },
        { t: "table", plain: true, head: ["2³", "2²", "2¹", "2⁰"], rows: [
          ["8", "4", "2", "1"],
          ["<b>1</b>", "<b>0</b>", "<b>1</b>", "<b>1</b>"]
        ] },
        { t: "p", html: "1 × 8 + 0 × 4 + 1 × 2 + 1 × 1 = <b>11</b> in decimal" },
        { t: "callout", tone: "info", title: "How it works", list: [
          "Each position has a <b>place value</b>.",
          "Place value = the base to the power of the position, counting from 0 on the right.",
          "In binary, each place value is twice the one to its right: 1, 2, 4, 8, 16…",
          "Hex: 2F = 2 × 16 + 15 = 47.",
          "The rightmost bit is the <b>least significant bit (LSB)</b>; the leftmost is the <b>most significant bit (MSB)</b>." ] },
        { t: "sub", html: "Try it: flip the bits", hint: "Tap a bit to switch it between 0 and 1 and watch the value change." },
        { t: "bits", start: "00001011" }
      ]
    },
    {
      nav: "Saying numbers aloud", kicker: "Pronunciation", title: "Saying numbers aloud",
      blocks: [
        { t: "p", html: "Say each one aloud first, then tap to check." },
        { t: "reveal", cta: "Say it", items: [
          { n: "🔊", q: "1011₂", a: "<b>one-zero-one-one, base two</b> (not <span class='bad'>one thousand and eleven</span>)" },
          { n: "🔊", q: "0x2F", a: "<b>hex two-F</b>" },
          { n: "🔊", q: "#FF0000", a: "<b>hash F-F-zero-zero-zero-zero</b>" },
          { n: "🔊", q: "chmod 755", a: "<b>C-H-mod seven-five-five</b>" },
          { n: "🔊", q: "2⁸", a: "<b>two to the power of eight</b> / <b>two to the eighth</b>" },
          { n: "🔊", q: "10² · 10³", a: "<b>ten squared</b> · <b>ten cubed</b>" },
          { n: "🔊", q: "1,024", a: "<b>one thousand and twenty-four</b>" }
        ] },
        { t: "callout", tone: "tip", icon: "🗣️", title: "Pronunciation", list: [
          "<b>BI</b>nary /ˈbaɪnəri/", "<b>OC</b>tal /ˈɒktl/", "hexa<b>DE</b>cimal /ˌheksəˈdesɪml/", "<b>DE</b>cimal /ˈdesɪml/",
          "In binary, say <i>zero</i>, not <i>oh</i>." ] }
      ]
    },
    {
      nav: "Word parts", kicker: "Language focus", title: "Word parts and useful sentences",
      blocks: [
        { t: "builder", key: [["word part", "prefix"]], items: [
          { parts: [["bi-", "prefix"]], result: "two", meaning: "→ binary, bit" },
          { parts: [["oct-", "prefix"]], result: "eight", meaning: "→ octal, octet (octet = 8 bits, in networking)" },
          { parts: [["deci-", "prefix"]], result: "ten", meaning: "→ decimal" },
          { parts: [["hexa-", "prefix"], ["deci-", "prefix"]], result: "6 + 10 = 16", meaning: "→ hexadecimal (hexa- = six)" }
        ] },
        { t: "p", html: "<b>-ary / -al</b> → adjectives: <i>binary, octal</i>." },
        { t: "sub", html: "Useful sentences" },
        { t: "list", items: [
          "Binary <b>uses only</b> two digits: 0 and 1.",
          "In hex, A–F <b>represent</b> the values 10 to 15.",
          "Each position <b>is worth twice as much as</b> the position to its right.",
          "One hex digit <b>corresponds to</b> four bits.",
          "Hex <b>is often used as</b> a short form of binary." ] },
        { t: "callout", tone: "warn", title: "number vs digit", html: "352 is a three-<b>digit</b> <b>number</b>. A <b>figure</b> is a written number in a text (<i>sales figures</i>)." }
      ]
    },
    {
      nav: "Identify and complete", kicker: "Guided practice · Pairs · 5 min", title: "Practice: identify and complete",
      blocks: [
        { t: "sub", html: "A. Which system?", hint: "Decide, and say how you know." },
        { t: "pick", items: [
          { q: "<span class='mono'>0x1A</span>", options: ["decimal", "binary", "octal", "hex"], answer: 3, why: "<b>hex</b>: the prefix 0x, and the letter A." },
          { q: "<span class='mono'>0b1101</span>", options: ["decimal", "binary", "octal", "hex"], answer: 1, why: "<b>binary</b>: the prefix 0b." },
          { q: "<span class='mono'>#00FF00</span>", options: ["decimal", "binary", "octal", "hex"], answer: 3, why: "<b>hex</b>: a colour code with #." },
          { q: "<span class='mono'>1010₂</span>", options: ["decimal", "binary", "octal", "hex"], answer: 1, why: "<b>binary</b>: the subscript 2." },
          { q: "<span class='mono'>644</span> in <span class='mono'>chmod 644</span>", options: ["decimal", "binary", "octal", "hex"], answer: 2, why: "<b>octal</b>: chmod permission codes are octal." },
          { q: "<span class='mono'>9F</span>", options: ["decimal", "binary", "octal", "hex"], answer: 3, why: "<b>hex</b>: the letter F." },
          { q: "<span class='mono'>250₁₀</span>", options: ["decimal", "binary", "octal", "hex"], answer: 0, why: "<b>decimal</b>: the subscript 10." },
          { q: "<span class='mono'>17₈</span>", options: ["decimal", "binary", "octal", "hex"], answer: 2, why: "<b>octal</b>: the subscript 8." }
        ] },
        { t: "sub", html: "B. Complete the sentences" },
        { t: "type", placeholder: "Your answer", items: [
          { q: "Binary is base ___ .", answers: ["2", "two"], why: "Binary is base <b>2</b>." },
          { q: "In hex, the letter ___ represents 12.", answers: ["c"], why: "<b>C</b> = 12 (A = 10, B = 11, C = 12)." },
          { q: "One hex digit corresponds to ___ bits.", answers: ["four", "4"], why: "<b>four</b> bits." },
          { q: "Binary place values: 1, 2, 4, 8, ___ .", answers: ["16", "sixteen"], why: "<b>16</b>: each place value is twice the one before." }
        ] }
      ]
    },
    {
      nav: "Reading: why binary?", kicker: "Reading · Individual · 7 min", title: "Reading: why do computers use binary?",
      blocks: [
        { t: "reading", label: "Reading text (original, written for this course) · about 190 words", paras: [
          "<span class='pn'>1</span>Humans normally count in decimal, a base-10 system that uses ten digits, 0 to 9. Computers, however, work in binary, a base-2 system with only two digits: 0 and 1. Each binary digit is called a bit.",
          "<span class='pn'>2</span>The reason is physical. Inside a processor, billions of tiny transistors act as switches, and a switch has two states: on or off. It is much easier and more reliable to detect two states than ten different voltage levels, so electronic circuits use binary to represent all data, from numbers and text to images and sound.",
          "<span class='pn'>3</span>Binary numbers quickly become long and difficult for people to read. For example, the decimal number 200 is 11001000 in binary. For this reason, programmers often use hexadecimal, a base-16 system. Because 16 is 2 to the power of 4, one hexadecimal digit represents exactly four bits, so 11001000 can be written as C8.",
          "<span class='pn'>4</span>Octal, a base-8 system, was common in early computers. Today it is used mainly for file permissions in Linux and other Unix-like systems, where a code such as 755 shows who can read, write or run a file."
        ] },
        { t: "sub", html: "A. True, False or Not Given?" },
        { t: "pick", items: [
          { q: "A bit can have ten different values.", options: ["True", "False", "Not given"], answer: 1, why: "<b>False:</b> a bit is a binary digit, so it has only two values: 0 or 1 (paragraph 1)." },
          { q: "Transistors work like switches.", options: ["True", "False", "Not given"], answer: 0, why: "<b>True:</b> <i>billions of tiny transistors act as switches</i> (paragraph 2)." },
          { q: "Programmers use hex because computers cannot process binary.", options: ["True", "False", "Not given"], answer: 1, why: "<b>False:</b> computers work in binary. Programmers use hex because binary numbers are long and difficult for <b>people</b> to read (paragraph 3)." },
          { q: "One hex digit represents four bits.", options: ["True", "False", "Not given"], answer: 0, why: "<b>True:</b> <i>one hexadecimal digit represents exactly four bits</i> (paragraph 3)." },
          { q: "Octal is used by most modern processors.", options: ["True", "False", "Not given"], answer: 2, why: "<b>Not given:</b> the text says octal was common in early computers and is used today mainly for file permissions; it says nothing about modern processors using octal." }
        ] },
        { t: "sub", html: "B. Vocabulary and numbers" },
        { t: "type", placeholder: "One word from paragraph 2", items: [
          { q: "Find a word meaning <i>able to be trusted to work well</i> (para. 2).", answers: ["reliable"], why: "<b>reliable</b>: <i>much easier and more reliable to detect two states</i>." },
          { q: "Find a word meaning <i>conditions, e.g. on or off</i> (para. 2).", answers: ["states", "state"], why: "<b>states</b>: <i>a switch has two states: on or off</i>." }
        ] },
        { t: "reveal", items: [
          { n: "3", q: "Split 11001000 into two groups of four bits. Which hex digits are they?", a: "<b>1100</b> and <b>1000</b>. 1100 = 8 + 4 = 12 = <b>C</b>; 1000 = <b>8</b>. So 11001000 = <b>C8</b> (and C8 = 12 × 16 + 8 = 200)." }
        ] },
        { t: "p", html: "<small><i>This deck has no answer slide for the reading; these answers are worked out from the text itself.</i></small>" }
      ]
    },
    {
      extra: true, nav: "Mini-explanations", kicker: "Speaking · Pairs · 6 min", title: "Speaking: mini-explanations",
      blocks: [
        { t: "callout", tone: "todo", title: "What to do", steps: [
          "Choose two questions.", "Answer each in 30–45 seconds, with an example.", "Your partner asks one follow-up question. Then swap." ],
          foot: "<b>Expected output:</b> two short explanations each." },
        { t: "reveal", cta: "Ideas from this lecture", items: [
          { q: "What is a bit?", a: "A binary digit: one digit in binary, 0 or 1. For example, 1011 has 4 bits." },
          { q: "What is place value?", a: "The value of a position in a number: the 5 in 352 means 50. It is the base to the power of the position, counting from 0 on the right." },
          { q: "Why do computers use binary?", a: "Transistors act as switches with two states, on or off. It is easier and more reliable to detect two states than ten voltage levels." },
          { q: "Where is octal used today?", a: "Mainly for file permissions in Linux and other Unix-like systems, e.g. <span class='mono'>chmod 755</span>." },
          { q: "What does base 16 mean?", a: "The system uses 16 different digits: 0–9 and A–F, where A–F represent the values 10 to 15." },
          { q: "What do MSB and LSB mean?", a: "Most significant bit (the leftmost bit) and least significant bit (the rightmost bit)." },
          { q: "Why are colour codes written in hex?", a: "Hex is a short form of binary: one hex digit corresponds to four bits, so a code such as #FF0000 is much shorter than the same value in binary." },
          { q: "How do you say 0x2F and 2⁸?", a: "<i>hex two-F</i> (or <i>zero X two F</i>) and <i>two to the power of eight</i> (or <i>two to the eighth</i>)." }
        ] }
      ]
    },
    {
      nav: "Summary", kicker: "Wrap-up", title: "Summary and exit question",
      blocks: [
        { t: "list", items: [
          "Base = number of digits: decimal 10, binary 2, octal 8, hex 16.",
          "Hex digits A–F = 10–15; <span class='mono'>0x</span> and <span class='mono'>#</span> show hex.",
          "Place value = base to the power of the position: binary 1, 2, 4, 8…",
          "Say binary digit by digit: <i>one-zero-one-one, base two</i>.",
          "One hex digit corresponds to four bits." ] },
        { t: "cards", cols: 2, items: [
          { icon: "🚪", title: "Exit question", tone: "dark", html: "In two sentences, explain why programmers often write binary numbers in hexadecimal." },
          { icon: "🏠", title: "After class", tone: "sun", list: [
            "Revise the key terms and the four systems table.",
            "Optional: PEU ICT Unit 33 Prefixes (p. 76) for <i>bi-, deci-, oct-</i>.",
            "Next: 4.2 Bits, bytes and simple conversions." ] }
        ] }
      ]
    }
  ],

  quiz: [
    { q: "Binary is a base-___ system.",
      options: ["2", "8", "10", "16"], answer: 0,
      why: "Binary uses only two digits, 0 and 1, so it is base 2." },
    { q: "Which digit is <b>not</b> used in octal?",
      options: ["0", "5", "8", "7"], answer: 2,
      why: "Octal is base 8 and uses the digits 0–7, so there is no digit 8." },
    { q: "In hexadecimal, F represents…",
      options: ["14", "15", "16", "6"], answer: 1,
      why: "A = 10, B = 11, C = 12, D = 13, E = 14, F = 15." },
    { q: "The prefix <code>0x</code> shows that a number is in…",
      options: ["binary", "octal", "decimal", "hexadecimal"], answer: 3,
      why: "0x in code = hexadecimal (0b = binary)." },
    { q: "How do you say 2⁸?",
      options: ["two eight", "two times eight", "two to the power of eight", "eight squared"], answer: 2,
      why: "<i>two to the power of eight</i> (or <i>two to the eighth</i>)." },
    { q: "1110₂ in decimal is…",
      options: ["14", "13", "1110", "12"], answer: 0,
      why: "1 × 8 + 1 × 4 + 1 × 2 + 0 × 1 = 14." },
    { q: "How do you say 1011₂ aloud?",
      options: ["one thousand and eleven", "one-zero-one-one, base two", "ten eleven", "one-oh-one-one"], answer: 1,
      why: "Say binary digit by digit, with <i>zero</i> (not <i>oh</i>): <i>one-zero-one-one, base two</i>." },
    { q: "One hexadecimal digit corresponds to how many bits?",
      options: ["two", "four", "eight", "sixteen"], answer: 1,
      why: "16 is 2 to the power of 4, so one hex digit represents exactly four bits." },
    { q: "According to the reading, why do computers use binary?",
      options: ["Binary numbers are shorter than decimal numbers.", "Transistors act as switches with two states, and two states are easier and more reliable to detect.", "Humans find binary easier to read.", "Binary was invented for file permissions."], answer: 1,
      why: "A switch has two states: on or off. Detecting two states is easier and more reliable than detecting ten voltage levels." },
    { q: "In the number 352, what is the place value of the digit 5?",
      options: ["5", "10 — so the 5 means 50", "100 — so the 5 means 500", "2"], answer: 1,
      why: "The 5 is in the 10¹ position: 5 × 10 = 50." }
  ],

  refs: [
    "Esteras, S. R., &amp; Marco Fabre, E. (2007). <i>Professional English in Use ICT</i>. Cambridge University Press. Used: Unit 8 <i>Processing</i>, C <i>Units of memory</i> (p. 26), for <i>bit</i>; Unit 33 <i>Prefixes</i> (p. 76), for word parts.",
    "Esteras, S. R. (2008). <i>Infotech: English for Computer Users</i> (4th ed.). Cambridge University Press. Used: Glossary (p. 156); Acronyms and abbreviations (p. 168)."
  ],
  refsNote: "None of the prescribed references has a unit on number systems, so the explanations, place-value diagram, reading text and exercises in this lecture are original teaching materials."
};
