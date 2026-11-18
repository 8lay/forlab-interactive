  /* ------------------------------------------------------------------ icons */
  var P = {
    book: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M9 8h6M9 12h6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
    code: '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
    window: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9.5h17"/>',
    doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M10 12h5M10 16h5"/>',
    cap: '<path d="M3 9.5l9-4.5 9 4.5-9 4.5z"/><path d="M7 12v4.5c2.8 2 7.2 2 10 0V12"/>',
    chat: '<path d="M5 5.5h14v10h-8l-4 3.5v-3.5H5z"/>',
    case: '<rect x="3.5" y="8" width="17" height="11" rx="2"/><path d="M9 8V5.5h6V8"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    cut: '<circle cx="7" cy="7" r="2.5"/><circle cx="7" cy="17" r="2.5"/><path d="M9 8.5L20 17M9 15.5L20 7"/>',
    repeat: '<path d="M5 11V9a3 3 0 0 1 3-3h10M15 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H6M9 21l-3-3 3-3"/>',
    question: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.1 1-1.1 1.8M12 16.6v.1"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5"/>',
    users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.6-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="9" r="2.3"/><path d="M16.5 14.5c2.3.1 3.6 1.4 4 4"/>',
    home: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5v10h11v-10"/>',
    exit: '<path d="M10 4.5H5.5v15H10M14 8l4 4-4 4M9.5 12H18"/>',
    bulb: '<path d="M12 3.5a5.5 5.5 0 0 0-3.4 9.8c.6.5.9 1.2.9 2v.7h5v-.7c0-.8.3-1.5.9-2A5.5 5.5 0 0 0 12 3.5zM9.8 19.5h4.4"/>',
    warn: '<path d="M12 4.5l8.5 14.5h-17z"/><path d="M12 10v4M12 16.4v.1"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
    pencil: '<path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5zM14 7l3 3"/>',
    list: '<path d="M9 7h10M9 12h10M9 17h10M5 7h.1M5 12h.1M5 17h.1"/>',
    tag: '<path d="M4 4.5h7.5l8 8-7 7-8-8z"/><circle cx="8" cy="8.5" r="1.2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5V6M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>',
    pin: '<path d="M12 21s6-5.6 6-10.5a6 6 0 0 0-12 0C6 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2"/>',
    star: '<path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z"/>',
    shield: '<path d="M12 3.5l7 2.5v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z"/>',
    headset: '<path d="M5 14v-2a7 7 0 0 1 14 0v2"/><rect x="3.5" y="13" width="3.5" height="5.5" rx="1.2"/><rect x="17" y="13" width="3.5" height="5.5" rx="1.2"/>',
    db: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v11c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-11M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
    net: '<rect x="9.5" y="3.5" width="5" height="4.5" rx="1"/><rect x="3.5" y="16" width="5" height="4.5" rx="1"/><rect x="15.5" y="16" width="5" height="4.5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
    chart: '<path d="M4.5 19.5h15M7.5 16v-4M12 16V7M16.5 16v-6"/>',
    bug: '<ellipse cx="12" cy="13.5" rx="4.5" ry="5.5"/><path d="M9.5 8.5a2.5 2.5 0 0 1 5 0M3.5 13h4M16.5 13h4M5 7.5l3 2.5M19 7.5l-3 2.5M5 19.5l3-2.5M19 19.5l-3-2.5"/>',
    wrench: '<path d="M15 4.5a4.5 4.5 0 0 0-4.3 5.9L4.5 16.6v2.9h2.9l6.2-6.2A4.5 4.5 0 0 0 19.5 9l-3 3-2.5-2.5 3-3A4.5 4.5 0 0 0 15 4.5z"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    chip: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5"/>',
    drive: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 14.5h16M16.5 17h.1"/>',
    plug: '<path d="M9 3.5v5M15 3.5v5M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0zM12 17v3.5"/>',
    printer: '<path d="M7 9V4.5h10V9"/><rect x="4" y="9" width="16" height="7.5" rx="1.5"/><path d="M7 14h10v5.5H7z"/>',
    keyboard: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10.5h.1M11 10.5h.1M15 10.5h.1M8 14h8"/>',
    monitor: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="1.5"/><path d="M9 20h6M12 16v4"/>',
    sound: '<path d="M4.5 10v4h3l4.5 3.5v-11L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    ruler: '<rect x="3" y="8.5" width="18" height="7" rx="1"/><path d="M7 8.5v3M11 8.5v3M15 8.5v3"/>',
    compare: '<path d="M12 4v16M5 20h14M5 8h14M5 8l-2 6h4zM19 8l-2 6h4z"/>',
    trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6H5c0 2.5 1.2 4 3 4.5M16 6h3c0 2.5-1.2 4-3 4.5M12 13.5V17M8.5 20h7"/>',
    phone: '<rect x="7.5" y="3.5" width="9" height="17" rx="2"/><path d="M11 17.5h2"/>',
    folder: '<path d="M3.5 6.5h6l2 2.5h9v10.5h-17z"/>',
    play: '<path d="M8 5.5l10 6.5-10 6.5z"/>',
    layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5zM3.5 12.5L12 17l8.5-4.5"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5l4.5 4.5"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    save: '<path d="M5 4.5h11l3.5 3.5v11.5H5z"/><path d="M8 4.5V9h7V4.5M8 19.5v-6h8v6"/>',
    block: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    wifi: '<path d="M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.5a3 3 0 0 1 4 0M12 19.5v.1"/>',
    formula: '<path d="M9.5 3.5h5M10 3.5v6L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9.5v-6M7.5 15h9"/>',
    bolt: '<path d="M13 3.5L5.5 13.5H12l-1 7 7.5-10H12z"/>',
    hash: '<path d="M9 4.5L7.5 19.5M16.5 4.5L15 19.5M4.5 9.5h15M4 14.5h15"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    up: '<path d="M6 14.5l6-6 6 6"/>',
    down: '<path d="M6 9.5l6 6 6-6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  var EMOJI = {
    "📚": "book", "✅": "check", "💻": "laptop", "⌨": "keyboard", "🪟": "window", "📖": "doc", "🎓": "cap", "💬": "chat", "💼": "case",
    "👉": "arrow", "✂": "cut", "🔁": "repeat", "❓": "question", "🧑‍💻": "code", "🙂": "user", "🚪": "exit", "🏠": "home",
    "🔒": "lock", "💾": "save", "🔄": "repeat", "⛔": "block", "📡": "wifi", "⚙": "gear", "🖥": "monitor", "🧩": "grid", "🔗": "link",
    "🗣": "sound", "🎧": "headset", "🗄": "db", "🛡": "shield", "📊": "chart", "🐞": "bug", "🖧": "net", "🌐": "globe", "🛠": "wrench",
    "🤝": "users", "🌟": "star", "🙋": "user", "🔍": "search", "👋": "chat", "☑": "check", "🧠": "bulb", "⚡": "bolt", "🔌": "plug",
    "🖨": "printer", "✍": "pencil", "🏷": "tag", "📍": "pin", "✨": "star", "🧪": "formula", "💡": "bulb", "⚠": "warn", "ℹ": "info",
    "📝": "list", "⏱": "clock", "📏": "ruler", "⚖": "compare", "🏆": "trophy", "🔊": "sound", "🔧": "wrench", "📁": "folder",
    "▶": "play", "📱": "phone", "🔢": "hash", "🔤": "Aa", "🔠": "Aa", "★": "star", "✓": "check"
  };
  function svg(name) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || P.info) + "</svg>"; }
  function ico(x) {
    if (x == null || x === "") return "";
    var k = String(x).replace(/️/g, "");
    if (P[k]) return svg(k);
    var m = EMOJI[k];
    if (m) return P[m] ? svg(m) : m;
    return k;
  }

