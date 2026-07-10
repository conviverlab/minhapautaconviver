# Minha Pauta

App pessoal de gestão de demandas, organizado por **Grupo** (empreendimento,
cidade ou categoria) → **Demandas** (com tag de evento/assunto, responsável,
data, status, observação e checklist).

Site estático (HTML/CSS/JS puro, sem build). Os dados ficam salvos no
`localStorage` do navegador — funciona 100% offline e não depende de mim
(Claude) para nada, exceto se você quiser usar a importação de JSON como
atalho.

## Como usar

Abra `index.html` (via o servidor local, veja abaixo, ou já publicado no
GitHub Pages).

- **+ Novo grupo**: cria um grupo novo, já pronto para renomear.
- Dentro de um grupo, o campo **"+ Nova demanda..."** aceita
  `[Tag] descrição` — aperte Enter para adicionar.
- Cada demanda tem Responsável (com autocompletar), Data e Status (colorido).
- Clique no **⋯** de uma demanda para abrir Observação e Checklist.
- 🗑 e "Excluir demanda" pedem uma segunda confirmação (clique de novo em até
  3s) — não têm caixinha de diálogo travando a tela.
- Busca e filtros (responsável/status) no topo funcionam em tempo real.
- Menu **⋮ Arquivo**: Importar JSON, Exportar JSON, Exportar Excel.

## Importar dados gerados pelo Claude

Quando você quiser ditar demandas numa conversa em vez de digitar, peça para
o Claude gerar um JSON no formato descrito em [`SCHEMA.md`](SCHEMA.md), baixe
o arquivo, e importe pelo menu **⋮ Arquivo → Importar JSON**. A importação
sempre faz merge (nunca apaga o que já existe).

## Rodando localmente

Sem Node/Python nesta máquina — usamos um mini servidor estático em
PowerShell:

```
powershell -NoProfile -ExecutionPolicy Bypass -File serve.ps1 -Port 5510
```

Depois abra `http://localhost:5510/`.

(Se sua máquina tiver Node ou Python, qualquer servidor estático simples
também funciona — `npx serve` ou `python -m http.server`, por exemplo — não
há nenhuma dependência de build.)

## Publicar no GitHub Pages

1. Criar um repositório no GitHub (posso te ajudar quando você confirmar).
2. Subir o conteúdo desta pasta (`pauta-app/`) para o repositório.
3. Nas configurações do repositório → Pages → escolher a branch/pasta.
4. O site fica disponível em `https://<seu-usuário>.github.io/<repo>/`.

Como os dados ficam no `localStorage` do navegador, eles não sincronizam
entre dispositivos diferentes — cada navegador/computador guarda sua própria
cópia. Use Exportar JSON de vez em quando como backup.
