# Meu treino full body

App de musculação com progressão de carga, em HTML, CSS e JavaScript puro, sem dependências nem build.

Os treinos ficam no `localStorage` do aparelho, em JSON. Nada é enviado para o repositório. Exportar e importar ficam em Mais, Dados.

## Arquivos

- `index.html`: estrutura da página, barra de abas e painéis
- `app.css`: visual, nos temas claro e escuro
- `app.js`: dados, cálculos e telas
- `analise.js`: tempo, calorias e somas por dia ou período, em funções puras
- `corpo.js`: desenho do corpo e lista de músculos
- `sw.js`: abre sem internet. Ao publicar, aumente a versão do cache e inclua nele qualquer arquivo novo
- `manifest.json` e `icon.png`: instalação na tela de início

## Rodar localmente

    python3 -m http.server 8000

## Branches (gitflow)

- `master`: produção, publicada no GitHub Pages
- `developer`: desenvolvimento
- `feature/nome`: sai de `developer` e volta para `developer`
- `release/x.y.z`: sai de `developer`, entra em `master` com tag e volta para `developer`
- `hotfix/x.y.z`: sai de `master`, entra em `master` com tag e volta para `developer`

O formato salvo em `treino-dados` precisa continuar compatível entre versões, para ninguém perder o histórico. O músculo de um exercício é o campo opcional `musc`.

Campos opcionais do treino, criados na versão 2 do backup: `minMusc` (minutos de musculação), `peso` (kg usados no cálculo), `ritmo` (`normal` ou `intenso`), `ini` e `fim` (horários da sessão). `min` e `km` são da esteira. Em `config`: `peso` e `agenda`, com um tipo por dia de segunda a domingo (`fe`, `f`, `e`, `d`). A importação aceita as versões 1 e 2.

## Calorias

kcal = MET × peso × horas. O gasto extra usa MET − 1. Os valores de MET são do Compendium of Physical Activities de 2011 e ficam em `analise.js`. Sem peso, tempo ou distância, o app mostra "sem dados".

## Cores

Cada cor tem um assunto só: vermelho para calorias (gráficos separam musculação em amarelo e esteira em azul), amarelo para força, azul para esteira, branco e cinza para tempo.
