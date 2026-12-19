export default function GuideApp() {
  const shortcuts = [
    { keys: "Double-click / Enter", desc: "Open desktop files or folders" },
    { keys: "Space (Finder)", desc: "Quick Look / open Resume.pdf inside OS" },
    { keys: "Cmd / Ctrl + K", desc: "Open Spotlight Search" },
    { keys: "Drag Title Bar", desc: "Move any open window smoothly" },
    { keys: "Drag Edges / Corners", desc: "Resize window (min 360×260)" },
    { keys: "Double-click Title Bar", desc: "Toggle maximize / restore" },
    { keys: "Option + Green Button", desc: "Toggle Full Screen (Esc or top edge exits)" },
    { keys: "Cmd / Ctrl + W / M", desc: "Close or minimize focused window" },
    { keys: "Calendar: 1–4 / T / Arrows", desc: "Switch Day/Week/Month/Year, Today, navigate" },
    { keys: "PDF Viewer: + / - / Arrows", desc: "Zoom, step pages, Home/End, Esc to close" },
  ];

  return (
    <div className="os-scroll p-6 space-y-4 bg-[var(--bg)] text-[13px] text-[var(--text)] h-full overflow-y-auto">
      <div>
        <h2 className="text-[16px] font-semibold text-[var(--text)]">
          Portfolio Guide &amp; Keyboard Shortcuts
        </h2>
        <p className="text-[12px] text-[var(--text-2)]">
          Desktop navigation shortcuts and built-in controls
        </p>
      </div>

      <div className="space-y-2">
        {shortcuts.map((item) => (
          <div
            key={item.keys}
            className="os-card px-3.5 py-2.5 flex items-center justify-between gap-4 text-[13px]"
          >
            <span className="text-[var(--text)]">{item.desc}</span>
            <kbd className="os-tag font-sans shrink-0">{item.keys}</kbd>
          </div>
        ))}
      </div>
    </div>
  );
}
