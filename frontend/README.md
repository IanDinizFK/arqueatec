# Arqueatec Frontend — Plataforma Web Institucional e QueimadasR

Aplicação web pública da **Arqueatec**, construída em React 19, TypeScript, Material UI (MUI), TanStack Query, MapLibre GL e Vite. Inclui o portal institucional e o painel analítico territorial **QueimadasR**.

---

## 1. Como Executar

### Pré-requisitos
- Node.js 20+
- npm 10+

### Instalação
```bash
npm install
```

### Desenvolvimento Local
```bash
npm run dev
```
Acesse em: `http://localhost:5173`. O Vite está pré-configurado com proxy reverso direcionando chamadas `/api/*` para o backend local em `http://localhost:8080`.

### Build de Produção
```bash
npm run build
```
Gera os artefatos otimizados com divisão automática de código em `dist/`.

---

## 2. Configuração de Ambiente

Para desenvolvimento, crie `frontend/.env.local`. Para a build da VM, crie
`frontend/.env.production.local` antes de executar `npm run build`. Ambos são
ignorados pelo Git:

```env
# URL base da API central da Arqueatec (padrão em dev: proxy local /api/v1)
VITE_API_BASE_URL=/api/v1

# Chave pública dos basemaps CARTO, restringida aos domínios da aplicação
VITE_CARTO_BASEMAPS_API_KEY=sua_chave_carto
```

> **Atenção:** variáveis `VITE_*` são incorporadas ao JavaScript no momento da
> build e podem ser vistas no navegador. Restrinja a chave no CARTO a
> `arqueatec.com.br` e aos demais domínios autorizados. Em produção, a aplicação
> exige comunicação estrita com a API Arqueatec via HTTPS; somente os tiles do
> basemap são obtidos diretamente do CARTO.

---

## 3. Testes Automatizados

### Testes Unitários e de Componentes (Vitest)
```bash
npm test
```
Ou em execução única:
```bash
npm test -- --run
```

### Testes End-to-End (Playwright)
```bash
npx playwright test
```

---

## 4. QueimadasR (Spec 022)

O módulo **QueimadasR** (`/queimadas`) é um observatório público com telemetria ambiental e monitoramento espacial de focos de calor:

- **Contrato de API Central:** Comunicação via `/api/v1/public/queimadas/*` com cache TanStack Query (stale 5 min, gc 30 min).
- **Rampa Térmica Acessível:** 5 faixas térmicas de severidade com sinalização dupla (cor + texto explícito).
- **Acessibilidade WCAG 2.1 AA:** Alvos de toque mínimos de 44×44 px, visualizações tabulares equivalentes para todos os gráficos e desativação de animações via `prefers-reduced-motion: reduce`.
- **Prevenção de CLS:** Alturas reservadas para todos os módulos e visualizadores de mapas.

Documentação detalhada:
- [Guia de Acessibilidade e Atribuições](docs/queimadas-acessibilidade.md)
- [Arquitetura de Integração e Performance](docs/queimadas-integracao.md)
