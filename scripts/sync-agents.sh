#!/usr/bin/env bash
# sync-agents.sh — espelha .claude/skills/ em .agent/skills/ para compatibilidade
# com Google Antigravity, mantendo .claude/skills/ como fonte de verdade.
#
# Uso:
#   ./scripts/sync-agents.sh          # sincroniza
#   ./scripts/sync-agents.sh --check  # falha se houver divergência (CI)
#
# Convenção: edite apenas .claude/skills/. .agent/skills/ é gerado.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/.claude/skills"
DST="$ROOT/.agent/skills"

if [[ ! -d "$SRC" ]]; then
  echo "ERRO: $SRC não existe."
  exit 1
fi

MODE="${1:-sync}"

if [[ "$MODE" == "--check" ]]; then
  # README.md no destino é gerado por este script (cabeçalho informativo) e
  # intencionalmente não existe no fonte. Excluir do diff para o --check.
  if ! diff -rq --exclude=README.md "$SRC" "$DST" >/dev/null 2>&1; then
    echo "ERRO: .agent/skills/ está fora de sincronia com .claude/skills/."
    echo "Rode: ./scripts/sync-agents.sh"
    diff -rq --exclude=README.md "$SRC" "$DST" || true
    exit 1
  fi
  echo "OK: .agent/skills/ está sincronizado."
  exit 0
fi

mkdir -p "$DST"
rsync -a --delete \
  --exclude='.DS_Store' \
  "$SRC/" "$DST/"

# Cabeçalho informativo no .agent/skills/
cat > "$DST/README.md" <<'EOF'
# .agent/skills/ — gerado automaticamente

Este diretório é cópia de `.claude/skills/` para o **Google Antigravity** descobrir
as skills do DITEC SDD Kit.

**Não edite arquivos aqui.** Edite em `.claude/skills/` e rode:

```bash
./scripts/sync-agents.sh
```

Convenção:
- Claude Code lê `.claude/skills/<nome>/SKILL.md` (fonte de verdade).
- Antigravity lê `.agent/skills/<nome>/SKILL.md` (espelho).
- Slash commands no Antigravity ficam em `.agent/workflows/`.
EOF

echo "Sincronizado: $SRC → $DST"
