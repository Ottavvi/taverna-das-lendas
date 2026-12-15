# Taverna das Lendas • edição local

> Esta pasta é a cópia de trabalho em Área de Trabalho\Program\Projetos\taverna-das-lendas. A pasta antiga em Documentos\ChatGPT\Projeto Darkus\mesa-darkus ficou intacta como backup. Na primeira vez, o iniciar.cmd copia as bibliotecas da pasta antiga e cria um atalho para a pasta da IA, sem duplicar os 2,6 GB. Feche o servidor antigo antes, porque os dois usam a porta 3210.

Execute iniciar.cmd e abra http://127.0.0.1:3210/. Se o servidor já estiver ativo, basta abrir o link. A lista de personagens está em http://127.0.0.1:3210/?area=personagens. Use uma senha exclusiva para esta rede. Os convites funcionam na rede local.

## Primeira sessão

1. Crie sua conta. Em Minha área, crie seu personagem ou importe uma ficha. A ficha pessoal fica separada das campanhas.
2. Crie a campanha, escolha a edição e use Meus personagens → Usar na mesa. O mestre pode ver a ficha levada à campanha.
3. Em Ambiente, selecione uma imagem ou use os cenários da biblioteca. O mapa tem 18 × 12 casas. Guarde uma cena antes de abrir outro andar. A névoa oculta visualmente o fundo, mas o navegador recebe o arquivo de imagem.
4. Em Mundo, agende a sessão e separe as notas privadas dos registros visíveis. Em Mercado, o mestre controla preços, estoques, saldos e receitas. A carteira da campanha é independente das moedas digitadas na ficha pessoal.
5. Em Combate, selecione o ator e o alvo. Só o mestre aplica dano diretamente nos adversários. O controlador de cada ficha pode atualizar a própria vida. Revise defesa, condições e exceções com o livro da edição.
6. No Assistente, envie um pedido ao modelo local. O diário só acompanha o pedido quando a caixa correspondente estiver marcada. A IA pode inventar palavras e regras. Verifique as fontes. O modelo usa CPU e é encerrado após 90 segundos inativo.
7. Em Voz, escolha entrar com o microfone. Use Sair da voz para encerrar a transmissão. HTTP fora do computador anfitrião pode bloquear esse recurso. A sinalização ocorre no servidor e o áudio usa WebRTC direto.

## Dados

Para uma cópia de segurança dos dados, com o servidor parado copie users.json, personagens-*.json, comunidade.json se houver, os arquivos de campanha com 16 caracteres hexadecimais e os cenários *.map. Guarde essa cópia em local particular. O servidor local não é preparado para exposição pública. O administrador do computador pode acessar os arquivos, inclusive mensagens.

A pasta anterior-ao-estudio guarda a versão anterior do código. O diretório ia contém o modelo Qwen3-4B-Q4_K_M e o motor llama.cpp para CPU Windows x64. Não é necessário enviar chaves ou conteúdo da mesa a uma API remota. O serviço do modelo escuta somente na interface local e exige chave temporária.

## Validação local de 13/12/2026

- Execute node test-local.cjs na pasta mesa-darkus para repetir o ensaio. Ele usa uma porta temporária e arquivos isolados. Evite editar campanhas durante a comparação dos arquivos originais.
- As dez suítes passaram. Em 2024, 2014 e 3.5, três contas simuladas por HTTP importaram fichas JSON, usaram o mapa, iniciativa, ataque, passagem de turno e recuperação em cópia privada. O teste compara a rolagem recebida pelas três contas.
- Três campanhas foram lidas em cópias, duas em formato antigo. Os arquivos de origem permaneceram idênticos. Ao assumir uma mesa antiga, o servidor agora guarda uma versão anterior em Crônicas → Backups. Recuperar cria uma cópia privada.
- Na última execução, 30 ciclos de envio e duas leituras locais tiveram mediana de 17,2 ms e percentil 95 de 25,8 ms. O processo Node de teste usou 74 MiB de memória residente na amostra. O navegador consulta a mesa ativa a cada 700 ms. O tempo de rede e de renderização não foi medido.
- Qwen3 local em resposta de uma palavra levou 9,34 s na primeira execução e 0,29 s na segunda. O processo do modelo ocupou cerca de 4,50 GiB na amostra. Respostas extensas podem demorar mais.
- Pendente uma sessão manual em aparelhos diferentes com voz, reconexão, avaliação visual e teste prolongado. O ensaio não certifica todas as regras nem autoriza publicação.

## Bandeja física

Na mesa, abra Fórmula, escolha a animação Completa e arraste na faixa de lançamento. O gesto determina direção e impulso. O servidor sorteia os números. O navegador calcula a trajetória e atribui a numeração antes de exibir a simulação. No d100, leia dezenas e unidades juntas. Dois zeros representam 100. Rever repete a jogada. A versão sem movimento e a alternativa para dispositivos sem suporte mantêm os mesmos resultados.


## Magias em área

Como mestre, abra Área de magia, escolha o raio, clique em Marcar no mapa e selecione o centro. Em Resolver área, confira a origem, o alcance em casas, a fórmula, os alvos e o espaço de magia. Sem gasto é o padrão. Aplique somente após revisar aliados e bônus manuais. As salvaguardas são individuais e a rolagem do efeito é compartilhada. Reações e testes de concentração adicionais ainda precisam da intervenção do mestre.

## Regras próprias e simulação

Na ficha, abra Regras e escolha Regras próprias. Defina a edição pela ficha, informe o nome, a classe ou o nível total, o valor, o intervalo e a repetição. Um ajuste de +1 desde o nível 3 a cada 2 níveis vale +2 no nível 5. Os efeitos somam e não substituem outros bônus. Aplique e salve a ficha. Para transferir efeitos, gere o pacote JSON, copie e importe na outra ficha. Os efeitos importados chegam desativados. Simular evolução mantém as escolhas e projeta os níveis extras na classe principal.

## Sessão

- Conselho reúne votação com resultado em Crônicas, cronômetro e estatísticas do d20. Os votos em aberto e o relógio não sobrevivem ao reinício do servidor. A votação secreta publica apenas totais.
- Pedir pausa sinaliza o pedido sem identificar a conta na interface. O mestre sinaliza a retomada. A ferramenta não bloqueia ações.
- Disponibilidade permite propor até oito horários, marcar os possíveis e escolher uma data. O horário aparece no fuso do aparelho. Cada participante confirma sua presença. O mestre registra quem compareceu ou faltou.
- Idiomas consulta Proficiências e idiomas. Use nomes separados por vírgulas. Quem controla várias fichas compreende os idiomas de todas elas. Telepatia depende de acordo com o mestre. O mestre titular recebe os textos dos dois canais.


## Novidades de 14/12/2026

As ferramentas da mesa agora ficam em grupos: Jogo, Mapa, Mundo, Sessão e Mestre. Toque em Todas para ver tudo de uma vez. O botão ✕ Cartão X fica sempre visível.

- **Clima e luz** (Mapa, só o mestre): escolha chuva, tempestade, neve, neblina, cinzas ou folhas e a hora do dia. Todos veem o efeito sobre o mapa. Quem pausou as animações vê uma imagem parada.
- **Modo TV** (Mapa): abre uma janela só com o mapa, a iniciativa e a última rolagem. Mesmo aberta pelo mestre, a janela recebe apenas o que os jogadores veem: sem névoa revelada, registros privados ou rolagens ocultas. Use em tela cheia na TV ou no projetor.
- **Área de magia**: além do raio, há cubo, cone e linha. Cone e linha saem da peça selecionada no grupo. Clique para apontar a direção.
- **Escudo** (Mestre): rolagem oculta, chance de acerto e dano esperado contra a CA de qualquer peça, teste de moral das criaturas, cronômetro que reinicia a cada turno, gerador de PdM, encontro rápido do bestiário SRD 2014 e consulta das condições.
- **Segurança** (Sessão): cartão X anônimo, avisos de conteúdo, sessão zero com linhas, véus e preferências de tom, e avaliação anônima depois da sessão. O mestre vê só o resumo misturado. O histórico de cópias não registra quem fez essas ações. Quem administra o computador ainda pode abrir os arquivos.
- **Memórias** (Mundo): momentos memoráveis (o jogador sugere e o mestre aprova), memorial dos heróis, estatísticas de todos os dados por personagem e o livro da campanha. Para o PDF, use Gerar livro e escolha Salvar como PDF na janela de impressão. Em Estatísticas, cada jogador escolhe o efeito do 20 e do 1 naturais: fogo, gelo, raio, sombra, arcano ou nenhum.
- **Guia do turno** (Jogo): o que dá para fazer no turno em cada edição, um resumo do personagem selecionado e um glossário pesquisável.

Para conferir: node test-lendas.cjs

## Fichas · segunda rodada

- **De onde vem cada valor** (aba Regras): cada parcela de PV, CA, iniciativa e ataques, e as salvaguardas na 3.5. Quando o valor da ficha não bate com a regra, aparece "Na ficha" e, no modo manual, um botão para usar o valor da regra. Diferenças podem ser itens mágicos ou regras da mesa, então confira antes.
- **Carga** (Mochila): escolha o tamanho, ou deixe "Pela espécie". Na 5e de 2014, ative a regra variante de sobrecarga se a mesa usar. Na 3.5, aparecem as cargas leve, média e pesada com DES máxima, penalidade e deslocamento. Para montarias, marque Quadrúpede. Os pesos seguem em libras, com o equivalente em kg.
- **Companheiros, familiares e montarias** (fim da ficha da mesa): escolha uma criatura do bestiário SRD. Ela vira uma peça ao lado do dono e fica com quem controla a ficha, mesmo quando o mestre a cria. As montarias mostram quanto carregam.
- **Formas alternativas** (fim da ficha da mesa): escolha uma fera do bestiário até o ND indicado. O ND sugerido segue o nível de Druida. Na 5e de 2014, os PV passam a ser os da fera, e ao cair a 0 o dano que sobrar vai para os PV do personagem. Na 5.5e, o personagem mantém os PV e ganha PV temporários. Na 3.5, FOR, DES e CON da fera mudam os PV. A ficha só pode ser salva depois de voltar à forma normal.
- A aba Regras também mostra a CD e o ataque de magia de cada classe e os testes com proficiência. Passe o mouse no botão d20 de qualquer teste para ver a conta.

Para conferir: node test-origem.cjs e node test-carga.cjs

## Terceira rodada

- **↶ Desfazer e Restauração** (grupo Mestre): durante o combate, a mesa guarda uma cópia antes de cada ataque, dano, movimento, condição ou troca de turno. Desfazer volta a última. Em Restauração, dá para criar pontos com nome (por exemplo, "Antes do chefe") e voltar a eles. Voltar a um ponto também pode ser desfeito. As cópias guardam PV, PV temporários, posições, condições, iniciativa, turno e formas alternativas. Fichas novas criadas depois continuam na mesa.
- **Grupo** (Sessão): votações abertas ou secretas, que qualquer um pode abrir e que quem abriu ou o mestre encerra, anunciando o resultado no diário. Também tem cargos do grupo, vitórias e derrotas e conquistas automáticas.
- **Laços e pendências** (Mundo): promessas, profecias, contratos, dívidas e assuntos em aberto, com prazo. O botão mostra ⚠ quando algo venceu ou ficou parado mais de 3 semanas. Os jogadores anotam as próprias pendências e o mestre também pode criar pendências secretas. Inclui laços de afinidade e confiança, além de fama e infâmia.
- **Escudo**: teste de moral do bando inteiro, com CD maior conforme as criaturas caem.

## Quarta rodada

- **Regras táticas** (Escudo → Regras táticas do mapa):
  - Cobertura: uma criatura, mesa, cama, baú ou arbusto no caminho de um ataque dá +2 na CA (meia cobertura); árvore ou rocha dá +5 (três quartos). Várias fontes não somam: vale a melhor. Na 3.5 são +4, só contra ataques à distância.
  - Flanqueamento: um aliado do lado oposto do alvo dá +2 no ataque na 3.5. Na 5e, é a regra opcional de vantagem, desligada até o mestre ativar.
  - Ataque de oportunidade: quando alguém sai do alcance de um inimigo durante o combate, o diário avisa.
  - Tudo aparece na explicação da rolagem.
- **Portas secretas** (Ambiente → Grade, paredes e visão): para os jogadores, a porta secreta é uma parede. "Revelar passagem" transforma em porta e avisa no diário.
- **Enigmas** (Jogo): charadas, combinações e runas, com limite de tentativas e dica. Ao acertar, aparece a recompensa e a porta escolhida se abre sozinha. Acentos e maiúsculas não contam.
- **Investigação** (Mundo): quadro de pistas, evidências, documentos e depoimentos, que o mestre revela aos poucos. Marcar uma pista como verdadeira ou falsa fica só com ele. Depoimentos aparecem lado a lado. Cada jogador guarda hipóteses que só ele vê.
- **Viagem** (Mapa): rações e água por personagem, avanço de um dia por terreno e ritmo, marcha forçada, teste de encontro que só o mestre vê e turnos de vigília.

## Quinta rodada

- **Grimório** (grupo Jogo): mostra as magias da ficha que existem no acervo SRD, em português, separadas por círculo. Escreva os nomes em Truques, Magias conhecidas ou Magias preparadas, um por linha, ou use Compêndio → Magias → Adicionar ao grimório. Ao escolher uma magia, a janela já traz o alcance, a área, a salvaguarda, o dano do círculo escolhido (ou do nível, nos truques), a CD e o ataque da ficha automática e o espaço que será gasto.
  - Magias de área: clique em Marcar no mapa e escolha o centro (ou a direção, no cone e na linha). Quem está dentro aparece marcado. Desmarque aliados se for o caso.
  - Ataques de magia usam a CA, a cobertura e as condições do alvo. O 20 natural dobra os dados.
  - Magias como Imobilizar Pessoa e Teia colocam a condição em quem falhar, com nova salvaguarda no fim de cada turno quando a magia permite. Se quem conjurou perder a concentração, a condição termina sozinha.
  - Quando um jogador acerta criaturas ou fichas de outras pessoas, o resultado fica em Resultados para aplicar, no Grimório do mestre (o botão mostra quantos estão esperando). Curas e efeitos nas próprias fichas entram direto.
  - Criaturas do bestiário usam as resistências e imunidades do SRD. Fichas automáticas usam as resistências da ficha. Dá para trocar o fator alvo por alvo.
  - Ficha manual: informe o atributo, a CD e o ataque. O mestre pode conjurar qualquer magia do acervo pelas criaturas.
  - Na 3.5, os números ainda são os do SRD 5e (com aviso na janela). Confira no Livro do Jogador.
- **Armas da mochila** (dentro do Grimório): as armas do acervo que estão na mochila viram ataques prontos, com o dado, o tipo de dano, acuidade, duas mãos, arremesso, armas de haste (3 m) e desvantagem automática na distância longa. Confira se o personagem é proficiente.
- **Lendários** (grupo Mestre): escolha uma criatura e use Importar do bestiário SRD ou preencha à mão.
  - Ações lendárias: o contador renova no começo do turno da criatura. Só dá para usar no turno dos outros. Ações com salvaguarda e dano rolam para os alvos marcados.
  - Resistência lendária: se a criatura falhou numa salvaguarda de magia neste turno, o botão devolve os PV da diferença e tira a condição.
  - Covil: com o covil ligado, o diário do mestre avisa na contagem 20 da iniciativa (empates ficam para depois de quem tirou 20). Uma ação por rodada, sem repetir a da rodada anterior.
  - Fases do chefe: abaixo da porcentagem de PV, o diário anuncia a fase para todos. A anotação privada aparece só para o mestre.
  - ↶ Desfazer também devolve as ações e resistências lendárias gastas.

Para conferir: node test-grimorio.cjs

## Blocos 2 a 5

- **Conjuntos de equipamento** (Mochila): equipe os itens e toque em "+ Conjunto com o que está equipado". Depois, um toque no conjunto troca tudo de uma vez e ajusta a CA.
- **Escudo arcano**: se a ficha automática tem Escudo no grimório e um espaço livre, ele aparece em Reações quando +5 na CA basta para o ataque errar. A CA fica +5 até o próximo turno.
- **Mísseis Mágicos**: no Grimório, distribua os dardos entre os alvos (3 no 1º círculo, +1 por círculo).
- **Variantes e elites** (Lendários): Elite, Chefe solo, Enfraquecida ou Lacaio, ou valores próprios de PV e CA. "Voltar ao original" desfaz.
- **Tesouro do encontro** (Lendários): divide as PO entre as fichas escolhidas. O que não divide exato vai para o tesouro do grupo.
- **Portais e baús** (grupo Mapa):
  - Minha peça: altura (entra no alcance), tocha ou lanterna e visão no escuro.
  - Baús com conteúdo que só aparece ao abrir, PO e fechadura que o mestre destranca.
  - Terreno difícil, água, gelo, lava, espinhos e armadilhas. A armadilha fica escondida até alguém pisar, e quem pisa faz a salvaguarda.
  - Escuridão: os jogadores só veem o que está iluminado ou ao alcance da visão no escuro.
  - Portais: guarde cada andar como cena em Ambiente. O portal leva o grupo para a cena e coloca todos na chegada. Um mapa novo começa sem portais, baús e luzes.
  - Anotações presas ao mapa (as do mestre podem ser secretas).
  - Tamanho do mapa (só o mestre): de 8 × 6 até 40 × 30 casas. O canto de cima à esquerda fica no lugar e tudo acompanha. Para diminuir, traga antes as peças para dentro. Mapas com mais de 24 colunas abrem com rolagem; o zoom desce até 50% para ver o mapa inteiro.

Para conferir: node test-acesso.cjs, node test-mapas.cjs e node test-grimorio.cjs

## Blocos 6 a 9

- **Correio** (grupo Sessão): escreva cartas, pergaminhos, bilhetes ou diários para quem você escolher, assinando como seu personagem. Dá para pôr um selo e marcar "Some depois de lida" (a tinta some um minuto depois). Quem enviou vê quem já leu. Carta entre jogadores não chega ao mestre. O botão mostra quantas cartas você ainda não leu.
- **Linha do tempo** (grupo Mundo):
  - No fim da sessão, o mestre toca em "Encerrar sessão e guardar resumo". Na próxima, todos encontram os últimos acontecimentos, as missões e pendências em aberto e os PV do grupo.
  - Registros das Crônicas em ordem, com filtro por personagem. O mestre liga cada registro a fichas e a uma casa do mapa, que ganha um 📜.
  - Missões: em "Consequências e recompensa", cada caminho tem PO, XP, facção e reputação, registros secretos a revelar e o que acontece. Depois de concluir a missão e escolher o caminho em Crônicas, "Entregar recompensa" aplica tudo uma única vez.
- **Rotinas** (grupo Mundo): onde cada PdM está de manhã, à tarde, à noite e de madrugada, e em quais dias da semana. Os jogadores veem só as rotinas que o mestre marcar como conhecidas, e só as do dia. Com "Clima do mapa segue o clima da região", cada dia avançado em Mundo troca o clima do mapa.
- **Compêndio em português**: as 334 criaturas, as 319 magias e as 37 armas do SRD podem ser buscadas pelo nome em português.
- **IA local**: quando a pergunta cita uma magia ou criatura do SRD, o trecho entra no contexto com a fonte (SRD 5.1, D&D 2014).

Para conferir: node test-campanha.cjs e node test-ia.cjs

## Blocos 10 a 20

- **★ Organizar** (Sessão): marque as ferramentas que você mais usa. Elas ficam no grupo ★ Favoritos. Ali também dá para ligar menos animação, contraste alto e letra maior.
- **Dados**: na bandeja, há os materiais Ouro, Madeira, Osso, Rubi, Esmeralda, Safira e Obsidiana. Marque "Usar este material só nos dados de" para cada personagem ter o próprio conjunto.
- **Evolução** (Jogo): tabela do nível 1 ao 20 da ficha automática (PV, proficiência, ataque, CD e espaços), com comparação entre duas classes e um gerador de história e personalidade.
- **Magias próprias** (Mestre): crie magias com círculo, alcance, área, ataque ou salvaguarda, dano por círculo, cura e concentração. Elas aparecem no Grimório desta campanha. Para os jogadores usarem, escrevam o nome na ficha.
- **Notas do escudo** (Mestre): notas privadas, fixadas no topo quando quiser.
- **Câmera e cenário** (Mapa, só mestre): "Chamar a atenção" leva a tela de todos para um ponto. "Derrubar" transforma parede ou porta em escombros. Ataques e magias agora voam pelo mapa até o alvo, e água e lava se movem.
- **Enciclopédia** (Mundo): verbetes por tipo (religião, divindade, idioma, linhagem e outros), com ano, origem, linha do tempo, árvore de origens e [[Título]] para ligar verbetes.
- **Personalidades** (Mestre): o jeito de cada PdM entra na fala gerada pela IA local.
- **Trocas e cofre** (Jogo): entregue itens a outro personagem ou guarde no cofre do grupo. O mestre cadastra itens misteriosos (nome verdadeiro, qualidade, usos e maldição) e identifica quando for a hora.

Para conferir: node test-oficina.cjs

## Blocos 21 a 51

- **Sobrevivência** (Jogo): doenças, venenos e ferimentos com estágios e salvaguarda diária. A masmorra anda em turnos de 10 minutos (as tochas acabam em 1 hora e o teste de encontro sai só para o mestre). A inspiração é dada pelo mestre, e o jogador usa ou passa a um aliado.
- **Negociação** (Jogo): Persuasão ou Intimidação mudam a atitude da criatura (hostil, indiferente, amistosa). O mestre anota rivalidades e encontros.
- **Dado físico** (Jogo): registre no diário o resultado de dados de verdade.
- **Mecanismos** (Mundo): alavancas com combinação secreta, ligadas entre si ou exigindo várias pessoas, que abrem uma porta. Inscrições antigas: quem tem o idioma (campo Idiomas da ficha) lê tudo, idioma parecido lê metade e os outros decifram aos poucos.
- **Comércio** (Mundo): barganha com teste, leilões com a carteira de cada personagem e encomendas com sinal e prazo em dias do calendário.
- **Justiça** (Mundo): leis por região e registro de crimes, com testemunhas, provas, recompensa e situação (de suspeito a livre).
- **Rumores e gazeta** (Mundo): o rumor anda uma cidade por dia e muda a cada passagem. A Gazeta junta missões, tesouros, festivais e julgamentos.
- **Projetos** (Sessão): pesquisas, experimentos com surpresas, treinos, ofícios, projetos do grupo e ações secretas para o mestre, entre as sessões.
- **Planos e identidades** (Sessão):
  - Peças num sonho ou outro plano só são vistas por quem tem peça lá.
  - O mestre empresta o controle de uma peça (possessão ou substituto de quem faltou) e devolve depois.
  - O disfarce troca o nome para todos até a revelação.
- **Primeiros passos** (Sessão): tutorial, modo iniciante, cores para daltonismo e macros de rolagem. **Ctrl+K** busca qualquer ferramenta.
- **Correio**: escolha "Mensageiro" para a carta levar dias e poder ser interceptada pelo mestre, ou "Correio mágico" para chegar na hora.
- **Festival** (Mestre): arco e flecha, corrida, competição de bebida e Três dados, com prêmio.
- **Regras e sessão** (Mestre):
  - Trava as regras durante a sessão.
  - ↷ Refazer devolve o que o desfazer tirou.
  - Linha da investigação com quando e ordem de cada pista.
  - Lista de personagens esquecidos.
  - Os pontos de restauração agora guardam a ficha inteira.
- **Ações das criaturas** (Mestre): os ataques das criaturas do bestiário viram botões.
- **Aplicativo**: instale pelo ícone na barra de endereço (no celular, menu → Adicionar à tela inicial). A última versão vista da mesa fica para consulta sem internet.
- **Transmissão**: no OBS, adicione Fonte de navegador com `/overlay.html?mesa=ID&atraso=10`, aberta no mesmo navegador em que você entrou como mestre.
- **API**: veja API.md.

Para conferir: node test-vida.cjs

## Regras do livro (5e e 5.5e)

- **Criação 5.5e**: escolha um antecedente e uma espécie do SRD na lista (Acólito, Criminoso, Sábio, Soldado; Draconato, Anão, Elfo, Gnomo, Golias, Pequenino, Humano, Orc, Tiferino). O assistente aplica talento de origem, perícias, bônus do antecedente e equipamento inicial (pacote ou peças de ouro). Outros antecedentes e espécies continuam livres.
- **Regras do livro** (grupo Jogo): exaustão por níveis com penalidade automática nos d20 da 5.5e, Inspiração Heroica para rolar de novo o último d20 e Metamagia do feiticeiro gastando pontos de feitiçaria.
