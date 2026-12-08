# Changelog

## 1.0.0 — 2026-12-08

Junta num repositório só as calculadoras que estavam em CalcPaintPro, PontoDeOrvalho, CalculadoraPropor-o e SITE_INSPECAO_PINTURA.

### Corrigido
- Espessura úmida: a diluição era aplicada duas vezes e a calculadora pedia película úmida acima do necessário (100 µm, SV 60 %, 20 % de diluição: pedia 240 µm, o certo é 200 µm).
- Consumo de tinta: a conta multiplicava por 10 onde devia dividir e devolvia litros 100 vezes acima do real.
- Ponto de orvalho: a aproximação linear T − (100 − UR)/5 deu lugar à fórmula de Magnus.
- Rendimento prático: o campo de perda digitado era ignorado e valia sempre a perda fixa do método.
- Custo por m²: o botão lia os campos de outra calculadora e não funcionava.

### Novo
- Liberação ambiental com o motivo de cada item e critérios ajustáveis pela especificação do cliente.
- Consumo com número de embalagens e custo por m² na mesma tela.
- Contas separadas da tela (`src/calculos.js`), com 12 testes automáticos rodando a cada push.
