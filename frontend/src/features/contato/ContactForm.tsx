import React, { useRef, useState } from "react";
import { Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, FormGroup, FormHelperText, FormLabel, Grid, InputLabel, MenuItem, Paper, Radio, RadioGroup, Select, Stack, TextField, Typography } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { ApiClientError } from "../../lib/api";
import { useI18n } from "../../i18n/useI18n";
import { contactContent } from "./contact-localization";
import { criarSolicitacaoContato, type ContatoRecebidoResponse, type CriarContatoRequest, type MotivoContato, type PerfilContato } from "./contact-api";
import type { SelectChangeEvent } from "@mui/material/Select";
import { ax } from "../../theme";

export interface ContactFormData { nome: string; sobrenome: string; localizacao: string; email: string; telefone: string; solicitante: PerfilContato; motivo: MotivoContato; produtos: string[]; mensagem: string; consentimento: boolean; }
const INITIAL_FORM_STATE: ContactFormData = { nome: "", sobrenome: "", localizacao: "", email: "", telefone: "", solicitante: "PRODUTOR", motivo: "COMPRA", produtos: ["NoFire Nanobiogel"], mensagem: "", consentimento: false };
const SOLICITANTE_IDS: readonly PerfilContato[] = ["PRODUTOR", "REVENDA_DISTRIBUIDOR", "COOPERATIVA_AGROINDUSTRIA", "PESQUISA_UNIVERSIDADE", "INVESTIDOR_PARCEIRO", "IMPRENSA_COMUNICACAO", "OUTRO"];
const MOTIVO_IDS: readonly MotivoContato[] = ["COMPRA", "REVENDA", "DUVIDAS_PRODUTOS", "CANDIDATURA", "PESQUISA_ACADEMICA"];
const SOLICITANTE_FALLBACKS = ["Produtor", "Revenda / Distribuidor", "Cooperativa / Agroindústria", "Pesquisa acadêmica / Universidade", "Investidor / Parceiro", "Imprensa / Comunicação", "Outro"] as const;
const MOTIVO_FALLBACKS = ["Compra", "Revenda", "Dúvidas sobre produtos", "Candidatura", "Pesquisa acadêmica"] as const;
const PRIVACY_NOTICE_VERSION = "contato-v1-2026-09-14";

function createIdempotencyKey(): string { return globalThis.crypto.randomUUID(); }

export const ContactForm: React.FC = () => {
  const { messages } = useI18n();
  const labels = messages.contact.localized;
  const [formData, setFormData] = useState<ContactFormData>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [website, setWebsite] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<ContatoRecebidoResponse | null>(null);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const pendingSubmission = useRef<{ fingerprint: string; key: string } | null>(null);
  const optionLabel = (prefix: string, id: string, fallback: string) => contactContent(messages, `contact.option.${prefix}.${id}`, fallback);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!formData.nome.trim()) next.nome = labels.requiredName;
    if (!formData.sobrenome.trim()) next.sobrenome = labels.requiredSurname;
    if (!formData.email.trim()) next.email = labels.requiredEmail;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) next.email = labels.invalidEmail;
    if (!formData.telefone.trim()) next.telefone = labels.requiredPhone;
    if (!formData.solicitante) next.solicitante = labels.requiredRequester;
    if (!formData.consentimento) next.consentimento = labels.requiredConsent;
    setErrors(next);
    const firstInvalid = ["nome", "sobrenome", "email", "telefone", "solicitante", "consentimento"].find((field) => next[field]);
    if (firstInvalid) globalThis.document.getElementById(firstInvalid)?.focus();
    return Object.keys(next).length === 0;
  };
  const setText = (field: keyof ContactFormData) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((current) => ({ ...current, [field]: event.target.value })); setSubmitError(null); setErrors((current) => ({ ...current, [field]: "" }));
  };
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault(); setSubmitError(null); if (!validate() || isSubmitting) return;
    const payload: CriarContatoRequest = { nome: formData.nome.trim(), sobrenome: formData.sobrenome.trim(), localizacao: formData.localizacao.trim(), email: formData.email.trim(), telefone: formData.telefone.trim(), perfil: formData.solicitante, motivo: formData.motivo, produtos: formData.produtos, mensagem: formData.mensagem.trim(), consentimento: true, versaoAviso: PRIVACY_NOTICE_VERSION, website };
    const fingerprint = JSON.stringify(payload);
    if (pendingSubmission.current?.fingerprint !== fingerprint) pendingSubmission.current = { fingerprint, key: createIdempotencyKey() };
    setIsSubmitting(true);
    try {
      const response = await criarSolicitacaoContato(payload, pendingSubmission.current.key);
      setReceipt(response); setSuccessDialogOpen(true); setFormData(INITIAL_FORM_STATE); setWebsite(""); setErrors({}); pendingSubmission.current = null;
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 429) setSubmitError(labels.rateLimitError);
      else if (error instanceof ApiClientError && error.status === 409) { pendingSubmission.current = null; setSubmitError(labels.conflictError); }
      else if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) setSubmitError(labels.clientError);
      else setSubmitError(labels.genericError);
    } finally { setIsSubmitting(false); }
  };
  const input = (id: keyof Pick<ContactFormData, "nome" | "sobrenome" | "localizacao" | "email" | "telefone" | "mensagem">, label: string, placeholder: string, type = "text") => <TextField fullWidth id={id} name={id} type={type} label={label} placeholder={placeholder} required={id === "nome" || id === "sobrenome" || id === "email" || id === "telefone"} value={formData[id]} onChange={setText(id)} error={Boolean(errors[id])} helperText={errors[id]} multiline={id === "mensagem"} rows={id === "mensagem" ? 4 : undefined} size="small" />;

  return <Paper elevation={0} sx={{ p: { xs: 3, sm: 4, md: 5 }, bgcolor: ax.surface, borderRadius: 3, border: `1px solid ${ax.border}` }}><Box component="form" onSubmit={handleSubmit} noValidate><Stack spacing={3}>
    <Box aria-hidden="true" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}><label htmlFor="website">{labels.honeypotLabel}</label><input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></Box>
    <Box><Typography component="h2" variant="h4" sx={{ fontWeight: 700, color: ax.text }}>{messages.contact.formTitle}</Typography><Typography variant="body2" sx={{ color: ax.textSubtle }}>{contactContent(messages, "contact.formDescription", "Preencha os campos abaixo para registrar sua solicitação. A equipe autorizada poderá consultá-la posteriormente.")}</Typography></Box>
    {submitError && <Alert id="contact-submit-error" severity="error" role="alert">{submitError}</Alert>}
    <Grid container spacing={2}><Grid size={{ xs: 12, sm: 6 }}>{input("nome", labels.fieldName, labels.placeholderName)}</Grid><Grid size={{ xs: 12, sm: 6 }}>{input("sobrenome", labels.fieldSurname, labels.placeholderSurname)}</Grid></Grid>
    {input("localizacao", labels.fieldLocation, labels.placeholderLocation)}
    {input("email", labels.fieldEmail, labels.placeholderEmail, "email")}
    {input("telefone", labels.fieldPhone, labels.placeholderPhone, "tel")}
    <FormControl fullWidth size="small" error={Boolean(errors.solicitante)} required><InputLabel id="solicitante-label">{labels.fieldRequester}</InputLabel><Select labelId="solicitante-label" id="solicitante" label={labels.fieldRequester} value={formData.solicitante} onChange={(event: SelectChangeEvent<string>) => { setFormData((current) => ({ ...current, solicitante: event.target.value as PerfilContato })); setErrors((current) => ({ ...current, solicitante: "" })); }}>{SOLICITANTE_IDS.map((id, index) => <MenuItem key={id} value={id}>{optionLabel("requester", id, SOLICITANTE_FALLBACKS[index] ?? id)}</MenuItem>)}</Select>{errors.solicitante && <FormHelperText>{errors.solicitante}</FormHelperText>}</FormControl>
    <FormControl component="fieldset"><FormLabel component="legend">{labels.fieldReason}</FormLabel><RadioGroup aria-label={labels.fieldReason} name="motivo" value={formData.motivo} onChange={(event) => setFormData((current) => ({ ...current, motivo: event.target.value as MotivoContato }))}>{MOTIVO_IDS.map((id, index) => <FormControlLabel key={id} value={id} control={<Radio size="small" />} label={optionLabel("reason", id, MOTIVO_FALLBACKS[index] ?? id)} />)}</RadioGroup><FormHelperText>{contactContent(messages, "contact.reasonHelp", "A seleção ajuda a direcionar sua solicitação e agilizar o atendimento.")}</FormHelperText></FormControl>
    <FormControl component="fieldset"><FormLabel component="legend">{labels.fieldProduct}</FormLabel><FormGroup><FormControlLabel control={<Checkbox size="small" checked={formData.produtos.includes("NoFire Nanobiogel")} onChange={(event) => setFormData((current) => ({ ...current, produtos: event.target.checked ? ["NoFire Nanobiogel"] : [] }))} />} label="NoFire Nanobiogel" /></FormGroup></FormControl>
    {input("mensagem", labels.fieldMessage, labels.placeholderMessage)}
    <FormControl component="fieldset" error={Boolean(errors.consentimento)} required><FormLabel component="legend">{labels.fieldConsent}</FormLabel><FormControlLabel control={<Checkbox id="consentimento" size="small" checked={formData.consentimento} onChange={(event) => { setFormData((current) => ({ ...current, consentimento: event.target.checked })); setErrors((current) => ({ ...current, consentimento: "" })); }} />} label={contactContent(messages, "contact.consent.agree", "Eu dou meu consentimento")} />{errors.consentimento && <FormHelperText error>{errors.consentimento}</FormHelperText>}<Box tabIndex={0} role="region" aria-label={contactContent(messages, "contact.consentAria", "Termo de consentimento e política de privacidade LGPD")} sx={{ maxHeight: 90, overflowY: "auto", p: 1.5, bgcolor: ax.bgAlt, border: `1px solid ${ax.border}`, borderRadius: 1.5, fontSize: "0.75rem", color: ax.textMuted }}>{contactContent(messages, "contact.consentText", "Autorizo a Arqueatec Nanotecnologia Agro S.A. a armazenar e tratar os dados deste formulário para responder à minha solicitação. O registro poderá ser consultado pela equipe autorizada e será mantido por até 180 dias, conforme a Lei Geral de Proteção de Dados Pessoais (LGPD - Lei nº 13.709/2018).")}</Box></FormControl>
    <Button type="submit" disabled={isSubmitting} aria-describedby={submitError ? "contact-submit-error" : undefined} variant="contained" size="large" endIcon={isSubmitting ? <CircularProgress size={18} color="inherit" /> : <SendIcon />} sx={{ minHeight: 48, textTransform: "none" }}>{isSubmitting ? contactContent(messages, "contact.form.submitting", "Registrando...") : contactContent(messages, "contact.form.submit", "Registrar solicitação")}</Button>
  </Stack></Box>
  <Dialog open={successDialogOpen} onClose={() => setSuccessDialogOpen(false)} maxWidth="sm" fullWidth aria-labelledby="contact-success-title"><DialogTitle id="contact-success-title"><Stack direction="row" spacing={1.5} alignItems="center"><CheckCircleOutlineIcon sx={{ color: ax.limeText }} /><span>{labels.successTitle}</span></Stack></DialogTitle><DialogContent><Stack spacing={2}><Typography variant="body2">{labels.successDescription}</Typography>{receipt && <Alert severity="success">{labels.successProtocol.replace("{protocol}", receipt.protocolo)} {labels.successStatus}</Alert>}<Typography variant="body2">{contactContent(messages, "contact.success.emailNotice", "Guarde o protocolo para referência. Nesta etapa, o formulário não envia confirmação automática por e-mail.")}</Typography></Stack></DialogContent><DialogActions><Button variant="contained" onClick={() => setSuccessDialogOpen(false)} sx={{ textTransform: "none" }}>{contactContent(messages, "contact.successClose", "Concluir")}</Button></DialogActions></Dialog></Paper>;
};

export default ContactForm;
