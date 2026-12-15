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

## Testes

```
node test-acesso.cjs   # o que cada perfil vê e pode fazer
node test-grimorio.cjs # magias, lendários e covil
```

Há 23 conjuntos de testes (`test-*.cjs`).

## Licenças

O acervo em `acervo/` vem do projeto 5e-database (MIT) e o conteúdo de regras é do SRD 5.1 (CC BY 4.0, Wizards of the Coast).
