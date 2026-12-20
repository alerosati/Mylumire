# Mylumire · Como o espelho escolhe uma fala

O ponto de comparação é o efeito escolhido pela pessoa. Por exemplo, um acabamento luminoso pode ser a intenção de quem usa o espelho. Brilho por si só não pede correção. Não pontuamos beleza, características físicas ou higiene.

|Região|O que observar|Referência de estilo|Quando oferecer a sugestão gravada|
|---|---|---|---|
|cabelo_raiz|Direção dos fios, risca e distribuição do volume. Só considerar pontas visíveis.|O volume acompanha a textura e a intenção de estilo.|Se a pessoa quer redistribuir o volume, sugerir mudar a risca.|
|testa_zona_t|Reflexo central em comparação com as laterais sob luz uniforme.|O brilho corresponde ao acabamento escolhido, luminoso ou acetinado.|Apenas se a pessoa quer menos brilho central, sugerir um toque de lenço.|
|olhos|Contraste e transição de cor no canto externo, com olhos visíveis.|O traço tem a intensidade escolhida e transição suave quando desejada.|Se o objetivo é suavizar ou destacar o canto externo, sugerir esfumado.|
|bochechas|Posição e transição da cor entre maçãs e têmporas.|A distribuição de cor acompanha o efeito desejado.|Se houver interesse em maquiagem e o objetivo for difusão, sugerir esfumar.|
|labios|Distribuição de cor no centro, bordas e cantos.|O contorno e a concentração de cor seguem a intenção escolhida.|Se o objetivo é um degradê suave, sugerir cor no centro.|
|sobrancelhas|Direção dos fios do início à cauda e desenho do arco.|O acabamento respeita o desenho natural e a preferência de definição.|Se o objetivo é alinhar os fios, sugerir uma escovinha.|
|cilios|Separação dos fios e direção das pontas, só com nitidez suficiente.|O conjunto tem o nível de separação ou volume escolhido.|Se a intenção é efeito leque, sugerir separar os fios sem puxar.|
|barba|Direção dos fios e transição lateral, apenas com barba selecionada.|O volume acompanha o desenho e a intenção escolhidos.|Se o objetivo é alinhar a barba, sugerir pentear no sentido de crescimento.|
|nariz|Distribuição de maquiagem nas laterais, sem presumir uso de produto.|O acabamento acompanha a textura e cobertura desejadas.|Se houver produto visível e a pessoa quiser cobertura leve, sugerir suavizar nas laterais.|
|mandibula|Moldura formada por cabelo, barba ou gola ao redor do queixo.|O contorno está tão exposto ou enquadrado quanto a pessoa deseja.|Para destacar o contorno, se cabelo ou gola permitirem, sugerir liberar uma lateral.|

## Como interpretar o relatório

- **aligned** — há evidência suficiente de que a meta foi atingida. Valorizar e manter.
- **adjust** — a sugestão da região corresponde à intenção e ao ajuste proposto. Oferecer uma experiência curta.
- **custom** — outra ação ou objetivo desconhecido. Usar a dica do relatório com a voz do dispositivo.
- **unclear** — região encoberta ou foto insuficiente. Pedir outra captura sem julgar a aparência.

No modo guiado, as frases por região são ideias para experimentar. A localização dos pontos não comprova o estado da pele ou do cabelo. A avaliação por IA depende da ativação do serviço de análise.

## Vozes

Cada idioma tem 72 textos de base. Em português e espanhol há mais 24 variantes por idioma para cabelo e objetivo atingido. A forma de tratamento é independente da voz e pode ser alterada no Perfil. As demais frases continuam neutras. São dez regiões e dois resultados compartilhados, cada um em seis temperamentos. Cada texto recebe duas interpretações de voz sintética local Kokoro. O temperamento muda o texto, sem alterar a avaliação. O tom adulto exige escolha explícita. O humor pode brincar com o espelho ou a situação, nunca com o corpo.

Os arquivos em public/voices/v2 seguem o padrão voz/região-temperamento.mp3. Ao mudar o texto em src/lib/mirror/lines.ts, gravar novamente nas duas vozes do idioma. Ouvir detalhes é uma ação separada.
