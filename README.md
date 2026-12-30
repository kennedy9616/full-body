# Meu treino full body

App de musculação com progressão de carga, em HTML, CSS e JavaScript puro, sem dependências nem build.

Os treinos ficam no `localStorage` do aparelho, em JSON. Nada é enviado para o repositório. Exportar e importar ficam em Mais, Dados.

## Arquivos

- `index.html`: estrutura da página, barra de abas e painéis
- `app.css`: visual, nos temas claro e escuro
- `app.js`: dados, cálculos e telas
- `analise.js`: tempo, calorias e somas por dia ou período, em funções puras
- `jogo.js`: metas, sequência, medalhas, pontos e níveis, em funções puras
- `meta.js`: meta corporal, médias, composição, previsão e avisos, em funções puras
- `medalhas.js`: desenho das medalhas
- `testes/`: abra `/testes/` no servidor local. Os dados de exemplo ficam só ali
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

Campos opcionais do treino, criados na versão 2 do backup: `minMusc` (minutos de musculação), `peso` (kg usados no cálculo), `ritmo` (`normal` ou `intenso`), `ini` e `fim` (horários da sessão). `min` e `km` são da esteira. Em `config`: `peso` e `agenda`, com um tipo por dia de segunda a domingo (`fe`, `f`, `e`, `d`). A versão 3 acrescenta em `config`: `metas`, `folgas` (segundas-feiras das semanas protegidas) e `vistos` (comemorações já mostradas). A importação aceita as versões 1, 2 e 3.

Também na versão 3, e sempre opcionais: `medidas`, uma lista com `date`, `peso` e, se houver, `gord` (%) e `cint` (cm); e `config.corpo`, com as metas corporais. No aparelho, cada medida fica em `medidas/AAAA-MM-DD`, uma por dia. Se o arquivo não traz medidas ou meta, as do aparelho continuam. O repositório é público: nunca coloque valores reais no código, nos testes ou em commits.

## Metas, medalhas e pontos

Nada disso tem contador salvo: `jogo()` recalcula tudo do histórico, então corrigir ou apagar um treino corrige o resto. `metas.v` guarda as metas e a agenda com a data em que passaram a valer, para uma mudança nunca reescrever semanas passadas. Treino em dia de descanso fica no histórico, mas não vale ponto, meta nem medalha, com exceção de "Primeiro treino".

## Meta corporal

O progresso usa a média dos 7 dias que terminam na última medida. `corpo.v` guarda cada versão da meta com a data em que passou a valer; corrigir no mesmo dia substitui a versão. A medalha leva a data da medida que chegou lá, então oscilar depois não tira nada, mas corrigir ou apagar uma medida recalcula tudo.

Massa gorda = peso × gordura. Massa magra = o restante. Peso previsto = massa magra atual ÷ (1 − gordura-alvo). A data prevista usa a tendência das últimas 4 semanas e exige 3 semanas de medidas. O ritmo gera aviso acima de 1% do peso por semana.

## Calorias

O peso é o da última medida. Cada treino guarda o peso usado nele.

kcal = MET × peso × horas. O gasto extra usa MET − 1. Os valores de MET são do Compendium of Physical Activities de 2011 e ficam em `analise.js`. Sem peso, tempo ou distância, o app mostra "sem dados".

## Cores

Cada cor tem um assunto só: vermelho para calorias (gráficos separam musculação em amarelo e esteira em azul), amarelo para força, azul para esteira, branco e cinza para tempo, verde para o corpo. Exceção: nos anéis do dia, os minutos são amarelos. As medalhas usam grafite para constância, amarelo para força, marrom para volume, azul para esteira e verde para as especiais e as da meta corporal, que têm forma de escudo.
