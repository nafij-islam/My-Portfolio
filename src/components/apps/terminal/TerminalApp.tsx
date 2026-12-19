"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Terminal as TerminalIcon } from "lucide-react";

import { usePublicAboutData } from "@/components/os/OSDataContext";
import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { ACCENT_PRESETS, APP_TITLES } from "@/components/os/os-config";
import { profile, socialLinks } from "@/data/profile";
import { projects } from "@/data/projects";
import { services } from "@/data/services";
import { skillCategories } from "@/data/skills";
import {
  useOSStore,
  type OSAccentId,
  type OSAppId,
} from "@/store/os-store";

interface TerminalEntry {
  id: string;
  command?: string;
  lines: Array<{
    text: string;
    tone?: "default" | "accent" | "success" | "muted" | "error";
  }>;
}

const COMMAND_LIST = [
  "help",
  "whoami",
  "about",
  "skills",
  "projects",
  "services",
  "contact",
  "resume",
  "cat",
  "clear",
  "open",
  "theme",
  "ai",
] as const;

const APP_ALIASES: Record<string, OSAppId> = {
  finder: "finder",
  services: "launchpad",
  launchpad: "launchpad",
  about: "notes",
  notes: "notes",
  assistant: "messages",
  messages: "messages",
  ai: "messages",
  voice: "messages",
  mail: "mail",
  contact: "mail",
  hire: "mail",
  projects: "photos",
  photos: "photos",
  spotify: "spotify",
  music: "spotify",
  calendar: "calendar",
  book: "calendar",
  call: "calendar",
  weather: "weather",
  forecast: "weather",
  clock: "clock",
  time: "clock",
  worldclock: "clock",
  preview: "preview",
  quickview: "preview",
  testimonials: "preview",
  reviews: "preview",
  terminal: "terminal",
  skills: "settings",
  settings: "settings",
  preferences: "settings",
  linkedin: "linkedin",
  trash: "trash",
  resume: "resume",
  guide: "guide",
};

const OPEN_TARGETS = Object.keys(APP_ALIASES);

const WELCOME_ENTRY: TerminalEntry = {
  id: "welcome",
  lines: [
    {
      text: "Nafij OS Terminal — Interactive Portfolio Shell",
      tone: "accent",
    },
    {
      text: 'Type "help" to list commands. Supports Tab autocomplete & Up/Down history.',
      tone: "muted",
    },
  ],
};

function makeId(): string {
  return `term-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const MOBILE_QUICK_COMMANDS = [
  "help",
  "whoami",
  "projects",
  "skills",
  "services",
  "contact",
  "resume",
  "clear",
] as const;

export default function TerminalApp() {
  const isMobileOS = useIsMobileOS();
  const aboutData = usePublicAboutData();
  const theme = useOSStore((s) => s.theme);
  const accent = useOSStore((s) => s.accent);
  const openApp = useOSStore((s) => s.openApp);
  const openSettingsTab = useOSStore((s) => s.openSettingsTab);
  const setTheme = useOSStore((s) => s.setTheme);
  const setAccent = useOSStore((s) => s.setAccent);
  const askAssistantQuestion = useOSStore((s) => s.askAssistantQuestion);

  const [entries, setEntries] = useState<TerminalEntry[]>([WELCOME_ENTRY]);
  const [inputValue, setInputValue] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [draftBeforeHistory, setDraftBeforeHistory] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries]);

  const appendEntry = (entry: Omit<TerminalEntry, "id">) => {
    setEntries((prev) => [...prev, { id: makeId(), ...entry }]);
  };

  const executeCommand = (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      appendEntry({ command: "", lines: [] });
      return;
    }

    setCommandHistory((prev) => [...prev, trimmed]);
    setHistoryIndex(-1);
    setDraftBeforeHistory("");

    const spaceIdx = trimmed.indexOf(" ");
    const cmd = (spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx)).toLowerCase();
    const arg = spaceIdx === -1 ? "" : trimmed.slice(spaceIdx + 1).trim();

    switch (cmd) {
      case "help": {
        appendEntry({
          command: trimmed,
          lines: [
            { text: "Available Commands:", tone: "accent" },
            { text: "  help              Show this command directory" },
            { text: "  whoami            Display developer identity & availability" },
            { text: "  about             Read concise bio, languages & location" },
            { text: "  skills            List technical skill categories" },
            { text: "  projects          List featured & portfolio projects" },
            { text: "  services          List 6 available engineering services" },
            { text: "  contact           Show email, WhatsApp, GitHub & LinkedIn" },
            { text: "  resume            Open Resume.pdf inside the PDF Viewer" },
            { text: "  cat <target>      Inspect resume / about / contact (e.g. cat resume)" },
            { text: "  open <app>        Launch an OS window (e.g. open projects)" },
            { text: "  theme [mode]      Toggle dark/light or set accent color" },
            { text: "  ai <question>     Ask Nafij's AI Assistant in Text Chat" },
            { text: "  clear             Clear terminal output" },
          ],
        });
        return;
      }

      case "whoami": {
        appendEntry({
          command: trimmed,
          lines: [
            { text: `${profile.name} (${profile.heroSubtitle})`, tone: "accent" },
            { text: `Location: ${profile.location}` },
            { text: `Status:   ${profile.availabilityLabel}`, tone: "success" },
          ],
        });
        return;
      }

      case "about": {
        appendEntry({
          command: trimmed,
          lines: [
            { text: aboutData.intro.shortIntro },
            {
              text: `Languages: ${aboutData.intro.languages
                .map((l) => `${l.language} (${l.proficiency})`)
                .join(", ")}`,
              tone: "muted",
            },
            {
              text: 'Tip: run "open notes" to view the full interactive About window.',
              tone: "accent",
            },
          ],
        });
        return;
      }

      case "skills": {
        appendEntry({
          command: trimmed,
          lines: [
            ...skillCategories.map((cat) => ({
              text: `• ${cat.name}: ${cat.skills.map((s) => `${s.name} (${s.level}%)`).join(", ")}`,
            })),
            {
              text: 'Tip: run "open skills" to search & inspect animated skill bars.',
              tone: "accent",
            },
          ],
        });
        return;
      }

      case "projects": {
        appendEntry({
          command: trimmed,
          lines: [
            ...projects.map((p, idx) => ({
              text: `${String(idx + 1).padStart(2, "0")}. ${p.title} [${p.category}]${
                p.liveUrl && p.liveUrl !== "#" ? ` — ${p.liveUrl}` : ""
              }`,
            })),
            {
              text: 'Tip: run "open projects" to inspect full case studies.',
              tone: "accent",
            },
          ],
        });
        return;
      }

      case "services": {
        appendEntry({
          command: trimmed,
          lines: [
            ...services.map((s, idx) => ({
              text: `${idx + 1}. ${s.title} — ${s.features.join(" · ")}`,
            })),
            {
              text: 'Tip: run "open services" to open Services Launchpad.',
              tone: "accent",
            },
          ],
        });
        return;
      }

      case "contact": {
        const github = socialLinks.find((s) => s.id === "github")?.href ?? "";
        const linkedin = socialLinks.find((s) => s.id === "linkedin")?.href ?? "";
        appendEntry({
          command: trimmed,
          lines: [
            { text: `Email:    ${profile.email}`, tone: "accent" },
            { text: `WhatsApp: ${profile.whatsappUrl}`, tone: "success" },
            { text: `GitHub:   ${github}` },
            { text: `LinkedIn: ${linkedin}` },
            { text: 'Tip: run "open mail" to compose a message directly.', tone: "muted" },
          ],
        });
        return;
      }

      case "resume": {
        openApp("resume");
        appendEntry({
          command: trimmed,
          lines: [
            {
              text: `Opened ${profile.resumeFilename} in PDF Viewer (${profile.resumeUrl})`,
              tone: "success",
            },
          ],
        });
        return;
      }

      case "cat": {
        const sub = arg.toLowerCase();
        if (!sub || sub === "resume" || sub === "resume.pdf" || sub === "cv") {
          openApp("resume");
          appendEntry({
            command: trimmed,
            lines: [
              { text: `${profile.name} — ${profile.heroSubtitle}`, tone: "accent" },
              { text: `File: ${profile.resumeFilename} (${profile.resumeUrl})` },
              {
                text: `Summary: React, Next.js, TypeScript, Shopify Liquid, Bubble.io SaaS.`,
              },
              { text: "Opened PDF Viewer window inside Nafij OS.", tone: "success" },
            ],
          });
          return;
        }
        if (sub === "about") {
          appendEntry({
            command: trimmed,
            lines: [{ text: aboutData.intro.shortIntro }],
          });
          return;
        }
        if (sub === "contact") {
          appendEntry({
            command: trimmed,
            lines: [
              { text: `Email: ${profile.email}`, tone: "accent" },
              { text: `WhatsApp: ${profile.whatsappUrl}` },
            ],
          });
          return;
        }
        appendEntry({
          command: trimmed,
          lines: [
            { text: `cat: ${arg}: No such file or alias`, tone: "error" },
            { text: "Try: cat resume | cat about | cat contact", tone: "muted" },
          ],
        });
        return;
      }

      case "clear": {
        setEntries([]);
        return;
      }

      case "open": {
        if (!arg) {
          appendEntry({
            command: trimmed,
            lines: [
              { text: "Usage: open <app>", tone: "error" },
              {
                text: "Apps: finder, services, about (notes), assistant (messages), contact (mail), projects (photos), music (spotify), calendar, preview, terminal, skills, settings, linkedin, trash, resume, guide",
                tone: "muted",
              },
            ],
          });
          return;
        }
        const key = arg.toLowerCase();
        const resolved = APP_ALIASES[key];
        if (!resolved) {
          appendEntry({
            command: trimmed,
            lines: [
              { text: `Unknown app "${arg}".`, tone: "error" },
              {
                text: "Try: finder, services, about, assistant, contact, projects, music, calendar, preview, terminal, skills, settings",
                tone: "muted",
              },
            ],
          });
          return;
        }
        if (key === "skills") {
          openSettingsTab("skills");
          appendEntry({
            command: trimmed,
            lines: [{ text: "Launched Settings (Skills tab)", tone: "success" }],
          });
          return;
        }
        openApp(resolved);
        appendEntry({
          command: trimmed,
          lines: [{ text: `Launched ${APP_TITLES[resolved]}`, tone: "success" }],
        });
        return;
      }

      case "theme": {
        const sub = arg.toLowerCase();
        if (!sub) {
          const next = theme === "dark" ? "light" : "dark";
          setTheme(next);
          appendEntry({
            command: trimmed,
            lines: [{ text: `Switched desktop appearance to "${next}".`, tone: "success" }],
          });
          return;
        }
        if (sub === "dark" || sub === "light") {
          setTheme(sub);
          appendEntry({
            command: trimmed,
            lines: [{ text: `Set desktop appearance to "${sub}".`, tone: "success" }],
          });
          return;
        }
        if (sub in ACCENT_PRESETS) {
          setAccent(sub as OSAccentId);
          appendEntry({
            command: trimmed,
            lines: [
              {
                text: `Accent color updated to ${ACCENT_PRESETS[sub as OSAccentId].label}.`,
                tone: "success",
              },
            ],
          });
          return;
        }
        appendEntry({
          command: trimmed,
          lines: [
            {
              text: `Current theme: ${theme} · accent: ${accent}`,
              tone: "muted",
            },
            {
              text: "Usage: theme [dark | light | blue | purple | pink | orange | green | graphite]",
              tone: "error",
            },
          ],
        });
        return;
      }

      case "ai": {
        if (!arg) {
          appendEntry({
            command: trimmed,
            lines: [
              { text: "Usage: ai <your question about Nafij>", tone: "error" },
              { text: "Example: ai Do you do Shopify work?", tone: "muted" },
            ],
          });
          return;
        }
        askAssistantQuestion(arg);
        appendEntry({
          command: trimmed,
          lines: [
            { text: `Sent to Assistant Text Chat: "${arg}"`, tone: "accent" },
            {
              text: "Opened Assistant window — streaming response...",
              tone: "success",
            },
          ],
        });
        return;
      }

      default: {
        appendEntry({
          command: trimmed,
          lines: [
            { text: `zsh: command not found: ${cmd}`, tone: "error" },
            { text: 'Type "help" to see available commands.', tone: "muted" },
          ],
        });
      }
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const toRun = inputValue;
    setInputValue("");
    executeCommand(toRun);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      if (historyIndex === -1) {
        setDraftBeforeHistory(inputValue);
        const nextIdx = commandHistory.length - 1;
        setHistoryIndex(nextIdx);
        setInputValue(commandHistory[nextIdx] ?? "");
      } else if (historyIndex > 0) {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInputValue(commandHistory[nextIdx] ?? "");
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex === -1) return;
      if (historyIndex < commandHistory.length - 1) {
        const nextIdx = historyIndex + 1;
        setHistoryIndex(nextIdx);
        setInputValue(commandHistory[nextIdx] ?? "");
      } else {
        setHistoryIndex(-1);
        setInputValue(draftBeforeHistory);
      }
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const lower = inputValue.toLowerCase();

      if (lower.startsWith("open ")) {
        const prefix = lower.slice(5).trim();
        const matches = OPEN_TARGETS.filter((name) => name.startsWith(prefix));
        if (matches.length === 1) {
          setInputValue(`open ${matches[0]}`);
        } else if (matches.length > 1) {
          appendEntry({
            command: inputValue,
            lines: [{ text: matches.join("   "), tone: "muted" }],
          });
        }
        return;
      }

      const trimmedCmd = lower.trim();
      if (!trimmedCmd) {
        appendEntry({
          command: "",
          lines: [{ text: COMMAND_LIST.join("   "), tone: "muted" }],
        });
        return;
      }

      const matches = COMMAND_LIST.filter((c) => c.startsWith(trimmedCmd));
      if (matches.length === 1) {
        const match = matches[0];
        setInputValue(
          match === "open" || match === "ai" ? `${match} ` : match
        );
      } else if (matches.length > 1) {
        appendEntry({
          command: inputValue,
          lines: [{ text: matches.join("   "), tone: "muted" }],
        });
      }
    }
  };

  return (
    <div
      onClick={() => {
        const selection = window.getSelection();
        if (!selection || selection.toString().length === 0) {
          inputRef.current?.focus();
        }
      }}
      className={`flex h-full min-h-0 flex-col bg-[var(--bg)] font-mono text-[var(--text)] cursor-text ${
        isMobileOS ? "text-[14px]" : "text-[12px]"
      }`}
    >
      {/* Terminal Status Bar */}
      <div className="os-sidebar flex h-9 sm:h-8 shrink-0 items-center justify-between border-r-0 border-b border-[var(--separator)] px-3.5 text-[11px] text-[var(--text-2)] select-none font-sans">
        <span className="inline-flex items-center gap-1.5">
          <TerminalIcon
            size={12}
            className="text-[var(--text-2)]"
            aria-hidden="true"
          />
          <span>nafij@portfolio — zsh</span>
        </span>
        {!isMobileOS && <span>Tab: autocomplete · ↑/↓: history</span>}
      </div>

      {isMobileOS && (
        <div
          aria-label="Quick terminal commands"
          className="os-scroll flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--separator)] px-3 py-2 font-sans"
        >
          {MOBILE_QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                executeCommand(cmd);
              }}
              className="os-btn-secondary os-focus-ring min-h-[36px] shrink-0 px-3 py-1 text-[12px]"
            >
              {cmd}
            </button>
          ))}
        </div>
      )}

      {/* Scrollable Output + Active Prompt */}
      <div
        ref={scrollRef}
        className="os-scroll flex-1 min-h-0 overflow-y-auto overflow-x-auto p-4 space-y-3 leading-relaxed"
      >
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-1 min-w-0">
            {entry.command !== undefined && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="shrink-0 font-semibold text-[var(--text)]">
                  nafij@portfolio ~ %
                </span>
                <span className="text-[var(--text)] break-all">{entry.command}</span>
              </div>
            )}

            {entry.lines.map((line, i) => {
              const colorClass =
                line.tone === "accent"
                  ? "text-[var(--text)] font-medium"
                  : line.tone === "success"
                    ? "text-[var(--text)]"
                    : line.tone === "error"
                      ? "text-[var(--error)]"
                      : line.tone === "muted"
                        ? "text-[var(--text-2)]"
                        : "text-[var(--text-2)]";

              return (
                <p
                  key={i}
                  className={`${
                    isMobileOS ? "whitespace-pre overflow-x-auto" : "whitespace-pre-wrap break-words"
                  } ${colorClass}`}
                >
                  {line.text}
                </p>
              );
            })}
          </div>
        ))}

        {/* Interactive Prompt Line */}
        <form onSubmit={handleSubmit} className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-0.5">
          <label
            htmlFor="terminal-command-input"
            className="shrink-0 font-semibold text-[var(--text)]"
          >
            nafij@portfolio ~ %
          </label>
          <div className="relative flex flex-1 items-center min-w-[140px]">
            <input
              ref={inputRef}
              id="terminal-command-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus={!isMobileOS}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label="Terminal command input"
              placeholder="help"
              className="w-full min-h-[36px] sm:min-h-0 bg-transparent text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none"
            />
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-3.5 w-2 shrink-0 bg-[var(--text-2)]"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
