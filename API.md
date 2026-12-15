# Taverna das Lendas · API para desenvolvedores

Tudo o que a interface faz passa por uma API HTTP simples com JSON. Dá para criar bots, painéis e
integrações (OBS, Discord via ponte própria, planilhas) com qualquer linguagem.

## Entrar

    POST /auth   {"action":"login","login":"ana","password":"..."}   → cookie de sessão
    POST /auth   {"action":"register",...}                          → cria a conta

Guarde o cookie `Set-Cookie` e envie nas próximas chamadas.

## Mesa

    GET  /s/ID                  → estado da mesa como a sua conta enxerga (segredos filtrados)
    GET  /s/ID  (x-view: tv)    → visão do Modo TV, sem nada do mestre
    POST /s/ID  {"action":"...", "id":"peça", ...}   → executa uma ação e devolve o estado novo

Regras: `Content-Type: application/json`, mesma origem e no máximo uma ação por chamada.
Erros voltam com status 400 e `{"error":"mensagem em português"}`.

## Ações mais usadas

| Ação | Campos | Quem |
|---|---|---|
| roll | formula, label, scope (public, private, master) | todos |
| chat | msg | todos |
| move | id, x, y | dono da peça ou mestre |
| attack | id, target, bonus, count, sides, extra, mode, rangeCells, melee, apply | dono ou mestre |
| lendasCast | id, spell (índice SRD ou hb-...), slot, pool, targets, x, y | dono ou mestre |
| health | id, delta | dono ou mestre |
| lendasLetter | id, kind, title, text, to [contas], courier, days | todos |
| lendasPhysical | id, formula, total, label | dono |
| lendasProject / lendasProjectWork | id, kind, title, goal, dc / project, bonus | dono |
| lendasLegendUse, lendasLair, lendasVariant | target, index, targets | mestre |

A lista completa está nos arquivos `*.cjs` (procure por `case 'nome'`). Cada ação confere
permissões no servidor: a API nunca deixa um jogador fazer o que a interface não deixa.

## Sobreposição para transmissão

Abra `/overlay.html?mesa=ID&atraso=10` como Fonte de navegador no OBS Studio, no mesmo navegador
em que você entrou como mestre. Mostra vida dos jogadores, de quem é a vez e as rolagens, com o
atraso em segundos que você escolher. Usa a visão do Modo TV: nada secreto aparece.

## Macros

Em Sessão → Primeiros passos dá para gravar macros (sequências de rolagens) neste navegador.
