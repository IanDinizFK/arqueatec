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
# URL base opcional no desenvolvimento público (produção usa o proxy /api/v1)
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

## Frontend público e painel administrativo separados

O site e o painel são aplicações distintas. Localmente, execute `npm run dev` para o site em `http://localhost:5173` e `npm run dev:admin` para o painel em `http://localhost:5174/admin`. A API local continua em `127.0.0.1:8080` e é encaminhada pelos servidores Vite; essa porta direta é apenas para desenvolvimento local e não demonstra o isolamento de produção.

`npm run build` gera `dist/` (público) e `dist-admin/` (painel). Em produção, ambos usam `/api/v1` na própria origem, independentemente de `VITE_API_BASE_URL`; no desenvolvimento, o painel também usa sempre seu próprio proxy. Execute também o backend com o profile local para autorizar `http://localhost:5174` na sessão.

### Preparação para implantação

O Compose em `.devops/docker-compose.yaml` cria os proxies separados: o público permite `/api/v1/public/` e bloqueia `/admin` e as demais rotas de API; o administrativo encaminha autenticação, API administrativa e recursos públicos. À frente deles fica a borda HTTPS (`edge`, spec 031), o único serviço com portas no host:

- `https://arqueatec.com.br` → site público (`www` redireciona; HTTP vai para HTTPS);
- `https://arqueatec.com.br:8443/admin` → painel, somente para os IPs de `ARQUEATEC_ADMIN_ALLOWED_IPS` e com limite de tentativas no login. A porta própria mantém o painel em uma origem diferente da do site.

O certificado Let's Encrypt é emitido e renovado pelo serviço `certbot`. Passo a passo, variáveis e checagens em [`.devops/DEPLOY.md`](../.devops/DEPLOY.md).

Antes de considerar o isolamento ativo, verificar externamente que nenhum host, porta publicada, proxy ou endereço antigo da API permite alcançar `/api/v1/admin/**` ou `/api/v1/auth/**` fora da porta do painel. Uma chave JWT padrão antiga só deve ser considerada comprometida caso tenha sido utilizada fora de desenvolvimento: nesse caso é necessária rotação e invalidação das sessões.
