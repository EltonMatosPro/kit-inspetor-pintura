# Kit do Inspetor de Pintura

[![testes](https://github.com/EltonMatosPro/kit-inspetor-pintura/actions/workflows/testes.yml/badge.svg)](https://github.com/EltonMatosPro/kit-inspetor-pintura/actions/workflows/testes.yml)

Calculadoras para a inspeção de pintura industrial: liberação ambiental, espessura úmida e seca, mistura bicomponente, rendimento, consumo e custo.

**Usar agora:** https://eltonmatospro.github.io/kit-inspetor-pintura/

![Tela do kit](docs/tela.webp)

## O problema

Na frente de pintura, o inspetor precisa responder rápido: posso liberar a aplicação com esta umidade? Que película úmida o pintor deve medir para chegar a 100 µm secos? Quantos galões compro para 120 m²? Essas contas costumam ficar espalhadas em planilhas e em papel, e um erro de fórmula passa despercebido por meses.

## O que o kit faz

| Calculadora | Entrada | Saída |
|---|---|---|
| Liberação ambiental | temperatura do ar, umidade relativa, temperatura da superfície | ponto de orvalho, liberado ou não, e o motivo de cada item |
| Espessura úmida | EPS desejada, sólidos por volume, diluição | EPU a aplicar |
| Espessura seca | EPU medida, sólidos por volume, diluição | EPS resultante |
| Mistura bicomponente | partes de A e B, volume, diluição | litros de A, B e diluente |
| Rendimento, consumo e custo | EPS, SV, diluição, método, perda, área, embalagem, preço | rendimento teórico e prático, litros, embalagens, R$/m² |

### Fórmulas

- SV corrigido = SV × 100 / (100 + %dil)
- EPU = EPS × (100 + %dil) / SV
- EPS = EPU × SV / (100 + %dil)
- Rendimento teórico (m²/L) = SV corrigido × 10 / EPS
- Rendimento prático = rendimento teórico × (1 − perda/100)
- Consumo (L) = área / rendimento prático
- Ponto de orvalho: fórmula de Magnus, coeficientes 17,625 e 243,04 °C

### Critérios da liberação ambiental

Valores-padrão: superfície pelo menos 3 °C acima do ponto de orvalho, umidade relativa até 85 %, ar a partir de 5 °C e superfície até 52 °C. Cada limite pode ser trocado na própria tela, porque a especificação do cliente e o boletim técnico da tinta mandam quando forem diferentes.

## Decisões técnicas

- **Contas separadas da tela.** Toda fórmula está em `src/calculos.js`, como função pura: recebe números, devolve números. A tela (`src/app.js`) só lê os campos e escreve o resultado. Assim cada conta é testada sozinha e pode ser levada para outro sistema.
- **Testes nas contas que mais importam.** `tests/calculos.test.js` cobre as fórmulas e os erros que a versão antiga tinha. Os testes rodam no GitHub Actions a cada push.
- **Sem dependências.** HTML, CSS e JavaScript puros, com módulos ES. Nada para instalar, e a página abre em qualquer navegador, inclusive no celular, na fábrica.
- **Entrada inválida vira mensagem clara**, e não `NaN` na tela.

## Rodar localmente

```bash
git clone https://github.com/EltonMatosPro/kit-inspetor-pintura.git
cd kit-inspetor-pintura
python -m http.server 8000      # ou qualquer servidor estático
# abra http://localhost:8000
```

Testes (Node 20 ou mais novo):

```bash
npm test
```

## Estrutura

```
index.html            página única
styles.css
src/calculos.js       as fórmulas (funções puras)
src/app.js            liga os formulários às fórmulas
tests/                testes com node:test
.github/workflows/    testes a cada push
```

## Aviso

Ferramenta de apoio à inspeção. O boletim técnico da tinta e a especificação do cliente prevalecem sobre qualquer cálculo daqui.

## Autor

Elton Matos, inspetor de pintura industrial N1 e desenvolvedor. Também criei o QUALITECH IQM, sistema de gestão da qualidade industrial (código privado).
