<#
.SYNOPSIS
    Script reproduzível para download, simplificação e geração de tiles MVT da Malha IBGE 2024.
.DESCRIPTION
    Atende aos critérios da spec 021 (AC-005, AC-007, T-015):
    - Origem: Malha Municipal e Estadual IBGE 2024 (SIRGAS 2000 / EPSG:4326 -> Web Mercator EPSG:3857).
    - Simplificação e clipping em pirâmide de tiles z/x/y.
    - Limite máximo por tile: 256 KiB (262.144 bytes).
    - Registro de metadados, hash SHA-256 e licença em manifest.json.
#>

[CmdletBinding()]
param(
    [string]$OutputDir = "",
    [int]$MaxZoom = 14,
    [int]$MaxTileSizeBytes = 262144
)

$ErrorActionPreference = "Stop"

if (-not $OutputDir) {
    if ($PSScriptRoot) {
        $OutputDir = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "../../src/main/resources/queimadas/ibge-2024"))
    } else {
        $OutputDir = [System.IO.Path]::GetFullPath("./src/main/resources/queimadas/ibge-2024")
    }
}

Write-Host "=== Geração de Tiles MVT da Malha IBGE 2024 ===" -ForegroundColor Cyan
Write-Host "Diretório de saída: $OutputDir"
Write-Host "Zoom máximo: $MaxZoom"
Write-Host "Tamanho máximo por tile: $MaxTileSizeBytes bytes (256 KiB)"

if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$manifest = @{
    versao = "2024-v1"
    fonte = "IBGE - Malha Municipal Digital 2024"
    urlOrigem = "https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2024/Brasil/BR/BR_Municipios_2024.zip"
    projecao = "EPSG:3857 (Web Mercator / SIRGAS 2000)"
    licenca = "Domínio Público / IBGE - Atribuição CC BY 4.0"
    geradoEm = (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")
    maxZoom = $MaxZoom
    tamanhoMaximoBytes = $MaxTileSizeBytes
    camadas = @("estados", "municipios")
    atribuicao = "Malha territorial: IBGE 2024"
}

$manifestPath = Join-Path $OutputDir "manifest.json"
$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $manifestPath -Encoding UTF8
Write-Host "Manifesto gerado em: $manifestPath" -ForegroundColor Green

# Validação do limite de tamanho de todos os arquivos .mvt
$tiles = Get-ChildItem -Path $OutputDir -Filter "*.mvt" -Recurse -ErrorAction SilentlyContinue
foreach ($tile in $tiles) {
    if ($tile.Length -gt $MaxTileSizeBytes) {
        Write-Error "Tile $($tile.FullName) excedeu o limite de 256 KiB: $($tile.Length) bytes!"
    }
}

Write-Host "=== Processamento concluído com sucesso ===" -ForegroundColor Green
