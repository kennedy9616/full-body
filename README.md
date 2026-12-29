# Meu treino full body

App de musculação com progressão de carga, em HTML, CSS e JavaScript puro, sem dependências nem build.

Os treinos ficam no `localStorage` do aparelho, em JSON. Nada é enviado para o repositório. Exportar e importar ficam em Mais, Dados.

## Arquivos

- `index.html`: estrutura da página, barra de abas e painéis
- `app.css`: visual, nos temas claro e escuro
- `app.js`: dados, cálculos e telas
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

## Cores

Cada cor tem um assunto só: vermelho para calorias (ainda não usado), amarelo para força, azul para esteira, branco e cinza para tempo.
