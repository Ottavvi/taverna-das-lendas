# Taverna das Lendas

Mesa virtual para jogar D&D 3.5, 5e e 5.5e com os amigos, em português.

- Fichas automáticas por edição, com origem de cada valor, carga, companheiros e formas alternativas
- Dados 3D com física (Three.js e Rapier), vantagem, desvantagem e reprise
- Mapa com névoa, paredes, portas, luz e escuridão, elevação, armadilhas, baús e portais entre andares
- Combate por turnos com reações, cobertura, flanco, condições e ataques de oportunidade
- Grimório com as 319 magias do SRD em português, ações lendárias, covil e fases de chefe
- Campanhas com crônicas, missões ramificadas, cartas, rumores, justiça, comércio e mundo compartilhado
- IA local opcional para interpretar PdM, sem acesso aos segredos do mestre

## Como rodar

Precisa do [Node.js](https://nodejs.org). No Windows, dê dois cliques em `iniciar.cmd`. Em outros sistemas:

```
npm install
node server.cjs
```

Depois abra o endereço mostrado no terminal. O manual completo está em [LEIA-ME.md](LEIA-ME.md) e a API em [API.md](API.md).

### Jogar com amigos pela internet

No Windows, dê dois cliques em `jogar-com-amigos.cmd`. Ele abre a mesa e um link `https://….lhr.life` (localhost.run, grátis e sem conta) para mandar aos amigos. O link muda a cada vez e some quando você fecha a janela. Quem entra por ele conta como visitante da internet: não assume mesas antigas e tem o próprio limite de tentativas de login.

Em outros sistemas: `ssh -R 80:127.0.0.1:3211 nokey@localhost.run` com o servidor rodando. A porta 3211 serve para qualquer túnel (Cloudflare Tunnel, Tailscale Funnel etc.).

## Testes

```
npm test               # todos os testes, com resumo no fim
npm test -- grimorio   # só os que têm "grimorio" no nome
```

São 25 arquivos de teste (`test.cjs` e `test-*.cjs`). O GitHub roda todos a cada envio, no Windows e no Linux.

## Licenças

O acervo em `acervo/` vem do projeto 5e-database (MIT) e o conteúdo de regras é do SRD 5.1 (CC BY 4.0, Wizards of the Coast).
