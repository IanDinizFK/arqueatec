export interface MapDataTile {
  readonly z: number;
  readonly x: number;
  readonly y: number;
  readonly bbox: string;
}

interface ParsedBoundingBox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

const WEB_MERCATOR_MAX_LATITUDE = 85.05112878;
const MAX_TILES_PER_VIEWPORT = 8;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function parseBoundingBox(bbox: string): ParsedBoundingBox | null {
  const values = bbox.split(",").map(Number);
  if (values.length !== 4 || values.some((value) => !Number.isFinite(value))) {
    return null;
  }

  const [west, south, east, north] = values;
  if (west === undefined || south === undefined || east === undefined || north === undefined) {
    return null;
  }
  if (west >= east || south >= north) {
    return null;
  }

  return {
    west: clamp(west, -180, 180),
    south: clamp(south, -WEB_MERCATOR_MAX_LATITUDE, WEB_MERCATOR_MAX_LATITUDE),
    east: clamp(east, -180, 180),
    north: clamp(north, -WEB_MERCATOR_MAX_LATITUDE, WEB_MERCATOR_MAX_LATITUDE),
  };
}

function longitudeToTileX(longitude: number, zoom: number): number {
  const tilesAtZoom = 2 ** zoom;
  return clamp(Math.floor(((longitude + 180) / 360) * tilesAtZoom), 0, tilesAtZoom - 1);
}

function latitudeToTileY(latitude: number, zoom: number): number {
  const tilesAtZoom = 2 ** zoom;
  const latitudeRadians = (clamp(latitude, -WEB_MERCATOR_MAX_LATITUDE, WEB_MERCATOR_MAX_LATITUDE) * Math.PI) / 180;
  const mercator = Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians));
  return clamp(Math.floor((1 - mercator / Math.PI) / 2 * tilesAtZoom), 0, tilesAtZoom - 1);
}

function tileToLongitude(x: number, zoom: number): number {
  return (x / 2 ** zoom) * 360 - 180;
}

function tileToLatitude(y: number, zoom: number): number {
  const mercator = Math.PI * (1 - (2 * y) / 2 ** zoom);
  return (Math.atan(Math.sinh(mercator)) * 180) / Math.PI;
}

function formatCoordinate(value: number): string {
  return value.toFixed(6);
}

function tilesForZoom(bbox: ParsedBoundingBox, zoom: number, buffer: number): MapDataTile[] {
  const tilesAtZoom = 2 ** zoom;
  const minX = clamp(longitudeToTileX(bbox.west, zoom) - buffer, 0, tilesAtZoom - 1);
  const maxX = clamp(longitudeToTileX(bbox.east, zoom) + buffer, 0, tilesAtZoom - 1);
  const minY = clamp(latitudeToTileY(bbox.north, zoom) - buffer, 0, tilesAtZoom - 1);
  const maxY = clamp(latitudeToTileY(bbox.south, zoom) + buffer, 0, tilesAtZoom - 1);
  const tiles: MapDataTile[] = [];

  for (let x = minX; x <= maxX; x += 1) {
    for (let y = minY; y <= maxY; y += 1) {
      const west = tileToLongitude(x, zoom);
      const east = tileToLongitude(x + 1, zoom);
      const north = tileToLatitude(y, zoom);
      const south = tileToLatitude(y + 1, zoom);
      tiles.push({
        z: zoom,
        x,
        y,
        bbox: [west, south, east, north].map(formatCoordinate).join(","),
      });
    }
  }

  return tiles;
}

/**
 * Converte o viewport em tiles Web Mercator estáveis. Um nível abaixo do zoom
 * visual reduz o número de requisições sem voltar a usar bboxes arbitrários.
 */
export function calcularTilesDoViewport(bbox: string, zoom: number): MapDataTile[] {
  const parsed = parseBoundingBox(bbox);
  if (!parsed) return [];

  let tileZoom = clamp(Math.round(zoom) - 1, 2, 13);
  let tiles = tilesForZoom(parsed, tileZoom, 1);

  if (tiles.length > MAX_TILES_PER_VIEWPORT) {
    tiles = tilesForZoom(parsed, tileZoom, 0);
  }

  while (tiles.length > MAX_TILES_PER_VIEWPORT && tileZoom > 2) {
    tileZoom -= 1;
    tiles = tilesForZoom(parsed, tileZoom, 0);
  }

  return tiles;
}
