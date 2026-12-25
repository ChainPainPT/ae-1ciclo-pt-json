# `ae-1ciclo-pt-json` — Aprendizagens Essenciais do 1.º Ciclo em JSON (Portugal · Março 2026)

[![Licença: CC-BY-4.0](https://img.shields.io/badge/Licen%C3%A7a-CC--BY--4.0-0284c7.svg)](./LICENSE)
[![168 Descritores · 8 Disciplinas](https://img.shields.io/badge/1.%C2%BA_Ciclo-168_Descritores_DUA-059669.svg)](#estrutura-dos-dados)
[![Zero-PII](https://img.shields.io/badge/Privacidade-Zero--PII-0f172a.svg)](#licenciamento)

Dataset estruturado e legível por máquina das **Aprendizagens Essenciais do 1.º Ciclo do Ensino Básico em Portugal (1.º ao 4.º Ano)** — revisto com os referenciais **DGE / EduQA Março 2026**, **ENEC 2025**, **PASEO**, estratégias **DUA multinível** (Níveis 1, 2 e 3 · Decreto-Lei n.º 54/2018) e alertas formativos **IAVE / ModA / TIMSS / PIRLS**.

---

## Estrutura dos Dados (`8` Disciplinas · `168` Itens)

| Ficheiro | Disciplina | Enfoque Curricular |
| :--- | :--- | :--- |
| [`data/pt.json`](./data/pt.json) | **Português** | Leitura, Consciência Fonológica, Escrita SRSD, Gramática Indutiva, Inferência PIRLS |
| [`data/mat.json`](./data/mat.json) | **Matemática** | 5 domínios oficiais das AE: *Capacidades Matemáticas*, *Números*, *Álgebra*, *Dados e Probabilidades*, *Geometria e Medida* (incl. Singapura, frações, decimais e pensamento computacional) |
| [`data/em.json`](./data/em.json) | **Estudo do Meio** | Sociedade/História, Geografia & Mapas, Corpo Humano, Natureza e Atividade Prática (PSI / POE) |
| [`data/cida.json`](./data/cida.json) | **Cidadania e Desenvolvimento** | ENEC 2025 (8 Dimensões), Literacia Financeira (*Todos Contam*), Sustentabilidade e Segurança |
| [`data/tic.json`](./data/tic.json) | **TIC** | Pensamento Computacional, Algoritmia Desligada, Cidadania & Segurança Digital |
| [`data/ea.json`](./data/ea.json) | **Educação Artística** | Artes Visuais, Expressão Dramática/Teatro, Música e Dança |
| [`data/ef.json`](./data/ef.json) | **Educação Física** | Perícia e Manipulação, Jogos Coletivos, Ginástica, Dança e Atividades na Natureza |
| [`data/ing.json`](./data/ing.json) | **Inglês (3.º e 4.º Ano)** | Oralidade, Léxico Temático, Leitura e Escrita Guiada |

- Esquema de validação JSON Draft 2020-12: [`schema.json`](./schema.json).
- Validador local sem dependências (Node.js): `node validate.mjs` (`168/168` descritores validados contra `schema.json`, incluindo campos opcionais tipados, zero polimorfismo entre ficheiros, coerência de `metadata`, os 5 domínios oficiais de Matemática, guarda anti-`pt-BR` e Zero-PII).

### Notas Editoriais do Dataset

- **Exemplos DAC regionais:** os descritores `mat-3a4a-med-receitas-geometria-algarve`, `em-4a-soc-povos-algarve-7castelos-aquifero` e `pt-3a4a-lit-lendas-autores-algarve` estão marcados com `"ambito": "regional_algarve"` para os distinguir claramente dos descritores nacionais da DGE.
- **Campos opcionais de apoio à geração docente:** alguns itens incluem extensões como `agente_ia_responsavel`, `prompt_instruction`, `formato_entrada` e `triggers_recomendacao` (além de `palavras_gatilho`). São opcionais e não interferem com o núcleo curricular DGE/DUA definido em `schema.json`.

---

## Submissão sugerida para `devpt-org/public-data-portugal`

Podes utilizar o texto abaixo ao abrir um Pull Request no repositório comunitário [`devpt-org/public-data-portugal`](https://github.com/devpt-org/public-data-portugal):

```markdown
### Aprendizagens Essenciais do 1.º Ciclo do Ensino Básico (Portugal) em JSON

- **Repositório:** `https://github.com/ChainPainPT/ae-1ciclo-pt-json`
- **Conteúdo:** 8 ficheiros JSON estruturados (`Português`, `Matemática`, `Estudo do Meio`, `Cidadania`, `TIC`, `Educação Artística`, `Educação Física` e `Inglês`), totalizando **168 descritores curriculares** (1.º ao 4.º Ano) alinhados com os referenciais oficiais da DGE (incl. atualização Março 2026 e ENEC 2025).
- **Campos incluídos:** `id`, `ano` (array `1..4`), `dominio`, `subdominio`, `conteudo_dge`, `diferenciacao_dua` (`nivel_1_apoio`, `nivel_2_padrao`, `nivel_3_desafio`), `tags_pesquisa`, além de metadados opcionais (`paseo`, `pre_requisitos`, `alertas_iave`, `distratores_iave`), validados por `schema.json` (Draft 2020-12) e `validate.mjs`.
- **Licença:** CC-BY-4.0 · **Zero-PII** (100% dados curriculares abertos, sem dados pessoais).
```

---

## Ecossistema Aberto

Este repositório integra um conjunto modular de ferramentas educativas abertas em Português Europeu (PT-PT · AO90):

- **[`ae-1ciclo-pt-json`](https://github.com/ChainPainPT/ae-1ciclo-pt-json)** — Base curricular aberta (168 descritores DUA em JSON + `schema.json`).
- **[`Layout-Fichas`](https://github.com/ChainPainPT/Layout-Fichas)** — Motor de paginação editorial A4, variantes DUA e primitivos vetoriais SVG *P&B-Safe* (incluindo cartografia de Portugal em [`portugalMapsSvg.ts`](https://github.com/ChainPainPT/Layout-Fichas/blob/main/src/primitives/portugalMapsSvg.ts)).
- **[`fichas`](https://github.com/ChainPainPT/fichas)** — Aplicação interativa de preparação, discriminação de conceitos (`word_discrimination`) e recorte de figuras de PDF (`CroppedPdfFigure` / `box2d`).

---

## Licenciamento

Disponibilizado sob licença **[Creative Commons Atribuição 4.0 Internacional (`CC-BY-4.0`)](./LICENSE)**.
