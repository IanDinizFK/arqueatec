import React, { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
  Alert,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { CONTACT_INFO } from "../../config/navigation";

import type { SelectChangeEvent } from "@mui/material/Select";

export interface ContactFormData {
  nome: string;
  sobrenome: string;
  localizacao: string;
  email: string;
  telefone: string;
  solicitante: string;
  motivo: string;
  produtos: string[];
  mensagem: string;
  consentimento: boolean;
}

const INITIAL_FORM_STATE: ContactFormData = {
  nome: "",
  sobrenome: "",
  localizacao: "",
  email: "",
  telefone: "",
  solicitante: "Produtor",
  motivo: "Compra",
  produtos: ["NoFire Nanobiogel"],
  mensagem: "",
  consentimento: false,
};

const SOLICITANTE_OPTIONS = [
  "Produtor",
  "Revenda / Distribuidor",
  "Cooperativa / Agroindústria",
  "Pesquisa acadêmica / Universidade",
  "Investidor / Parceiro",
  "Imprensa / Comunicação",
  "Outro",
];

const MOTIVO_OPTIONS = [
  { id: "Compra", label: "Compra" },
  { id: "Revenda", label: "Revenda" },
  { id: "Duvidas", label: "Dúvidas sobre produtos" },
  { id: "Candidatura", label: "Candidatura" },
  { id: "Pesquisa", label: "Pesquisa acadêmica" },
];

const PRODUTO_OPTIONS = [
  { id: "NoFire Nanobiogel", label: "NoFire Nanobiogel" },
];

export const ContactForm: React.FC = () => {
  const [formData, setFormData] = useState<ContactFormData>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nome.trim()) {
      newErrors.nome = "Por favor, informe seu nome.";
    }

    if (!formData.sobrenome.trim()) {
      newErrors.sobrenome = "Por favor, informe seu sobrenome.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Por favor, informe seu e-mail.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Informe um endereço de e-mail válido.";
    }

    if (!formData.telefone.trim()) {
      newErrors.telefone = "Por favor, informe seu telefone.";
    }

    if (!formData.solicitante) {
      newErrors.solicitante = "Selecione o perfil do solicitante.";
    }

    if (!formData.consentimento) {
      newErrors.consentimento = "É necessário confirmar o consentimento de uso dos dados para continuar.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleTextChange = (field: keyof ContactFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSelectChange = (e: SelectChangeEvent<string>) => {
    setFormData((prev) => ({ ...prev, solicitante: e.target.value }));
    if (errors.solicitante) {
      setErrors((prev) => ({ ...prev, solicitante: "" }));
    }
  };

  const handleMotivoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, motivo: e.target.value }));
  };

  const handleProdutoToggle = (produtoId: string) => () => {
    setFormData((prev) => {
      const exists = prev.produtos.includes(produtoId);
      const updated = exists
        ? prev.produtos.filter((p) => p !== produtoId)
        : [...prev.produtos, produtoId];
      return { ...prev, produtos: updated };
    });
  };

  const handleConsentimentoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, consentimento: e.target.checked }));
    if (errors.consentimento) {
      setErrors((prev) => ({ ...prev, consentimento: "" }));
    }
  };

  const buildEmailBody = (): string => {
    return [
      `Nome Completo: ${formData.nome} ${formData.sobrenome}`,
      `Localização/UF: ${formData.localizacao || "Não informada"}`,
      `E-mail de Contato: ${formData.email}`,
      `Telefone/WhatsApp: ${formData.telefone}`,
      `Perfil do Solicitante: ${formData.solicitante}`,
      `Motivo do Contato: ${formData.motivo}`,
      `Produto(s) de Interesse: ${formData.produtos.join(", ") || "Nenhum selecionado"}`,
      "",
      "--- Mensagem / Detalhes ---",
      formData.mensagem || "(Nenhuma mensagem adicional escrita)",
      "",
      "--- Consentimento LGPD ---",
      "Consentimento de uso de dados expressamente aceito pelo usuário.",
    ].join("\n");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      return;
    }

    const subject = encodeURIComponent(`[Contato Arqueatec] ${formData.motivo} - ${formData.nome} ${formData.sobrenome}`);
    const body = encodeURIComponent(buildEmailBody());
    const mailtoUrl = `mailto:${CONTACT_INFO.email}?subject=${subject}&body=${body}`;

    setSuccessDialogOpen(true);
    window.location.href = mailtoUrl;
  };

  const handleCopyMessage = async () => {
    const textToCopy = buildEmailBody();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      }
      setCopiedNotification(true);
    } catch {
      setCopiedNotification(true);
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 3, sm: 4, md: 5 },
        bgcolor: "#ffffff",
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        boxShadow: "0 4px 20px -2px rgba(0, 0, 0, 0.04)",
      }}
    >
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={3}>
          {/* Cabeçalho do Formulário */}
          <Box>
            <Typography
              component="h2"
              variant="h4"
              sx={{
                fontWeight: 700,
                color: "#0f172a",
                letterSpacing: "-0.02em",
                mb: 0.75,
                fontSize: { xs: "1.5rem", sm: "1.75rem" },
              }}
            >
              Formulário de contato
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748b", lineHeight: 1.5 }}>
              Preencha os campos abaixo para direcionar sua solicitação aos pesquisadores e especialistas técnicos da Arqueatec.
            </Typography>
          </Box>

          {/* Nome e Sobrenome lado a lado */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                id="nome"
                name="nome"
                label="Nome"
                required
                placeholder="Nome"
                value={formData.nome}
                onChange={handleTextChange("nome")}
                error={Boolean(errors.nome)}
                helperText={errors.nome}
                size="small"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                id="sobrenome"
                name="sobrenome"
                label="Sobrenome"
                required
                placeholder="Sobrenome"
                value={formData.sobrenome}
                onChange={handleTextChange("sobrenome")}
                error={Boolean(errors.sobrenome)}
                helperText={errors.sobrenome}
                size="small"
              />
            </Grid>
          </Grid>

          {/* Localização/UF */}
          <TextField
            fullWidth
            id="localizacao"
            name="localizacao"
            label="Localização/UF"
            placeholder="Ex: Ribeirão Preto / SP ou Recife / PE"
            value={formData.localizacao}
            onChange={handleTextChange("localizacao")}
            size="small"
          />

          {/* E-mail */}
          <TextField
            fullWidth
            id="email"
            name="email"
            type="email"
            label="E-mail"
            required
            placeholder="seuemail@empresa.com.br"
            value={formData.email}
            onChange={handleTextChange("email")}
            error={Boolean(errors.email)}
            helperText={errors.email}
            size="small"
          />

          {/* Telefone */}
          <TextField
            fullWidth
            id="telefone"
            name="telefone"
            type="tel"
            label="Telefone"
            required
            placeholder="(00) 00000-0000"
            value={formData.telefone}
            onChange={handleTextChange("telefone")}
            error={Boolean(errors.telefone)}
            helperText={errors.telefone}
            size="small"
          />

          {/* Solicitante */}
          <FormControl fullWidth size="small" error={Boolean(errors.solicitante)} required>
            <InputLabel id="solicitante-label">Solicitante</InputLabel>
            <Select
              labelId="solicitante-label"
              id="solicitante"
              label="Solicitante"
              value={formData.solicitante}
              onChange={handleSelectChange}
            >
              {SOLICITANTE_OPTIONS.map((opt) => (
                <MenuItem key={opt} value={opt}>
                  {opt}
                </MenuItem>
              ))}
            </Select>
            {errors.solicitante && <FormHelperText>{errors.solicitante}</FormHelperText>}
          </FormControl>

          {/* Motivo do contato */}
          <FormControl component="fieldset">
            <FormLabel
              component="legend"
              sx={{
                fontWeight: 600,
                color: "#1e293b",
                fontSize: "0.875rem",
                mb: 0.5,
              }}
            >
              Motivo do contato
            </FormLabel>
            <RadioGroup
              aria-label="motivo do contato"
              name="motivo"
              value={formData.motivo}
              onChange={handleMotivoChange}
            >
              {MOTIVO_OPTIONS.map((m) => (
                <FormControlLabel
                  key={m.id}
                  value={m.id}
                  control={<Radio size="small" sx={{ color: "#94a3b8", "&.Mui-checked": { color: "#1976d2" } }} />}
                  label={<Typography variant="body2" sx={{ color: "#334155", fontSize: "0.875rem" }}>{m.label}</Typography>}
                  sx={{ my: -0.25 }}
                />
              ))}
            </RadioGroup>
            <FormHelperText sx={{ color: "#64748b", mt: 0.75, fontSize: "0.775rem", lineHeight: 1.4 }}>
              A marcação neste campo, nos auxiliará a direcionar melhor sua solicitação, e com isso agilizar o seu atendimento.
            </FormHelperText>
          </FormControl>

          {/* Produto */}
          <FormControl component="fieldset">
            <FormLabel
              component="legend"
              sx={{
                fontWeight: 600,
                color: "#1e293b",
                fontSize: "0.875rem",
                mb: 0.5,
              }}
            >
              Produto
            </FormLabel>
            <FormGroup>
              {PRODUTO_OPTIONS.map((p) => (
                <FormControlLabel
                  key={p.id}
                  control={
                    <Checkbox
                      size="small"
                      checked={formData.produtos.includes(p.id)}
                      onChange={handleProdutoToggle(p.id)}
                      sx={{ color: "#94a3b8", "&.Mui-checked": { color: "#1976d2" } }}
                    />
                  }
                  label={<Typography variant="body2" sx={{ color: "#334155", fontSize: "0.875rem" }}>{p.label}</Typography>}
                  sx={{ my: -0.25 }}
                />
              ))}
            </FormGroup>
          </FormControl>

          {/* Mensagem */}
          <TextField
            fullWidth
            id="mensagem"
            name="mensagem"
            label="Mensagem"
            multiline
            rows={4}
            placeholder="Descreva detalhes da sua fazenda, cultura, extensão em hectares ou dúvidas específicas..."
            value={formData.mensagem}
            onChange={handleTextChange("mensagem")}
            size="small"
          />

          {/* Consentimento de uso de dados */}
          <FormControl component="fieldset" error={Boolean(errors.consentimento)} required>
            <FormLabel
              component="legend"
              required
              sx={{
                fontWeight: 600,
                color: "#1e293b",
                fontSize: "0.875rem",
                mb: 0.75,
              }}
            >
              Consentimento de uso de dados
            </FormLabel>

            <FormControlLabel
              control={
                <Checkbox
                  id="consentimento"
                  size="small"
                  checked={formData.consentimento}
                  onChange={handleConsentimentoChange}
                  sx={{ color: errors.consentimento ? "#dc2626" : "#94a3b8", "&.Mui-checked": { color: "#1976d2" } }}
                />
              }
              label={
                <Typography variant="body2" sx={{ color: "#334155", fontWeight: 500, fontSize: "0.875rem" }}>
                  Eu dou meu consentimento
                </Typography>
              }
            />
            {errors.consentimento && (
              <FormHelperText error sx={{ mb: 1 }}>
                {errors.consentimento}
              </FormHelperText>
            )}

            {/* Termo scrollável com especificações LGPD */}
            <Box
              tabIndex={0}
              role="region"
              aria-label="Termo de consentimento e política de privacidade LGPD"
              sx={{
                maxHeight: 90,
                overflowY: "auto",
                p: 1.5,
                bgcolor: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 1.5,
                fontSize: "0.75rem",
                color: "#334155",
                lineHeight: 1.55,
                "&:focus-visible": {
                  outline: "2px solid #1976d2",
                  outlineOffset: 1,
                },
              }}
            >
              Autorizo o uso dos meus dados fornecidos nesse formulário pela Arqueatec Nanotecnologia Agro S.A. para envio de comunicações técnicas, institucionais e de relacionamento sobre o NoFire e serviços. Estou ciente de que meus dados pessoais (como nome, localização, e-mail e telefone) serão processados com confidencialidade e segurança, conforme a Lei Geral de Proteção de Dados Pessoais (LGPD - Lei nº 13.709/2018), sem compartilhamento com terceiros nem retenção desnecessária.
            </Box>
          </FormControl>

          {/* Botão Enviar */}
          <Box sx={{ pt: 1 }}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              endIcon={<SendIcon sx={{ fontSize: "1.1rem !important" }} />}
              sx={{
                bgcolor: "#1976d2",
                color: "#ffffff",
                px: 4,
                py: 1.25,
                minHeight: 48,
                fontWeight: 600,
                fontSize: "0.95rem",
                borderRadius: 1.5,
                textTransform: "none",
                boxShadow: "0 2px 8px rgba(25, 118, 210, 0.25)",
                "&:hover": {
                  bgcolor: "#1565c0",
                  boxShadow: "0 4px 12px rgba(25, 118, 210, 0.35)",
                },
                "&:focus-visible": {
                  outline: "2px solid #1976d2",
                  outlineOffset: 2,
                },
              }}
            >
              Enviar
            </Button>
          </Box>
        </Stack>
      </Box>

      {/* Modal de Confirmação e Encaminhamento */}
      <Dialog
        open={successDialogOpen}
        onClose={() => setSuccessDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        aria-labelledby="contact-success-title"
      >
        <DialogTitle id="contact-success-title" sx={{ fontWeight: 700, color: "#0f172a", pb: 1 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <CheckCircleOutlineIcon sx={{ color: "#16a34a", fontSize: "1.75rem" }} />
            <span>Solicitação Estruturada com Sucesso!</span>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" sx={{ color: "#334155", lineHeight: 1.6 }}>
              Seus dados foram organizados e o cliente de e-mail foi acionado para envio seguro a{" "}
              <strong>{CONTACT_INFO.email}</strong>.
            </Typography>
            <Alert severity="info" sx={{ bgcolor: "#eff6ff", color: "#1e40af", border: "1px solid #bfdbfe" }}>
              Nenhum dado é retido em servidores intermediários. Se seu programa de e-mail não abriu automaticamente, clique no botão abaixo para copiar a mensagem e colar no seu e-mail ou WhatsApp.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<ContentCopyIcon />}
            onClick={handleCopyMessage}
            sx={{ textTransform: "none", fontWeight: 600, minHeight: 44 }}
          >
            Copiar mensagem formatada
          </Button>
          <Button
            variant="contained"
            onClick={() => setSuccessDialogOpen(false)}
            sx={{ textTransform: "none", fontWeight: 600, bgcolor: "#1976d2", minHeight: 44 }}
          >
            Concluir
          </Button>
        </DialogActions>
      </Dialog>

      {/* Feedback de cópia */}
      <Snackbar
        open={copiedNotification}
        autoHideDuration={3000}
        onClose={() => setCopiedNotification(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert onClose={() => setCopiedNotification(false)} severity="success" sx={{ width: "100%" }}>
          Mensagem copiada para a área de transferência!
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default ContactForm;
