# Formato de dados — Minha Pauta

Este é o formato JSON usado pelo sistema (armazenamento local e import/export).
Sempre que Victor pedir para "organizar isso e gerar o JSON para importar",
gere um arquivo neste formato exato.

A hierarquia tem 3 níveis: **Grupo** (cidade + empreendimento/categoria) →
**Evento/Demanda** (o assunto, agrupa várias tarefas) → **Tarefa** (com
responsável, data, status, observação e checklist próprios).

## Estrutura completa

```json
{
  "version": 2,
  "exportedAt": "2026-07-10T14:30:00.000Z",
  "groups": [
    {
      "id": "grp_costamare",
      "cidade": "PARNAÍBA",
      "nome": "COSTAMARE",
      "eventos": [
        {
          "id": "evt_feijoada",
          "nome": "FEIJOADA + VISITA A OBRA",
          "itens": [
            {
              "id": "item_001",
              "description": "Realizar cotação de feijoada",
              "responsavel": "Victor Morais",
              "data": "2026-07-06",
              "status": "Concluído",
              "observacao": "",
              "checklist": [
                { "id": "chk_001", "text": "Ligar para o buffet", "done": true }
              ]
            },
            {
              "id": "item_002",
              "description": "Verificar aluguel de carro",
              "responsavel": "Victor Morais",
              "data": "",
              "status": "Não iniciado",
              "observacao": "",
              "checklist": []
            }
          ]
        }
      ]
    }
  ]
}
```

## Regras de campos

- **group.id**: opcional ao gerar para import. Se omitido, o sistema casa o
  grupo por `cidade` + `nome` (case-insensitive, ignorando espaços). Se não
  existir grupo com essa combinação, cria um novo.
- **group.cidade**: texto livre, opcional (categorias como `"FINANCEIRO"`
  normalmente não têm cidade).
- **group.nome**: texto livre — empreendimento, contato ou categoria (ex:
  `"COSTAMARE"`, `"FINANCEIRO"`).
- **evento.id**: opcional ao gerar para import. Se omitido, casa por `nome`
  dentro do grupo (case-insensitive); se não existir, cria um novo evento.
- **evento.nome**: texto livre, o assunto/demanda (ex: `"FEIJOADA + VISITA A
  OBRA"`, `"OUTDOORS"`).
- **item.id**: opcional ao gerar para import. Se omitido, é tratado sempre
  como tarefa nova (é adicionada, nunca sobrescreve uma existente). Só
  informe um id se a intenção for **atualizar** uma tarefa que já existe.
- **item.description**: texto livre, o que precisa ser feito.
- **item.responsavel**: texto livre (normalmente `"Victor Morais"` ou
  `"Victor Lucas"`).
- **item.data**: data no formato `AAAA-MM-DD`. Pode ser vazia.
- **item.status**: um de `"Não iniciado"`, `"Em andamento"`, `"Concluído"`,
  `"Atrasado"`. Default: `"Não iniciado"`.
- **item.observacao**: texto livre, opcional.
- **item.checklist**: lista opcional de subtarefas `{ text, done }`. `id` é
  opcional (gerado automaticamente se ausente).

## Import no sistema

No app, botão **⋮ Arquivo → Importar JSON** → escolhe o arquivo. O import é
sempre um **merge**, nunca apaga dados existentes:

- Grupo casado por `id` ou por `cidade`+`nome` → eventos novos são
  adicionados a ele.
- Evento casado por `id` ou por `nome` dentro do grupo → tarefas novas são
  adicionadas a ele.
- Tarefa com `id` que já existe → é **atualizada** (sobrescreve os campos
  presentes no JSON).
- Tarefa sem `id`, ou com `id` novo → é **adicionada** como tarefa nova.

## Export JSON

Botão **⋮ Arquivo → Exportar JSON** baixa o estado completo atual nesse
mesmo formato (serve como backup e também para eu ler o estado atual se
precisar ajudar a reorganizar algo).
