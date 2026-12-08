import { test } from "node:test";
import assert from "node:assert/strict";
import {
  svCorrigido, espessuraUmida, espessuraSeca, mistura, rendimento,
  consumo, embalagens, custoPorM2, pontoDeOrvalho, condicaoAmbiental,
} from "../src/calculos.js";

const perto = (real, esperado, tol = 0.01) =>
  assert.ok(Math.abs(real - esperado) <= tol, `esperado ${esperado}, veio ${real}`);

test("SV corrigido pela diluição", () => {
  perto(svCorrigido(60, 0), 60);
  perto(svCorrigido(60, 20), 50);
});

test("EPU e EPS são inversas uma da outra", () => {
  perto(espessuraUmida(100, 50, 0), 200);
  perto(espessuraUmida(100, 60, 20), 200); // SV 60 % diluído 20 % = SV 50 %
  perto(espessuraSeca(200, 60, 20), 100);
  for (const [eps, sv, dil] of [[80, 72, 10], [125, 55, 5], [40, 30, 0]]) {
    perto(espessuraSeca(espessuraUmida(eps, sv, dil), sv, dil), eps, 1e-9);
  }
});

test("diluição entra uma vez só na EPU (erro da versão antiga)", () => {
  // versão antiga: EPS × (100 + dil) / (SV × 100 / (100 + dil)) = 240 µm
  perto(espessuraUmida(100, 60, 20), 200);
});

test("mistura A:B com diluente sobre A + B", () => {
  const m = mistura(4, 1, 5, 10);
  perto(m.a, 4); perto(m.b, 1); perto(m.diluente, 0.5);
});

test("rendimento teórico e prático", () => {
  const r = rendimento(100, 50, 0, 20);
  perto(r.teorico, 5);
  perto(r.pratico, 4);
});

test("consumo em litros (erro de 100 vezes da versão antiga)", () => {
  perto(consumo(1, 100, 50), 0.2);
  perto(consumo(100, 100, 50, 0, 20), 25);
});

test("embalagens arredonda para cima, sem sobra por erro de ponto flutuante", () => {
  assert.equal(embalagens(25, 3.6), 7);
  assert.equal(embalagens(36, 3.6), 10);
  assert.equal(embalagens(0, 18), 0);
});

test("custo por m²", () => {
  perto(custoPorM2(80, 4), 20);
});

test("ponto de orvalho pela fórmula de Magnus", () => {
  perto(pontoDeOrvalho(20, 50), 9.3, 0.1);
  perto(pontoDeOrvalho(25, 60), 16.7, 0.1);
  perto(pontoDeOrvalho(30, 100), 30, 0.01);
});

test("condição ambiental: aprova e reprova com o motivo", () => {
  const ok = condicaoAmbiental(25, 60, 22);
  assert.equal(ok.aprovado, true);
  const ruim = condicaoAmbiental(25, 60, 18); // só 1,3 °C acima do orvalho
  assert.equal(ruim.aprovado, false);
  assert.equal(ruim.itens[0].ok, false);
  assert.equal(ruim.itens.slice(1).every((i) => i.ok), true);
  const umido = condicaoAmbiental(25, 90, 30);
  assert.equal(umido.itens[1].ok, false);
});

test("critérios trocáveis pela especificação do cliente", () => {
  const r = condicaoAmbiental(25, 80, 25, { umidadeMaxima: 75 });
  assert.equal(r.aprovado, false);
});

test("entrada inválida vira erro claro", () => {
  assert.throws(() => espessuraUmida("abc", 50), /EPS/);
  assert.throws(() => svCorrigido(0, 0), /SV/);
});
