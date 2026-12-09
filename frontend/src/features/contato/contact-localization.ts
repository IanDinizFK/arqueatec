import type { Messages } from "../../i18n/messages";
import {
  CONTACT_CHANNELS,
  CONTACT_GUIDANCE_ITEMS,
  EMAIL_TOPIC_PRESETS,
  PROTOCOL_STEPS,
  type ContactChannel,
  type ContactGuidanceItem,
  type EmailTopicPreset,
} from "./contact-channels";

/** Resolve um texto editorial novo sem quebrar o fallback PT-BR do catálogo. */
export function contactContent(messages: Messages, key: string, fallback: string): string {
  return messages.content[key] ?? fallback;
}

function channelContentKey(id: ContactChannel["id"], field: string): string {
  return `contact.channel.${id}.${field}`;
}

export function getLocalizedContactChannels(messages: Messages): readonly ContactChannel[] {
  return CONTACT_CHANNELS.map((channel) => ({
    ...channel,
    title: contactContent(messages, channelContentKey(channel.id, "title"), channel.title),
    actionLabel: contactContent(messages, channelContentKey(channel.id, "action"), channel.actionLabel),
    accessibleLabel: contactContent(messages, channelContentKey(channel.id, "aria"), channel.accessibleLabel),
    responseExpectation: contactContent(messages, channelContentKey(channel.id, "response"), channel.responseExpectation),
    description: contactContent(messages, channelContentKey(channel.id, "description"), channel.description),
    highlights: channel.highlights.map((highlight, index) =>
      contactContent(messages, channelContentKey(channel.id, `highlight${index + 1}`), highlight),
    ),
  }));
}

export function getLocalizedEmailTopicPresets(messages: Messages): readonly EmailTopicPreset[] {
  return EMAIL_TOPIC_PRESETS.map((preset) => ({
    ...preset,
    label: contactContent(messages, `contact.email.topic.${preset.id}.label`, preset.label),
    subject: contactContent(messages, `contact.email.topic.${preset.id}.subject`, preset.subject),
    bodyTemplate: contactContent(messages, `contact.email.topic.${preset.id}.body`, preset.bodyTemplate),
  }));
}

export function getLocalizedContactGuidance(messages: Messages): readonly ContactGuidanceItem[] {
  return CONTACT_GUIDANCE_ITEMS.map((item) => ({
    ...item,
    topic: contactContent(messages, `contact.guidance.${item.id}.topic`, item.topic),
    detail: contactContent(messages, `contact.guidance.${item.id}.detail`, item.detail),
  }));
}

export function getLocalizedProtocolSteps(messages: Messages): readonly { readonly step: string; readonly title: string; readonly description: string }[] {
  return PROTOCOL_STEPS.map((step) => ({
    ...step,
    title: contactContent(messages, `contact.protocol.step${Number(step.step)}.title`, step.title),
    description: contactContent(messages, `contact.protocol.step${Number(step.step)}.description`, step.description),
  }));
}
