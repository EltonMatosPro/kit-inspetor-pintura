/**
 * Cálculos de pintura industrial usados na inspeção.
 *
 * Funções puras: recebem números, devolvem números ou objetos. Nada de
 * DOM aqui, para que cada conta possa ser testada sozinha
 * (tests/calculos.test.js) e reaproveitada em outra tela ou sistema.
 *
 * Unidades:
 *   espessura em µm · sólidos por volume (SV) e diluição em % ·
 *   área em m² · volume em L · temperatura em °C · umidade em %
 */

/** Garante número finito; caso contrário, lança erro com o nome do campo. */
function numero(valor, campo, { min = -Infinity, max = Infinity } = {}) {
  const n = typeof valor === "string" ? Number(valor.replace(",", ".")) : valor;
  if (!Number.isFinite(n)) throw new RangeError(`${campo}: informe um número.`);
  if (n < min || n > max) throw new RangeError(`${campo}: fora da faixa (${min} a ${max}).`);
  return n;
}

/**
 * Sólidos por volume da tinta já diluída.
 * SVcorr = SV × 100 / (100 + %dil)
 */
export function svCorrigido(sv, diluicao = 0) {
  sv = numero(sv, "SV", { min: 0.1, max: 100 });
  diluicao = numero(diluicao, "Diluição", { min: 0, max: 100 });
  return (sv * 100) / (100 + diluicao);
}

/**
 * Espessura de película úmida a aplicar para chegar à seca desejada.
 * EPU = EPS × (100 + %dil) / SV
 *
 * A diluição entra uma vez só: a fórmula acima já é a EPS dividida pelo
 * SV corrigido. (A versão antiga da calculadora aplicava a diluição duas
 * vezes e pedia película úmida acima do necessário.)
 */
export function espessuraUmida(eps, sv, diluicao = 0) {
  eps = numero(eps, "EPS", { min: 0 });
  return eps / (svCorrigido(sv, diluicao) / 100);
}

/**
 * Espessura de película seca resultante de uma película úmida.
 * EPS = EPU × SV / (100 + %dil)
 */
export function espessuraSeca(epu, sv, diluicao = 0) {
  epu = numero(epu, "EPU", { min: 0 });
  return (epu * svCorrigido(sv, diluicao)) / 100;
}

/**
 * Quanto de cada componente para um volume de tinta pronta.
 * O diluente é calculado sobre a mistura A + B.
 */
export function mistura(partesA, partesB, volume, diluicao = 0) {
  partesA = numero(partesA, "Partes de A", { min: 0.0001 });
  partesB = numero(partesB, "Partes de B", { min: 0 });
  volume = numero(volume, "Volume", { min: 0.0001 });
  diluicao = numero(diluicao, "Diluição", { min: 0, max: 100 });
  const total = partesA + partesB;
  const a = (partesA / total) * volume;
  const b = (partesB / total) * volume;
  return { a, b, diluente: (a + b) * (diluicao / 100) };
}

/**
 * Perda típica por método de aplicação, em %. É ponto de partida: o
 * inspetor ajusta para a peça e o ambiente dele.
 */
export const PERDA_TIPICA = {
  pincel: 15,
  rolo: 20,
  "pistola-convencional": 40,
  "pistola-airless": 20,
};

/**
 * Rendimento teórico e prático, em m²/L de tinta pronta.
 * RT = SVcorr × 10 / EPS          RP = RT × (1 − perda/100)
 */
export function rendimento(eps, sv, diluicao = 0, perda = 0) {
  eps = numero(eps, "EPS", { min: 0.1 });
  perda = numero(perda, "Perda", { min: 0, max: 99 });
  const teorico = (svCorrigido(sv, diluicao) * 10) / eps;
  return { teorico, pratico: teorico * (1 - perda / 100) };
}

/**
 * Litros de tinta pronta para pintar uma área numa espessura seca.
 * L = A × EPS / (SVcorr × 10) ÷ (1 − perda/100)
 *
 * (A versão antiga multiplicava em vez de dividir por 10 e devolvia um
 * valor 100 vezes maior.)
 */
export function consumo(area, eps, sv, diluicao = 0, perda = 0) {
  area = numero(area, "Área", { min: 0 });
  const { pratico } = rendimento(eps, sv, diluicao, perda);
  return area / pratico;
}

/** Embalagens necessárias para um volume, arredondando para cima. */
export function embalagens(litros, volumeEmbalagem) {
  litros = numero(litros, "Litros", { min: 0 });
  volumeEmbalagem = numero(volumeEmbalagem, "Embalagem", { min: 0.01 });
  if (litros === 0) return 0;
  return Math.ceil(litros / volumeEmbalagem - 1e-9);
}

/** Custo da tinta por m²: preço do litro dividido pelo rendimento prático. */
export function custoPorM2(precoLitro, rendimentoPratico) {
  precoLitro = numero(precoLitro, "Preço", { min: 0 });
  rendimentoPratico = numero(rendimentoPratico, "Rendimento prático", { min: 0.0001 });
  return precoLitro / rendimentoPratico;
}

/**
 * Ponto de orvalho pela fórmula de Magnus, com os coeficientes de
 * Alduchov e Eskridge (17,625 e 243,04 °C). A aproximação linear
 * T − (100 − UR)/5, usada antes, só serve com umidade alta.
 */
export function pontoDeOrvalho(temperaturaAr, umidade) {
  const t = numero(temperaturaAr, "Temperatura do ar", { min: -45, max: 60 });
  const ur = numero(umidade, "Umidade relativa", { min: 1, max: 100 });
  const a = 17.625, b = 243.04;
  const g = Math.log(ur / 100) + (a * t) / (b + t);
  return (b * g) / (a - g);
}

/**
 * Critérios da liberação ambiental. Os valores-padrão são os usados na
 * prática da inspeção; a especificação do cliente ou o boletim da tinta
 * mandam quando forem diferentes, por isso cada limite pode ser trocado.
 */
export const CRITERIOS_PADRAO = {
  margemOrvalho: 3, // superfície pelo menos 3 °C acima do ponto de orvalho
  umidadeMaxima: 85, // %
  temperaturaArMinima: 5, // °C
  temperaturaSuperficieMaxima: 52, // °C
};

/**
 * Libera ou não a pintura e diz por quê, item por item.
 * Devolve { pontoOrvalho, folga, aprovado, itens: [{ ok, texto }] }.
 */
export function condicaoAmbiental(temperaturaAr, umidade, temperaturaSuperficie, criterios = CRITERIOS_PADRAO) {
  const c = { ...CRITERIOS_PADRAO, ...criterios };
  const ts = numero(temperaturaSuperficie, "Temperatura da superfície", { min: -45, max: 100 });
  const po = pontoDeOrvalho(temperaturaAr, umidade);
  const folga = ts - po;
  const t = Number(temperaturaAr), ur = Number(umidade);
  const itens = [
    { ok: folga >= c.margemOrvalho, texto: `Superfície ${fmt(folga)} °C acima do ponto de orvalho (mínimo ${c.margemOrvalho} °C)` },
    { ok: ur <= c.umidadeMaxima, texto: `Umidade relativa ${fmt(ur, 0)} % (máximo ${c.umidadeMaxima} %)` },
    { ok: t >= c.temperaturaArMinima, texto: `Temperatura do ar ${fmt(t)} °C (mínimo ${c.temperaturaArMinima} °C)` },
    { ok: ts <= c.temperaturaSuperficieMaxima, texto: `Temperatura da superfície ${fmt(ts)} °C (máximo ${c.temperaturaSuperficieMaxima} °C)` },
  ];
  return { pontoOrvalho: po, folga, aprovado: itens.every((i) => i.ok), itens };
}

function fmt(v, casas = 1) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
