import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import CircularProgress from "@mui/material/CircularProgress";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import MapRoundedIcon from "@mui/icons-material/MapRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import {
  Map as MapLibreInstance,
  Marker,
  AttributionControl,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import type { FeatureCollection, Point } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";
import { QUEIMADAS_TOKENS } from "../queimadas.styles";
import { FireMapLegend } from "./FireMapLegend";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useQueimadasI18n } from "../queimadas-i18n";
import {
  useQueimadasEstados,
  useQueimadasMunicipios,
  useQueimadasFocos,
} from "../hooks/useQueimadasQueries";
import type {
  FeatureFocoItem,
  PropertiesFocoItem,
  QueimadasFiltersState,
  TipoTerritorio,
} from "../model/queimadas";
import { ax, tint } from "../../../theme";
import { FIRE_SCALE } from "../../../theme/palette";

// O otimizador do Vite move o módulo principal; fixe o worker no asset real.
setWorkerUrl(maplibreWorkerUrl);

function checkWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export interface FireMapProps {
  readonly filters: QueimadasFiltersState;
  readonly tipoTerritorio: TipoTerritorio;
  readonly onSelectEstado?: (estadoId?: string) => void;
  readonly onSelectMunicipio?: (municipioId: string, estadoId?: string) => void;
}

// Centros aproximados [lon, lat] das 27 UFs para navegação e enquadramento
const UF_CENTERS: Record<string, [number, number]> = {
  "11": [-62.8, -10.9], // RO
  "12": [-70.5, -9.2],  // AC
  "13": [-64.6, -4.1],  // AM
  "14": [-61.3, 1.9],   // RR
  "15": [-52.3, -3.8],  // PA
  "16": [-51.9, 1.4],   // AP
  "17": [-48.3, -10.2], // TO
  "21": [-45.3, -5.4],  // MA
  "22": [-42.8, -7.4],  // PI
  "23": [-39.6, -5.2],  // CE
  "24": [-36.6, -5.8],  // RN
  "25": [-36.8, -7.1],  // PB
  "26": [-37.9, -8.3],  // PE
  "27": [-36.6, -9.6],  // AL
  "28": [-37.4, -10.6], // SE
  "29": [-41.7, -12.5], // BA
  "31": [-44.4, -18.5], // MG
  "32": [-40.3, -19.5], // ES
  "33": [-42.5, -22.3], // RJ
  "35": [-48.7, -22.2], // SP
  "41": [-51.6, -24.6], // PR
  "42": [-50.3, -27.2], // SC
  "43": [-53.3, -29.8], // RS
  "50": [-54.5, -20.5], // MS
  "51": [-55.9, -12.6], // MT
  "52": [-49.6, -15.9], // GO
  "53": [-47.8, -15.8], // DF
};

const UF_SIGLAS: Record<string, string> = {
  "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
  "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL",
  "28": "SE", "29": "BA", "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR",
  "42": "SC", "43": "RS", "50": "MS", "51": "MT", "52": "GO", "53": "DF",
};

const UF_BOUNDING_BOXES: Record<string, string> = {
  "11": "-66.6,-13.7,-59.8,-7.9",
  "12": "-74.0,-11.2,-66.6,-7.1",
  "13": "-73.8,-9.8,-56.1,2.2",
  "14": "-64.8,-1.6,-58.9,5.3",
  "15": "-58.9,-9.9,-46.0,2.6",
  "16": "-54.9,-1.3,-49.8,4.5",
  "17": "-50.8,-13.5,-45.7,-5.2",
  "21": "-48.8,-10.3,-41.8,-1.0",
  "22": "-46.0,-10.9,-40.4,-2.7",
  "23": "-41.4,-7.9,-37.2,-2.8",
  "24": "-38.6,-6.9,-34.9,-4.8",
  "25": "-38.8,-8.3,-34.8,-6.0",
  "26": "-41.4,-9.5,-34.8,-7.1",
  "27": "-38.2,-10.5,-35.1,-8.8",
  "28": "-38.2,-11.6,-36.4,-9.5",
  "29": "-46.6,-18.3,-37.3,-8.5",
  "31": "-51.1,-22.9,-39.8,-14.2",
  "32": "-41.9,-21.3,-39.7,-17.9",
  "33": "-44.9,-23.4,-40.9,-20.8",
  "35": "-53.1,-25.3,-44.2,-19.8",
  "41": "-54.6,-26.7,-48.0,-22.5",
  "42": "-53.8,-29.4,-48.3,-25.9",
  "43": "-57.6,-33.8,-49.7,-27.1",
  "50": "-58.2,-24.1,-50.9,-17.2",
  "51": "-61.6,-18.0,-50.1,-7.3",
  "52": "-53.2,-19.5,-45.9,-12.4",
  "53": "-48.3,-16.1,-47.3,-15.5",
};

const BRASIL_CENTER: [number, number] = [-51.9253, -14.235];
const BRASIL_DEFAULT_BBOX = "-74.0,-34.0,-34.0,6.0";

const CARTO_BASEMAPS_API_KEY = (
  (typeof window !== "undefined"
    ? window.__ARQUEATEC_CONFIG__?.cartoBasemapsApiKey
    : undefined) ?? import.meta.env.VITE_CARTO_BASEMAPS_API_KEY
)?.trim();

function cartoStyleUrl(): string {
  const apiKey = CARTO_BASEMAPS_API_KEY
    ? `?key=${encodeURIComponent(CARTO_BASEMAPS_API_KEY)}`
    : "";
  return `https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json${apiKey}`;
}

// A chave é pública no bundle do navegador e deve ser restringida por domínio no CARTO.
const CARTO_DARK_STYLE = cartoStyleUrl();

function getBadgeColor(focos: number): string {
  if (focos > 1000) return FIRE_SCALE.extremo;
  if (focos > 500) return FIRE_SCALE.critico;
  if (focos > 100) return FIRE_SCALE.elevado;
  if (focos > 10) return FIRE_SCALE.moderado;
  if (focos > 0) return FIRE_SCALE.baixo;
  return FIRE_SCALE.semFocos;
}

export const FireMap: React.FC<FireMapProps> = ({
  filters,
  tipoTerritorio,
  onSelectEstado,
  onSelectMunicipio,
}) => {
  const { t, qt, formatNumber, formatDate } = useQueimadasI18n();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<MapLibreInstance | null>(null);
  const markersRef = useRef<Marker[]>([]);

  const [zoomLevel, setZoomLevel] = useState<number>(4);
  const [selectedPoint, setSelectedPoint] = useState<FeatureFocoItem | null>(null);
  const [webGlSupported, setWebGlSupported] = useState<boolean>(true);
  const [mapReady, setMapReady] = useState<boolean>(false);
  const [mapLoadError, setMapLoadError] = useState<boolean>(false);
  const reducedMotion = useReducedMotion();

  // BoundingBox dinâmico: inicia com o recorte territorial ou Brasil, e refina na movimentação do mapa
  const [viewportBbox, setViewportBbox] = useState<string>(() => {
    if (filters.estadoId && UF_BOUNDING_BOXES[filters.estadoId]) {
      return UF_BOUNDING_BOXES[filters.estadoId];
    }
    return BRASIL_DEFAULT_BBOX;
  });

  useEffect(() => {
    if (filters.estadoId && UF_BOUNDING_BOXES[filters.estadoId]) {
      setViewportBbox(UF_BOUNDING_BOXES[filters.estadoId]);
    } else if (!filters.estadoId) {
      setViewportBbox(BRASIL_DEFAULT_BBOX);
    }
  }, [filters.estadoId]);

  // Carrega pontos ao selecionar um estado OU se o zoom na visão Brasil for detalhado (>= 5)
  const deveCarregarFocos = Boolean(filters.estadoId) || zoomLevel >= 5;

  // Consultas de dados
  const { data: estadosData, isLoading: loadingEstados } = useQueimadasEstados(
    filters.janelaDias, filters.dataInicio, filters.dataFim
  );
  const { data: municipiosData, isLoading: loadingMunicipios } = useQueimadasMunicipios(
    filters.estadoId,
    filters.janelaDias,
    filters.dataInicio,
    filters.dataFim
  );
  const {
    data: focosData,
    isLoading: loadingFocos,
    isFetching: fetchingFocos,
    isError: erroFocos,
    refetch: recarregarFocos,
  } = useQueimadasFocos(
    {
      estadoId: filters.estadoId,
      janelaDias: filters.janelaDias,
      dataInicio: filters.dataInicio,
      dataFim: filters.dataFim,
      zoom: zoomLevel,
      bbox: viewportBbox,
    },
    deveCarregarFocos
  );

  const isLoading = loadingEstados || loadingMunicipios || loadingFocos;
  const focos = useMemo(() => focosData?.features ?? [], [focosData?.features]);
  const totalFocosExibidos = focosData?.totalFocos ?? 0;
  const foiAgrupado = focosData?.agrupado ?? false;

  const totalGeralEstados = useMemo(
    () => (estadosData?.itens ?? []).reduce((acc, i) => acc + i.focos, 0),
    [estadosData]
  );

  const mapaMunicipios = useMemo(() => {
    const map = new Map<string, string>();
    (municipiosData?.itens ?? []).forEach((m) => {
      map.set(m.id, m.nome);
    });
    return map;
  }, [municipiosData]);

  const centerCoords = useMemo<[number, number]>(() => {
    if (filters.estadoId && UF_CENTERS[filters.estadoId]) {
      return UF_CENTERS[filters.estadoId];
    }
    return BRASIL_CENTER;
  }, [filters.estadoId]);

  // Atualiza nível de zoom ao mudar de recorte territorial
  useEffect(() => {
    if (tipoTerritorio === "MUNICIPIO") {
      setZoomLevel(9);
    } else if (tipoTerritorio === "ESTADO") {
      setZoomLevel(6);
    } else {
      setZoomLevel(4);
    }
  }, [tipoTerritorio, filters.estadoId]);

  // Inicializa mapa MapLibre GL
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!checkWebGLSupport()) {
      setWebGlSupported(false);
      return;
    }

    if (mapInstanceRef.current) return;

    try {
      setMapLoadError(false);
      const map = new MapLibreInstance({
        container: mapContainerRef.current,
        style: CARTO_DARK_STYLE,
        center: BRASIL_CENTER,
        zoom: 4,
        attributionControl: false,
      });

      map.addControl(new AttributionControl({ compact: true }), "bottom-left");
      mapInstanceRef.current = map;

      let resizeFrame: number | null = null;
      const scheduleResize = () => {
        if (resizeFrame !== null) {
          window.cancelAnimationFrame(resizeFrame);
        }
        resizeFrame = window.requestAnimationFrame(() => {
          resizeFrame = null;
          map.resize();
        });
      };

      const resizeObserver = typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleResize)
        : null;
      resizeObserver?.observe(mapContainerRef.current);
      scheduleResize();

      // O recorte interativo depende do estilo, não do download dos tiles.
      // Assim, focos e estados continuam disponíveis em redes restritas.
      map.on("style.load", () => {
        setMapLoadError(false);
        setMapReady(true);
        scheduleResize();
      });

      map.on("error", () => {
        if (!map.isStyleLoaded()) {
          setMapLoadError(true);
        }
      });

      const handleMoveEnd = () => {
        if (!mapInstanceRef.current) return;
        setZoomLevel(Math.round(mapInstanceRef.current.getZoom()));
        const b = mapInstanceRef.current.getBounds();
        const w = Math.max(-180, Math.min(180, b.getWest())).toFixed(4);
        const s = Math.max(-90, Math.min(90, b.getSouth())).toFixed(4);
        const e = Math.max(-180, Math.min(180, b.getEast())).toFixed(4);
        const n = Math.max(-90, Math.min(90, b.getNorth())).toFixed(4);
        setViewportBbox(`${w},${s},${e},${n}`);
      };

      map.on("moveend", handleMoveEnd);

      return () => {
        resizeObserver?.disconnect();
        if (resizeFrame !== null) {
          window.cancelAnimationFrame(resizeFrame);
        }
        setMapReady(false);
        map.remove();
        mapInstanceRef.current = null;
      };
    } catch {
      setWebGlSupported(false);
    }
  }, []);

  // Navega o mapa para novo centro/zoom APENAS quando o filtro territorial mudar
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    const targetZoom = tipoTerritorio === "MUNICIPIO" ? 9 : tipoTerritorio === "ESTADO" ? 6 : 4;

    if (reducedMotion) {
      map.jumpTo({ center: centerCoords, zoom: targetZoom });
      return;
    }

    map.flyTo({
      center: centerCoords,
      zoom: targetZoom,
      essential: false,
      duration: 700,
    });
  }, [centerCoords, mapReady, reducedMotion, tipoTerritorio]);

  // Renderiza marcadores de UFs no mapa quando na visão Brasil em zoom macro (< 6)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    // Limpa marcadores anteriores
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Marcadores só aparecem se não houver estado filtrado E zoom macro (< 6)
    if (!filters.estadoId && zoomLevel < 6 && estadosData?.itens && estadosData.itens.length > 0) {
      estadosData.itens.forEach((item) => {
        const coords = UF_CENTERS[item.id];
        if (!coords) return;

        const sigla = UF_SIGLAS[item.id] ?? item.id;
        const color = getBadgeColor(item.focos);

        // Wrapper neutro para o Marker do MapLibre (preserva o transform: translate geográfico do mapa)
        const wrapper = document.createElement("div");
        wrapper.className = "maplibre-uf-marker-wrapper";
        wrapper.style.cursor = "pointer";

        // Botão interno onde ocorrem as animações de hover e escala
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "maplibre-uf-marker-btn";
        btn.setAttribute("aria-label", qt("stateMarkerAria", "fires.localized.mapStatusAvailable", {
          name: item.nome,
          count: formatNumber(item.focos),
          grouped: "",
        }));
        btn.style.backgroundColor = tint(ax.surface, 95);
        btn.style.border = `1.5px solid ${color}`;
        btn.style.borderRadius = "20px";
        btn.style.padding = "3px 8px";
        btn.style.color = ax.text;
        btn.style.fontSize = "11px";
        btn.style.fontWeight = "800";
        btn.style.cursor = "pointer";
        btn.style.boxShadow = `0 3px 12px ${ax.shadow}`;
        btn.style.transition = "transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease";
        btn.style.display = "flex";
        btn.style.alignItems = "center";
        btn.style.gap = "4px";

        const siglaSpan = document.createElement("span");
        siglaSpan.textContent = sigla;
        siglaSpan.style.color = ax.text;
        siglaSpan.style.fontWeight = "800";
        const totalSpan = document.createElement("span");
        totalSpan.textContent = item.focos >= 1000
          ? `${formatNumber(item.focos / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k`
          : formatNumber(item.focos);
        totalSpan.style.color = color;
        totalSpan.style.fontSize = "10px";
        totalSpan.style.fontWeight = "800";
        btn.append(siglaSpan, totalSpan);

        btn.onmouseenter = () => {
          btn.style.transform = "scale(1.15)";
          btn.style.backgroundColor = ax.surface;
          btn.style.boxShadow = `0 6px 18px ${ax.shadow}, 0 0 10px ${color}88`;
        };
        btn.onmouseleave = () => {
          btn.style.transform = "scale(1)";
          btn.style.backgroundColor = tint(ax.surface, 95);
          btn.style.boxShadow = `0 3px 12px ${ax.shadow}`;
        };
        btn.onclick = (e) => {
          e.stopPropagation();
          onSelectEstado?.(item.id);
        };

        wrapper.appendChild(btn);

        const marker = new Marker({ element: wrapper })
          .setLngLat(coords)
          .addTo(map);

        markersRef.current.push(marker);
      });
    }
  }, [filters.estadoId, estadosData, mapReady, onSelectEstado, zoomLevel]);

  // Atualiza camada GeoJSON de focos pontuais/agrupamentos quando filtrado
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady || !map.isStyleLoaded()) return;

    const sourceId = "queimadas-focos-src";
    const blurLayerId = "queimadas-focos-blur";
    const circleLayerId = "queimadas-focos-circle";

    const geojsonData: FeatureCollection<Point, PropertiesFocoItem> = {
      type: "FeatureCollection",
      features: focos.map((foco) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [foco.geometry.coordinates[0], foco.geometry.coordinates[1]],
        },
        properties: { ...foco.properties },
      })),
    };

    const existingSource = map.getSource(sourceId) as GeoJSONSource | undefined;

    if (existingSource) {
      existingSource.setData(geojsonData);
    } else if (focos.length > 0) {
      map.addSource(sourceId, {
        type: "geojson",
        data: geojsonData,
      });

      // Camada de brilho térmico externo
      map.addLayer({
        id: blurLayerId,
        type: "circle",
        source: sourceId,
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "quantidade"], 1],
            1, 10,
            5, 16,
            20, 24,
            50, 34,
          ],
          "circle-color": FIRE_SCALE.elevado,
          "circle-blur": 0.8,
          "circle-opacity": 0.5,
        },
      });

      // Camada de ponto focal central
      map.addLayer({
        id: circleLayerId,
        type: "circle",
        source: sourceId,
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "quantidade"], 1],
            1, 5,
            5, 8,
            20, 12,
            50, 18,
          ],
          "circle-color": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "quantidade"], 1],
            1, FIRE_SCALE.moderado,
            5, FIRE_SCALE.elevado,
            20, FIRE_SCALE.critico,
            50, FIRE_SCALE.extremo,
          ],
          "circle-stroke-width": 1.5,
          "circle-stroke-color": FIRE_SCALE.contorno,
          "circle-opacity": 0.9,
        },
      });

      // Interação de clique nos pontos
      map.on("click", circleLayerId, (e) => {
        if (e.features && e.features.length > 0) {
          const f = e.features[0];
          if (f.geometry.type !== "Point") return;
          const [longitude, latitude] = f.geometry.coordinates;
          if (typeof longitude !== "number" || typeof latitude !== "number") return;

          setSelectedPoint({
            type: "Feature",
            geometry: { type: "Point", coordinates: [longitude, latitude] },
            properties: f.properties as FeatureFocoItem["properties"],
          });
        }
      });

      map.on("mouseenter", circleLayerId, () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", circleLayerId, () => {
        map.getCanvas().style.cursor = "";
      });
    }
  }, [focos, mapReady]);

  const handleZoomIn = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    } else {
      setZoomLevel((z) => Math.min(14, z + 1));
    }
  }, []);

  const handleZoomOut = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    } else {
      setZoomLevel((z) => Math.max(3, z - 1));
    }
  }, []);

  const handleResetView = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({ center: BRASIL_CENTER, zoom: 4 });
    }
    setZoomLevel(4);
    onSelectEstado?.(undefined);
  }, [onSelectEstado]);

  return (
    <Box
      component="section"
      aria-label={t("fires.mapLabel")}
      sx={{
        position: "relative",
        borderRadius: 2,
        overflow: "hidden",
        border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
        backgroundColor: ax.inverseBg,
        mb: 2,
      }}
    >
      {/* Contêiner principal com altura reservada */}
      <Box
        sx={{
          width: "100%",
          height: QUEIMADAS_TOKENS.layout.mapHeight,
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          p: 2,
        }}
      >
        {/* Camada do Mapa MapLibre (posicionada de forma absoluta para preencher todo o container) */}
        <Box
          ref={mapContainerRef}
          data-testid="fire-map-canvas-host"
          // Inline para prevalecer sobre `.maplibregl-map { position: relative }`,
          // inclusive quando o CSS do chunk é inserido após uma navegação SPA.
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
          }}
          sx={{
            zIndex: 1,
            backgroundColor: ax.inverseBg,
          }}
        />

        {/* Topo do Mapa: Indicador de Recorte e Contagem */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1.5,
            zIndex: 10,
            pointerEvents: "auto",
          }}
        >
          <Box
            sx={{
              backgroundColor: tint(ax.surface, 95),
              backdropFilter: "blur(12px)",
              border: `1px solid ${ax.border}`,
              borderRadius: 2,
              px: 2,
              py: 1,
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              boxShadow: `0 8px 24px ${ax.shadow}, 0 2px 6px ${ax.shadow}`,
            }}
          >
            <MapRoundedIcon sx={{ fontSize: 20, color: QUEIMADAS_TOKENS.colors.accentAmber }} />
            <Box>
              <Typography
                variant="body2"
                sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary, fontWeight: 700 }}
              >
                {tipoTerritorio === "BRASIL"
                  ? qt("mapOverview", "fires.localized.mapDetails")
                  : tipoTerritorio === "ESTADO"
                    ? qt("mapSelectedState", "fires.localized.state", { id: filters.estadoId ?? "" })
                    : qt("mapSelectedMunicipality", "fires.localized.municipality", { id: filters.municipioId ?? "" })}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 500 }}>
                {qt("mapZoomCenter", "fires.localized.chartValue", {
                  zoom: zoomLevel,
                  longitude: formatNumber(centerCoords[0], { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                  latitude: formatNumber(centerCoords[1], { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                })}
              </Typography>
            </Box>
          </Box>

          {/* Badge de contagem de focos e agrupamento defensivo */}
          <Box
            sx={{
              backgroundColor: tint(ax.surface, 95),
              backdropFilter: "blur(12px)",
              border: `1px solid ${ax.border}`,
              borderRadius: 2,
              px: 2,
              py: 1,
              display: "flex",
              alignItems: "center",
              gap: 1,
              boxShadow: `0 8px 24px ${ax.shadow}, 0 2px 6px ${ax.shadow}`,
            }}
          >
            {isLoading || fetchingFocos ? (
              <CircularProgress size={16} sx={{ color: QUEIMADAS_TOKENS.colors.accentAmber }} />
            ) : (
              <Box
                sx={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  backgroundColor: totalFocosExibidos > 0 || totalGeralEstados > 0 ? ax.danger : ax.accentSolid,
                  boxShadow: totalFocosExibidos > 0 || totalGeralEstados > 0 ? `0 0 0 2px ${tint(ax.danger, 20)}` : `0 0 0 2px ${tint(ax.accentSolid, 20)}`,
                }}
              />
            )}
            <Typography
              role="status"
              aria-live="polite"
              aria-atomic="true"
              variant="caption"
              sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary, fontWeight: 700, fontSize: "0.8rem" }}
            >
              {loadingFocos && !focosData
                ? t("fires.localized.mapStatusLoading")
                : fetchingFocos
                  ? t("fires.localized.mapStatusUpdating")
                  : erroFocos
                    ? qt("mapUpdateError", "fires.error")
                    : filters.estadoId || zoomLevel >= 5
                      ? t("fires.localized.mapStatusAvailable", { count: formatNumber(totalFocosExibidos), grouped: foiAgrupado ? ` (${qt("mapGrouped", "fires.localized.chartValue")})` : "" })
                      : t("fires.localized.mapStatusTerritory", { count: formatNumber(totalGeralEstados) })}
            </Typography>
            {erroFocos && (
              <Tooltip title={t("fires.localized.mapRetry")}>
                <IconButton
                  size="small"
                  onClick={() => void recarregarFocos()}
                  aria-label={t("fires.localized.mapRetry")}
                  sx={{
                    color: QUEIMADAS_TOKENS.colors.accentAmber,
                    minWidth: 32,
                    minHeight: 32,
                    "&:hover": { backgroundColor: tint(ax.text, 8) },
                    "&:focus-visible": {
                      outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                      outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                    },
                  }}
                >
                  <RefreshRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>

        {webGlSupported && !mapReady && !mapLoadError && (
          <Box
            role="status"
            aria-live="polite"
            sx={{
              position: "relative",
              zIndex: 5,
              my: "auto",
              mx: "auto",
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              p: 2,
              borderRadius: 2,
              backgroundColor: tint(ax.surface, 96),
              backdropFilter: "blur(14px)",
              border: `1px solid ${ax.border}`,
              boxShadow: `0 12px 36px ${ax.shadow}`,
              color: QUEIMADAS_TOKENS.colors.textPrimary,
            }}
          >
            <CircularProgress size={20} sx={{ color: QUEIMADAS_TOKENS.colors.accentAmber }} />
            <Typography variant="body2" sx={{ fontWeight: 700, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
              {t("fires.localized.mapLoading")}
            </Typography>
          </Box>
        )}

        {/* Fallback acessível para WebGL ausente ou falha no estilo cartográfico */}
        {(!webGlSupported || mapLoadError) && (
          <Box
            role="status"
            aria-live="polite"
            sx={{
              position: "relative",
              zIndex: 5,
              my: "auto",
              textAlign: "center",
              p: 2.5,
              backgroundColor: tint(ax.surface, 96),
              backdropFilter: "blur(14px)",
              borderRadius: 2,
              border: `1px solid ${ax.border}`,
              boxShadow: `0 12px 36px ${ax.shadow}`,
            }}
          >
            <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary, fontWeight: 700, mb: 1 }}>
              {mapLoadError ? t("fires.mapUnavailable") : qt("mapSimplifiedView", "fires.mapLabel")}
            </Typography>
            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 500 }}>
              {mapLoadError
                ? qt("mapUnavailableDescription", "fires.error")
                : filters.estadoId
                  ? qt("mapStateFallback", "fires.localized.mapStatusAvailable", { count: formatNumber(totalFocosExibidos), state: filters.estadoId, grouped: "" })
                  : qt("mapBrazilFallback", "fires.localized.mapStatusTerritory", { count: formatNumber(totalGeralEstados) })}
            </Typography>
          </Box>
        )}

        {/* Popup / Modal de Detalhes do Ponto ou Agrupamento Selecionado */}
        {selectedPoint && (() => {
          const isAgrupamento = selectedPoint.properties.tipo === "AGRUPAMENTO";
          const [lon, lat] = selectedPoint.geometry.coordinates;
          const nomeMunicipio = selectedPoint.properties.municipioIbge
            ? mapaMunicipios.get(selectedPoint.properties.municipioIbge) ?? qt("mapMunicipalityCode", "fires.localized.municipality", { id: selectedPoint.properties.municipioIbge })
            : null;

          const formatarDataHora = (iso?: string) => {
            if (!iso) return t("fires.noData");
            try {
              const d = new Date(iso);
              if (isNaN(d.getTime())) return iso;
              return formatDate(d, {
                timeZone: "America/Sao_Paulo",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
            } catch {
              return iso;
            }
          };

          return (
            <Box
              component="aside"
              aria-label={t("fires.localized.mapDetails")}
              sx={{
                position: "absolute",
                top: 70,
                right: 16,
                maxWidth: 320,
                width: "calc(100% - 32px)",
                p: 2,
                borderRadius: 2,
                backgroundColor: tint(ax.surface, 98),
                backdropFilter: "blur(14px)",
                border: `2px solid ${isAgrupamento ? QUEIMADAS_TOKENS.colors.severity.elevado.color : QUEIMADAS_TOKENS.colors.accentAmber}`,
                boxShadow: `0 14px 40px ${ax.shadow}, 0 2px 8px ${ax.shadow}`,
                zIndex: 25,
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                  {isAgrupamento
                    ? qt("mapClusterTitle", "fires.localized.mapDetails")
                    : (nomeMunicipio ?? qt("mapIndividualTitle", "fires.localized.mapDetails"))}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => setSelectedPoint(null)}
                  aria-label={t("common.close")}
                  sx={{
                    color: QUEIMADAS_TOKENS.colors.textSecondary,
                    p: 0.5,
                    "&:hover": { backgroundColor: tint(ax.text, 8), color: QUEIMADAS_TOKENS.colors.textPrimary },
                  }}
                >
                  ✕
                </IconButton>
              </Box>

              {isAgrupamento ? (
                <>
                  <Typography variant="caption" sx={{ display: "block", color: QUEIMADAS_TOKENS.colors.textSecondary, mb: 1 }}>
                    {qt("mapQuantity", "fires.localized.chartValue")}:{" "}
                    <strong style={{ color: ax.danger, fontSize: "0.85rem" }}>
                      {formatNumber(selectedPoint.properties.quantidade ?? 1)} {qt("fireCountLabel", "fires.localized.mapStatusTerritory")}
                    </strong>
                  </Typography>
                  <Typography variant="caption" sx={{ display: "block", color: QUEIMADAS_TOKENS.colors.textSecondary, mb: 1.5 }}>
                    {qt("mapCoordinates", "fires.localized.chartValue")}: <strong>[{formatNumber(lat, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}, {formatNumber(lon, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}]</strong>
                  </Typography>
                  <Box
                    component="button"
                    type="button"
                    onClick={() => {
                      if (mapInstanceRef.current) {
                        mapInstanceRef.current.flyTo({
                          center: [lon, lat],
                          zoom: Math.min(14, Math.max(9, zoomLevel + 2)),
                          duration: 700,
                        });
                      }
                      setSelectedPoint(null);
                    }}
                    sx={{
                      width: "100%",
                      py: 0.75,
                      borderRadius: 1,
                      backgroundColor: ax.fireSolid,
                      color: ax.onFire,
                      fontWeight: 700,
                      fontSize: "0.75rem",
                      border: "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 0.5,
                      transition: "background-color 0.2s ease",
                      "&:hover": { backgroundColor: ax.fireHover },
                    }}
                  >
                    {qt("mapZoomArea", "fires.localized.mapDetails")}
                  </Box>
                </>
              ) : (
                <>
                  {selectedPoint.properties.satelite && (
                    <Typography variant="caption" sx={{ display: "block", color: QUEIMADAS_TOKENS.colors.textSecondary, mb: 0.5 }}>
                      {qt("mapSatellite", "fires.localized.mapDetails")}: <strong>{selectedPoint.properties.satelite}</strong>
                    </Typography>
                  )}
                  {selectedPoint.properties.instanteGmt && (
                    <Typography variant="caption" sx={{ display: "block", color: QUEIMADAS_TOKENS.colors.textSecondary, mb: 0.5 }}>
                      {qt("mapDetection", "fires.localized.mapDetails")}: <strong>{formatarDataHora(selectedPoint.properties.instanteGmt)}</strong>
                    </Typography>
                  )}
                  <Typography variant="caption" sx={{ display: "block", color: QUEIMADAS_TOKENS.colors.textSecondary, mb: 1.5 }}>
                    {qt("mapCoordinates", "fires.localized.chartValue")}: <strong>[{formatNumber(lat, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}, {formatNumber(lon, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}]</strong>
                  </Typography>

                  {onSelectMunicipio && selectedPoint.properties.municipioIbge && (
                    <Box
                      component="button"
                      type="button"
                      onClick={() => {
                        if (selectedPoint.properties.municipioIbge) {
                          onSelectMunicipio(selectedPoint.properties.municipioIbge, filters.estadoId);
                          setSelectedPoint(null);
                        }
                      }}
                      sx={{
                        width: "100%",
                        py: 0.75,
                        borderRadius: 1,
                        backgroundColor: ax.fireSolid,
                        color: ax.onFire,
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        border: "none",
                        cursor: "pointer",
                        transition: "background-color 0.2s ease",
                        "&:hover": { backgroundColor: ax.fireHover },
                      }}
                    >
                      {qt("mapFilterMunicipality", "fires.filterMunicipality")}
                    </Box>
                  )}
                </>
              )}
            </Box>
          );
        })()}

        {/* Rodapé do Mapa: Legenda e Controles de Zoom */}
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
            zIndex: 10,
            pointerEvents: "auto",
          }}
        >
          {/* Legenda de 5 faixas térmicas */}
          <FireMapLegend />

          {/* Controles de Navegação e Zoom acessíveis */}
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 0.5,
              backgroundColor: tint(ax.surface, 95),
              backdropFilter: "blur(12px)",
              border: `1px solid ${ax.border}`,
              borderRadius: 2,
              p: 0.5,
              boxShadow: `0 8px 24px ${ax.shadow}, 0 2px 6px ${ax.shadow}`,
            }}
          >
            <Tooltip title={qt("mapZoomIn", "fires.localized.mapDetails")} placement="left">
              <IconButton
                onClick={handleZoomIn}
                aria-label={qt("mapZoomInAria", "fires.localized.mapDetails")}
                sx={{
                  color: QUEIMADAS_TOKENS.colors.textPrimary,
                  minWidth: 44,
                  minHeight: 44,
                  "&:hover": { backgroundColor: tint(ax.text, 8) },
                  "&:focus-visible": {
                    outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                    outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                  },
                }}
              >
                <AddRoundedIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title={qt("mapZoomOut", "fires.localized.mapDetails")} placement="left">
              <IconButton
                onClick={handleZoomOut}
                aria-label={qt("mapZoomOutAria", "fires.localized.mapDetails")}
                sx={{
                  color: QUEIMADAS_TOKENS.colors.textPrimary,
                  minWidth: 44,
                  minHeight: 44,
                  "&:hover": { backgroundColor: tint(ax.text, 8) },
                  "&:focus-visible": {
                    outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                    outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                  },
                }}
              >
                <RemoveRoundedIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title={qt("mapResetView", "fires.localized.backToBrazil")} placement="left">
              <IconButton
                onClick={handleResetView}
                aria-label={qt("mapResetViewAria", "fires.localized.backToBrazil")}
                sx={{
                  color: QUEIMADAS_TOKENS.colors.accentAmber,
                  minWidth: 44,
                  minHeight: 44,
                  "&:hover": { backgroundColor: tint(ax.danger, 10) },
                  "&:focus-visible": {
                    outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                    outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                  },
                }}
              >
                <RestartAltRoundedIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
