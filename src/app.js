/**
 * Liga os formulários da página às contas de src/calculos.js.
 * Toda conta acontece lá; aqui só se lê o campo e se escreve o resultado.
 */
import {
  espessuraUmida, espessuraSeca, mistura, rendimento, consumo,
  embalagens, custoPorM2, condicaoAmbiental, PERDA_TIPICA,
} from "./calculos.js";

const num = (v, casas = 1) =>
  v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Litros abaixo de 1 saem em mL, que é como se mede no copo. */
const vol = (l) => (l < 1 ? `${num(l * 1000, 0)} mL` : `${num(l, 2)} L`);

/** Valores de todos os formulários de uma conta (há conta com dois formulários). */
function valores(calc) {
  const v = {};
  document.querySelectorAll(`form[data-calc="${calc}"]`).forEach((f) => {
    new FormData(f).forEach((valor, nome) => { v[nome] = valor; });
  });
  return v;
}

const linha = (rotulo, valor, destaque = false) =>
  `<div class="linha${destaque ? " destaque" : ""}"><span>${rotulo}</span><b>${valor}</b></div>`;

const CONTAS = {
  ambiental(v) {
    const criterios = {};
    ["margemOrvalho", "umidadeMaxima", "temperaturaArMinima", "temperaturaSuperficieMaxima"].forEach((k) => {
      if (v[k] !== "" && v[k] !== undefined) criterios[k] = Number(v[k]);
    });
    const r = condicaoAmbiental(v.tar, v.ur, v.ts, criterios);
    return (
      `<div class="veredito ${r.aprovado ? "ok" : "nok"}">${r.aprovado ? "Liberado para pintar" : "Não liberar"}</div>` +
      linha("Ponto de orvalho", `${num(r.pontoOrvalho)} °C`, true) +
      `<ul class="itens">${r.itens.map((i) => `<li class="${i.ok ? "ok" : "nok"}">${i.ok ? "✓" : "✕"} ${i.texto}</li>`).join("")}</ul>`
    );
  },
  epu(v) {
    return linha("Película úmida a aplicar", `${num(espessuraUmida(v.eps, v.sv, v.dil), 0)} µm`, true);
  },
  eps(v) {
    return linha("Película seca resultante", `${num(espessuraSeca(v.epu, v.sv, v.dil), 0)} µm`, true);
  },
  mistura(v) {
    const m = mistura(v.a, v.b, v.vol, v.dil);
    return linha("Componente A", vol(m.a)) + linha("Componente B", vol(m.b)) + linha("Diluente", vol(m.diluente), true);
  },
  consumo(v) {
    const r = rendimento(v.eps, v.sv, v.dil, v.perda);
    const litros = consumo(v.area, v.eps, v.sv, v.dil, v.perda);
    const n = embalagens(litros, v.emb);
    let html =
      linha("Rendimento teórico", `${num(r.teorico, 2)} m²/L`) +
      linha("Rendimento prático", `${num(r.pratico, 2)} m²/L`) +
      linha("Tinta pronta", vol(litros), true) +
      linha("Embalagens", `${n} × ${num(Number(v.emb), 1)} L`);
    if (v.preco !== "" && v.preco !== undefined) {
      html += linha("Custo da tinta", `R$ ${num(custoPorM2(v.preco, r.pratico), 2)} / m²`);
    }
    return html;
  },
};

function atualizar(calc) {
  const out = document.getElementById(`out-${calc}`);
  try {
    out.innerHTML = CONTAS[calc](valores(calc));
    out.classList.remove("erro");
  } catch (e) {
    out.textContent = e instanceof RangeError ? e.message : "Confira os valores informados.";
    out.classList.add("erro");
  }
}

document.querySelectorAll("form[data-calc]").forEach((f) => {
  f.addEventListener("submit", (e) => e.preventDefault());
  f.addEventListener("input", () => atualizar(f.dataset.calc));
});

/* O método de aplicação sugere a perda; o inspetor pode trocar o número. */
const metodo = document.querySelector('select[name="metodo"]');
metodo?.addEventListener("change", () => {
  const perda = document.querySelector('form[data-calc="consumo"] input[name="perda"]');
  perda.value = PERDA_TIPICA[metodo.value];
  atualizar("consumo");
});

Object.keys(CONTAS).forEach(atualizar);
