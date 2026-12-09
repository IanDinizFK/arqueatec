import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Métricas customizadas
const errorRate = new Rate('queimadas_errors');
const painelLatency = new Trend('queimadas_painel_duration');
const focosLatency = new Trend('queimadas_focos_duration');
const mvtLatency = new Trend('queimadas_mvt_duration');

export const options = {
  stages: [
    { duration: '30s', target: 25 },  // Ramp-up
    { duration: '1m', target: 100 },   // Carga sustentada com 100 VUs
    { duration: '30s', target: 100 },  // Pico
    { duration: '30s', target: 0 },    // Ramp-down
  ],
  thresholds: {
    // AC-005 & AC-007: JSON < 750ms p95, MVT < 1000ms p95, erros < 1%
    http_req_duration: ['p(95)<750', 'p(99)<1500'],
    'queimadas_painel_duration': ['p(95)<500'],
    'queimadas_focos_duration': ['p(95)<750'],
    'queimadas_mvt_duration': ['p(95)<300'],
    'queimadas_errors': ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080/api/v1/public/queimadas';

export default function () {
  // Simula distribuição de requisições de um usuário navegando no painel
  group('1. Painel Analítico Consolidado', () => {
    const res = http.get(`${BASE_URL}/painel?tipo=BRASIL&janelaDias=30`);
    painelLatency.add(res.timings.duration);
    const ok = check(res, {
      'status é 200': (r) => r.status === 200,
      'possui ETag': (r) => r.headers['ETag'] !== undefined,
      'possui total de focos': (r) => JSON.parse(r.body).focos.total !== undefined,
    });
    errorRate.add(!ok);

    // Validação de ETag / 304 Not Modified
    if (res.status === 200 && res.headers['ETag']) {
      const etag = res.headers['ETag'];
      const res304 = http.get(`${BASE_URL}/painel?tipo=BRASIL&janelaDias=30`, {
        headers: { 'If-None-Match': etag },
      });
      check(res304, {
        'status condicional é 304': (r) => r.status === 304,
      });
    }
  });

  sleep(0.5);

  group('2. Agregados Territoriais (Estados e Municípios)', () => {
    const resEstados = http.get(`${BASE_URL}/territorios/estados?janelaDias=30`);
    check(resEstados, {
      'estados status é 200': (r) => r.status === 200,
      'lista de estados não vazia': (r) => JSON.parse(r.body).itens.length > 0,
    });

    const resMunicipios = http.get(`${BASE_URL}/territorios/estados/25/municipios?janelaDias=30`);
    check(resMunicipios, {
      'municípios status é 200': (r) => r.status === 200,
    });
  });

  sleep(0.5);

  group('3. GeoJSON de Focos (Pontos / Grade Agrupada)', () => {
    const resFocos = http.get(`${BASE_URL}/focos?estadoId=25&janelaDias=30&zoom=7&bbox=-38.0,-8.5,-34.5,-6.0`);
    focosLatency.add(resFocos.timings.duration);
    const ok = check(resFocos, {
      'focos status é 200': (r) => r.status === 200,
      'tipo é FeatureCollection': (r) => JSON.parse(r.body).tipo === 'FeatureCollection',
      'features não ultrapassam 2.000': (r) => JSON.parse(r.body).features.length <= 2000,
    });
    errorRate.add(!ok);
  });

  sleep(0.5);

  group('4. Geometria Vetorial MVT (Malha IBGE 2024)', () => {
    const resMvt = http.get(`${BASE_URL}/geometrias/ibge-2024/0/0/0.mvt`);
    mvtLatency.add(resMvt.timings.duration);
    const ok = check(resMvt, {
      'MVT status é 200': (r) => r.status === 200,
      'Content-Type é application/vnd.mapbox-vector-tile': (r) =>
        r.headers['Content-Type'] && r.headers['Content-Type'].includes('application/vnd.mapbox-vector-tile'),
      'possui Cache-Control immutable': (r) =>
        r.headers['Cache-Control'] && r.headers['Cache-Control'].includes('immutable'),
    });
    errorRate.add(!ok);
  });

  sleep(1);
}
