"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Github,
  Linkedin,
  Loader2,
  Mail,
  MessageCircle,
  Send,
} from "lucide-react";

import { profile, socialLinks } from "@/data/profile";
import { useOSStore } from "@/store/os-store";

const WEB3FORMS_ACCESS_KEY = "cb103f91-951a-4ea7-aaf3-8c621919551e";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export default function MailApp() {
  const mailSubjectDraft = useOSStore((s) => s.mailSubjectDraft);
  const clearMailSubjectDraft = useOSStore((s) => s.clearMailSubjectDraft);

  const [values, setValues] = useState<FormValues>({
    name: "",
    email: "",
    subject: mailSubjectDraft || "",
    message: "",
  });

  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [feedbackMessage, setFeedbackMessage] = useState<string>("");
  const [emailCopied, setEmailCopied] = useState(false);

  useEffect(() => {
    if (!mailSubjectDraft) return;
    setValues((prev) => ({ ...prev, subject: mailSubjectDraft }));
    setSubmitStatus("idle");
    setValidationError(null);
    clearMailSubjectDraft();
  }, [clearMailSubjectDraft, mailSubjectDraft]);

  const linkedInUrl =
    socialLinks.find((s) => s.id === "linkedin")?.href ??
    "https://www.linkedin.com/in/nafij-islam/";
  const githubUrl =
    socialLinks.find((s) => s.id === "github")?.href ??
    "https://github.com/nafij-islam/";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const trimmedName = values.name.trim();
    const trimmedEmail = values.email.trim();
    const trimmedSubject = values.subject.trim();
    const trimmedMessage = values.message.trim();

    if (!trimmedName) {
      setValidationError("Please enter your name.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setValidationError("Please enter a valid email address.");
      return;
    }
    if (!trimmedSubject) {
      setValidationError("Please enter a subject.");
      return;
    }
    if (trimmedMessage.length < 10) {
      setValidationError("Please write a message of at least 10 characters.");
      return;
    }

    setSubmitStatus("submitting");
    setFeedbackMessage("");

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append("email", trimmedEmail);
    formData.append("subject", trimmedSubject);
    formData.append("message", trimmedMessage);
    formData.append("access_key", WEB3FORMS_ACCESS_KEY);

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
      };

      if (data.success) {
        setSubmitStatus("success");
        setFeedbackMessage(
          "Message sent! Thank you for reaching out — I'll get back to you soon."
        );
        setValues({ name: "", email: "", subject: "", message: "" });
      } else {
        setSubmitStatus("error");
        setFeedbackMessage(
          data.message || "Something went wrong. Please try again."
        );
      }
    } catch {
      setSubmitStatus("error");
      setFeedbackMessage(
        "Network error. Please check your connection or use WhatsApp / Email below."
      );
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Mail Compose Toolbar */}
      <div
        role="toolbar"
        aria-label="Mail compose toolbar"
        className="os-sidebar flex h-11 shrink-0 items-center justify-between border-r-0 border-b border-[var(--separator)] px-4"
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text)]">
          <Mail size={14} className="text-[var(--text-2)]" aria-hidden="true" />
          <span>New Message</span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-2)]">
          <span className="os-status-dot" aria-hidden="true" />
          {profile.availabilityLabel}
        </span>
      </div>

      {/* Scrollable Compose Area */}
      <div className="os-scroll flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-[var(--bg)]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mx-auto max-w-2xl space-y-4"
        >
          {validationError && (
            <div
              role="alert"
              className="os-card flex items-center gap-2 border-[var(--error)]/40 px-3.5 py-2.5 text-[13px] text-[var(--error)]"
            >
              <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          )}

          {submitStatus === "success" && (
            <div
              role="status"
              className="os-card flex items-center justify-between gap-3 border-[var(--success)]/40 px-3.5 py-3 text-[13px] text-[var(--text)]"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2
                  size={15}
                  className="shrink-0 text-[var(--success)]"
                  aria-hidden="true"
                />
                <span>{feedbackMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSubmitStatus("idle");
                  setFeedbackMessage("");
                }}
                className="os-btn-secondary os-focus-ring shrink-0 px-2.5 py-1 text-[12px]"
              >
                New Draft
              </button>
            </div>
          )}

          {submitStatus === "error" && (
            <div
              role="alert"
              className="os-card flex items-center gap-2 border-[var(--error)]/40 px-3.5 py-2.5 text-[13px] text-[var(--error)]"
            >
              <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
              <span>{feedbackMessage}</span>
            </div>
          )}

          {/* Mail Header Fields Box */}
          <div className="os-card overflow-hidden divide-y divide-[var(--separator)]">
            <div className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]">
              <span className="w-16 shrink-0 font-medium text-[var(--text-2)]">To:</span>
              <span className="os-tag inline-flex items-center gap-2 py-1 pl-1.5 pr-2.5 text-[12px] text-[var(--text)]">
                <Image
                  src={profile.avatar128Url}
                  alt={profile.avatarAlt}
                  width={20}
                  height={20}
                  sizes="20px"
                  className="h-5 w-5 shrink-0 rounded-full object-cover"
                />
                <span>
                  {profile.name} &lt;{profile.email}&gt;
                </span>
              </span>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2 text-[13px]">
              <label htmlFor="mail-name" className="w-16 shrink-0 font-medium text-[var(--text-2)]">
                Name:
              </label>
              <input
                id="mail-name"
                name="name"
                type="text"
                required
                disabled={submitStatus === "submitting"}
                value={values.name}
                onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your full name"
                className="w-full bg-transparent py-1 text-[13px] text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2 text-[13px]">
              <label htmlFor="mail-email" className="w-16 shrink-0 font-medium text-[var(--text-2)]">
                Email:
              </label>
              <input
                id="mail-email"
                name="email"
                type="email"
                required
                disabled={submitStatus === "submitting"}
                value={values.email}
                onChange={(e) => setValues((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@company.com"
                className="w-full bg-transparent py-1 text-[13px] text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2 text-[13px]">
              <label htmlFor="mail-subject" className="w-16 shrink-0 font-medium text-[var(--text-2)]">
                Subject:
              </label>
              <input
                id="mail-subject"
                name="subject"
                type="text"
                required
                disabled={submitStatus === "submitting"}
                value={values.subject}
                onChange={(e) => setValues((p) => ({ ...p, subject: e.target.value }))}
                placeholder="Project scope, Shopify store, Bubble.io SaaS..."
                className="w-full bg-transparent py-1 text-[13px] text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="p-3.5">
              <label htmlFor="mail-message" className="sr-only">
                Message
              </label>
              <textarea
                id="mail-message"
                name="message"
                rows={5}
                required
                disabled={submitStatus === "submitting"}
                value={values.message}
                onChange={(e) => setValues((p) => ({ ...p, message: e.target.value }))}
                placeholder="Tell me about your goals, timeline, and what you'd like to build..."
                className="w-full resize-none bg-transparent text-[13px] leading-relaxed text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(profile.email);
                  setEmailCopied(true);
                  setTimeout(() => setEmailCopied(false), 1800);
                }}
                className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px]"
              >
                {emailCopied ? (
                  <Check size={12} className="text-[var(--success)]" aria-hidden="true" />
                ) : (
                  <Copy size={12} className="text-[var(--text-2)]" aria-hidden="true" />
                )}
                {emailCopied ? "Copied!" : "Copy Email"}
              </button>
              <a
                href={profile.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px]"
              >
                <MessageCircle size={12} className="text-[var(--text-2)]" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href={linkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px]"
              >
                <Linkedin size={12} className="text-[var(--text-2)]" aria-hidden="true" />
                LinkedIn
              </a>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px]"
              >
                <Github size={12} className="text-[var(--text-2)]" aria-hidden="true" />
                GitHub
              </a>
            </div>

            <button
              type="submit"
              disabled={submitStatus === "submitting"}
              className="os-btn-primary os-focus-ring inline-flex items-center gap-2 px-4 py-1.5"
            >
              {submitStatus === "submitting" ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  Sending...
                </>
              ) : (
                <>
                  Send
                  <Send size={13} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
