# Meu treino full body

App de musculação com progressão de carga, em HTML, CSS e JavaScript puro, sem dependências nem build.

Os treinos ficam no `localStorage` do aparelho, em JSON. Nada é enviado para o repositório. Exportar e importar ficam na aba Dados.

## Arquivos

- `index.html`: o app inteiro
- `sw.js`: abre sem internet
- `manifest.json` e `icon.png`: instalação na tela de início

## Rodar localmente

    python3 -m http.server 8000

## Branches (gitflow)

- `master`: produção, publicada no GitHub Pages
- `developer`: desenvolvimento
- `feature/nome`: sai de `developer` e volta para `developer`
- `release/x.y.z`: sai de `developer`, entra em `master` com tag e volta para `developer`
- `hotfix/x.y.z`: sai de `master`, entra em `master` com tag e volta para `developer`

O formato salvo em `treino-dados` precisa continuar compatível entre versões, para ninguém perder o histórico.
