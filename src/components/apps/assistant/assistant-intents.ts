import type { OSAppId } from "@/store/os-store";

export interface AssistantUIAction {
  appId: Extract<OSAppId, "photos" | "mail" | "resume">;
  label: "Open Projects" | "Open Contact" | "Open Resume";
}

const PROJECT_INTENT_REGEX =
  /\b(project|projects|case\s*stud(?:y|ies)|move\s*store|the\s*ball\s*hall|timeless\s*media|try\s*nurova|catch\s*'?em\s*claw|onemat|borrowbox|trustserve|guidemenow|dms\s*services|ipcn|storefront|ecommerce\s*store)\b|প্রজেক্ট|প্রকল্প/i;

const CONTACT_INTENT_REGEX =
  /\b(contact|hire|email|whatsapp|reach\s*out|get\s*in\s*touch|inquir(?:y|ies)|message\s*nafij|sahariannafis70@gmail\.com|wa\.me)\b|যোগাযোগ|হায়ার/i;

const RESUME_INTENT_REGEX =
  /\b(resume|cv|curriculum\s*vitae)\b|সিভি|রিজিউমি/i;

/**
 * Simple client-side intent detection mapping AI responses mentioning projects,
 * contact/hiring details, or resume/CV to native OS window actions.
 */
export function detectAssistantActions(text: string): AssistantUIAction[] {
  if (!text) return [];
  const actions: AssistantUIAction[] = [];

  if (PROJECT_INTENT_REGEX.test(text)) {
    actions.push({ appId: "photos", label: "Open Projects" });
  }
  if (CONTACT_INTENT_REGEX.test(text)) {
    actions.push({ appId: "mail", label: "Open Contact" });
  }
  if (RESUME_INTENT_REGEX.test(text)) {
    actions.push({ appId: "resume", label: "Open Resume" });
  }

  return actions;
}
