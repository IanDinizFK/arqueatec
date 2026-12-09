import type { Messages } from "../../i18n/messages";
import { FIELD_RECORDS, INNOVATION_ECOSYSTEM, KIND_LABELS, type FieldRecord, type FieldRecordKind } from "./field-records";

export function fieldContent(messages: Messages, key: string, fallback: string): string {
  return messages.content[key] ?? fallback;
}

function recordContent(messages: Messages, id: string, field: string, fallback: string): string {
  return fieldContent(messages, `field.record.${id}.${field}`, fallback);
}

export function getLocalizedFieldRecords(messages: Messages): readonly FieldRecord[] {
  return FIELD_RECORDS.map((record) => ({
    ...record,
    eyebrow: recordContent(messages, record.id, "eyebrow", record.eyebrow),
    title: recordContent(messages, record.id, "title", record.title),
    summary: recordContent(messages, record.id, "summary", record.summary),
    location: record.location ? recordContent(messages, record.id, "location", record.location) : undefined,
    context: recordContent(messages, record.id, "context", record.context),
    activity: recordContent(messages, record.id, "activity", record.activity),
    outcome: recordContent(messages, record.id, "outcome", record.outcome),
    interpretationNote: recordContent(messages, record.id, "interpretation", record.interpretationNote),
    facts: record.facts?.map((fact, index) => ({ ...fact, label: recordContent(messages, record.id, `fact${index + 1}`, fact.label) })),
    participants: record.participants?.map((participant, index) => recordContent(messages, record.id, `participant${index + 1}`, participant)),
    acknowledgements: record.acknowledgements ? recordContent(messages, record.id, "acknowledgement", record.acknowledgements) : undefined,
    englishSummary: recordContent(messages, record.id, "englishSummary", record.englishSummary ?? record.summary),
    media: {
      ...record.media,
      title: recordContent(messages, record.id, "mediaTitle", record.media.title),
      description: recordContent(messages, record.id, "mediaDescription", record.media.description),
      credit: recordContent(messages, record.id, "mediaCredit", record.media.credit),
    },
  }));
}

export function getLocalizedFieldKind(messages: Messages, kind: FieldRecordKind): string {
  return kind === "fieldTest" ? messages.field.localized.recordKindFieldTest : messages.field.localized.recordKindApplication;
}

export function getLocalizedFieldEcosystem(messages: Messages) {
  return {
    origin: fieldContent(messages, "field.ecosystem.origin", INNOVATION_ECOSYSTEM.origin),
    incubation: fieldContent(messages, "field.ecosystem.incubation", INNOVATION_ECOSYSTEM.incubation),
    supporters: INNOVATION_ECOSYSTEM.supporters.map((supporter, index) => fieldContent(messages, `field.ecosystem.support${index + 1}`, supporter)),
  };
}

export const FIELD_KIND_FALLBACKS = KIND_LABELS;
