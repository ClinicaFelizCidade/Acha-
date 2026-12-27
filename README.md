# Achaí · Clínica FelizCidade / UFAM

Piloto interno 0.3 · 27/12/2026. Use uma instalação única para colaborar. Instalações independentes criam bancos diferentes. A versão Git começa vazia. O pacote particular do responsável contém também o catálogo inicial autorizado. Não envie esse pacote pelo grupo.

## Comece pela versão 0.3

Instale Node.js 24 e extraia o ZIP privado em uma pasta protegida. Para uma instalação nova no Windows, abra Iniciar.cmd. Em Linux e macOS, rode `npm ci --omit=dev` e depois `npm start`. No próprio computador abra http://127.0.0.1:3000. A primeira instalação baixa dependências. A conta inicial pertence ao responsável técnico. As demais entram por convite individual. O Git contém o código, sem os materiais privados.

**Se já usa a 0.2** pare o serviço, faça um backup completo e extraia a 0.3 em outra pasta. Preserve o diretório data antigo inteiro, inclusive anexos. Acrescente a ele os novos visit.json, labels.json e layers do pacote privado. Mantenha drive.json e corpus.sqlite da mesma importação. Não sobreponha bancos em uso. Transfira as configurações de ambiente e faça nova instalação das dependências com `npm ci`. Confira os registros e as permissões antes de liberar a equipe. Em caso de falha volte ao backup completo.

### Roteiro de uso e validação

1. No Jurídico escolha um caso e clique em Analisar caso. A triagem lê as páginas disponíveis ao usuário ligadas ao mesmo nome de projeto. Casos homônimos exigem uma referência única. Confira a cobertura, principalmente páginas sem texto. Os trechos de contexto e pendências são amostras. Cada menção exibe a primeira ocorrência e sua contagem. Abra a página para conferir a fonte e crie demandas para as áreas após revisão.
2. Pesquise por exemplo 13.465/2017 no Jurídico. Há quatro verificações temáticas em cases.mjs, com links para o Planalto. Outras leis e decretos podem ser identificados pelo padrão textual e pesquisados no LexML. Não há cópia de legislação nem consulta automática à OAB. Data, competência, vigência e enquadramento requerem revisão jurídica. A busca por artigo filtra as quatro referências e não vincula artigos a outras citações.
3. Em Social, inicie uma visita, identifique o processo e salve antes de sair. O instrumento privado possui 60 perguntas. Finalizar exige referência, processo e entrevistador. Outras respostas podem ficar em branco. Os indicadores usam apenas suas fichas concluídas. Uma ficha por família evita dupla contagem. Rascunhos precisam de conexão com o servidor.
4. Em Cartografia abra o mapa para sobrepor GeoJSON, KML, KMZ ou ZIP com SHP, DBF e PRJ. Use apenas arquivos conhecidos. Totais esféricos incluem sobreposições e perímetros internos. A mesa é temporária. Exporte o GeoJSON antes de fechar. O mapa de fundo externo e o envio do centro ao Earth dependem de ação explícita. O acesso às camadas do catálogo privado é exclusivo do importador.
5. Em Territorial compare os registros relacionados. Em Mídias e TI confira as métricas manuais. Acervo ordena as pastas e mantém o original dos títulos sugeridos. A prévia de anexos inclui PDFs, textos e imagens compatíveis. Os links externos respeitam o aplicativo de origem.
6. Em Preferências troque seu nome de exibição e a foto visível à equipe. A identidade de acesso e as permissões continuam associadas à conta. Coordenação acompanha contagens de demandas e publica orientações visíveis à equipe. Não use orientações para dados de casos.
7. Desenvolvimento fica reservado à primeira conta. Edite uma cópia do módulo, selecione um trecho para revisão opcional por IA e baixe a edição. Compare com a versão original, execute testes e revise no GitHub antes de instalar. Nenhum retorno de modelo é executado. A revisão de caso também exige conferir o texto e confirmar o envio. Não envie dados restritos. As conclusões do modelo podem conter erros.

### Interface e leitura

A assinatura Colheita e a família Achaí Sans vêm do kit da marca. A Clínica usa o avatar Linho. A paleta tem substituições Display P3 para equipamentos compatíveis, com cores sRGB para os demais. O movimento é opcional conforme a preferência do sistema. Em Equipe, abra um avatar para experimentar as quatro expressões. A sala transmite reações por alguns segundos para as pessoas conectadas. Os retratos usam poses ilustradas com piscadas e movimento em perspectiva.

### Investigação com referências

1. Use o campo central, filtre os casos e selecione Frase exata para verificar uma expressão contígua. A pesquisa de metadados é independente da lista de passagens. A busca traz até 60 passagens e não serve como contagem exaustiva de fatos.
2. Abra um trecho. O leitor permite ampliar, reduzir, navegar com setas ou número de página, copiar referência e marcar uma página em Favoritos. A referência aponta à página física do PDF. A numeração dos autos deve ser conferida por quem analisa.
3. Em um registro com texto, escolha Leitura preliminar para obter trechos de contexto e exemplos de solicitações, prazos, referências e possíveis pendências. A rotina examina as páginas disponíveis e escolhe frases por padrões linguísticos. Verifique o original e as peças posteriores. A ausência de menção não comprova inexistência. Ao criar demanda, confira a fonte e o responsável antes de compartilhar.
4. O assistente local usa as passagens recuperadas e mostra perguntas de conferência. A busca no catálogo usa SQLite FTS5 e BM25. O modelo treinado para o acervo calcula TF-IDF e reduz os vetores com SVD truncada. O cosseno ajusta a ordem de candidatos lexicais para o titular do acervo. O modelo não produz texto livre nem identifica sinonímia de forma garantida. Os leitores convidados recebem resultados textuais autorizados sem usar os vetores do proprietário. Anexos novos têm índice de texto separado e não atualizam o modelo automaticamente.
5. Os PDFs originais permanecem no Drive. O índice contém a transcrição, o método por página e o SHA-256 do documento lido. É uma cópia privada datada. Alterar ou remover o original não altera automaticamente o índice. Tabelas, colunas, manuscritos, imagens e assinaturas podem perder contexto. Modo OCR significa que o reconhecimento forneceu mais caracteres que a extração inicial. Não é garantia de qualidade. Páginas em branco ou ilegíveis são indicadas no leitor.
6. Compartilhar um registro do Drive mantém o texto local fechado por padrão. Ao habilitar a leitura integral, todos os leitores selecionados recebem o texto copiado, inclusive quem não tem acesso ao Google. Revogue na mesma tela. Para anexos enviados diretamente, compartilhar libera o arquivo e seu texto. As marcações são pessoais e ligadas à versão atual.

### Privacidade e limites

Ative a verificação em duas etapas em Preferências. Confirme a senha, escaneie o QR em um autenticador, valide o primeiro código e guarde o código de recuperação em cofre separado. Usar esse código com a senha remove o segundo fator e encerra as outras sessões. Cadastre o novo aplicativo em seguida. A ativação é individual e opcional. Há log local de consultas e leituras sem transcrever o texto consultado na auditoria. O histórico pessoal de termos é separado e apagável. O servidor continua sendo uma zona de confiança. Os segredos de TOTP e o conteúdo dos documentos estão no disco. Use criptografia de disco e evite backups automáticos fora do ambiente aprovado.

### Reconstruir o índice fora da aplicação

O piloto distribuído com o índice não requer Python. Para manutenção em ambiente isolado, instale Python 3, PyMuPDF, scikit-learn, NumPy e Tesseract em português. Disponha os originais autorizados em pasta privada fora do Git, numerados de 0.pdf em diante pela ordem dos títulos terminados em .pdf no data/drive.json, sem distinção de maiúsculas. Coloque por.traineddata na mesma pasta privada. Use uma pasta nova a cada versão para não reaproveitar OCR obsoleto. Na raiz do projeto execute:

```
python tools/scan.py DIRETORIO_PRIVADO
python tools/train.py DIRETORIO_PRIVADO
```

Confira o número de PDFs, as páginas pendentes, a integridade do SQLite e as permissões antes de reiniciar. Conserve o índice anterior durante a validação. Não distribua o diretório de processamento.

## Primeira execução

1. Instale o [Node.js 24](https://nodejs.org/). Extraia o ZIP em uma pasta pessoal fora de pastas sincronizadas. No Windows abra Iniciar.cmd. No Linux ou macOS execute `sh iniciar.sh`. Alternativa no terminal da pasta: `npm ci` e depois `npm start`. A primeira instalação baixa as dependências. A execução local pode continuar sem internet, desde que o servidor esteja ativo.
2. Entre em http://127.0.0.1:3000 no mesmo computador. Na primeira abertura, Daylan cria a senha individual de pelo menos 12 caracteres. Esta etapa atribui a primeira conta a quem configurar a instalação. Faça isso em computador controlado antes de disponibilizá-la. Não há recuperação automática de senha. Guarde-a no gerenciador de senhas.
3. Se existir data/drive.json no primeiro cadastro, o sistema carrega seus links privados na conta de Daylan. Reiniciar preserva o banco. O catálogo só é importado na criação inicial. Não apague o banco para atualizar arquivos.
4. Abra Busca ou use Ctrl K ou ⌘ K. Teste título, pasta, pessoa proprietária, notas, origem e atributos. Filtre por caso, área ou tipo. O histórico é individual e pode ser apagado. Em Preferências, a ordenação adaptativa dá um pequeno peso a títulos com termos anteriores. Favoritos também contam.
5. Equipe → Convidar. Daylan inicia o acesso do professor Adriano. Depois, os coordenadores habilitam as demais pessoas do diretório. Cada código vale 24 horas e uma única ativação. Gerar outro invalida o anterior para aquele perfil. Transmita em canal privado após conferir a identidade. No primeiro acesso a pessoa usa código e senha nova. Depois usa nome de acesso e senha.
6. Novo → selecione tipo, área, caso e fonte. Escolha os leitores explicitamente. Somente o proprietário edita, compartilha e acessa versões anteriores. Leitores recebem as atualizações. Retire a seleção para revogar leituras futuras. Uma cópia já baixada não pode ser recolhida. A coordenação gerencia convites, sem acesso automático a documentos.

## Roteiro de trabalho

- Jurídico. Anote folha dos autos e página do PDF separadamente. Adicione PDF textual, DOCX ou TXT. Pesquise novamente após a indexação em segundo plano. O servidor processa um anexo de cada vez com retomada por página. PDFs com pouco texto passam por OCR local em português. A fila interrompe processos sem progresso por dois minutos. Confira o estado no registro. Anexo único de até 40 MB por versão. Em caso de conflito, reabra a versão mais recente.
- Cartografia. Medir área → ative o mapa externo se puder enviar requisições de mosaicos ao OpenStreetMap. Clique em volta do perímetro. Alternativamente, importe um polígono simples fechado em longitude e latitude WGS84, sem furos. Em coleção, só o primeiro objeto é lido. Registre fonte, data e projeção original. Exporte GeoJSON para revisão no QGIS. Google Maps abre o centro em outra aba e revela as coordenadas ao Google. As medidas são indicativas. Não há reprojeção automática, validação de interseções ou precisão cadastral.
- Territorial. A consulta inclui também títulos com termos de gleba, matrícula, cadeia dominial ou fundiária. Registre divergências entre limites e as camadas pertinentes. A classificação por pastas e termos deve ser revisada.
- Social. Registre instrumento, versão, consentimento e pendências de cada visita. Evite identificadores de famílias durante o piloto. Não há questionário offline completo.
- Mídias e TI. Publicações registram canal, formato, alcance e interações informados manualmente. Somar alcances não mede pessoas únicas. Use links de trabalho e anexe exportações de Canva, Illustrator ou Photoshop. Os atalhos externos não sincronizam contas.
- Repasse. Criar demanda copia a referência e a versão. Informe responsável, destino e data. Dê acesso à demanda e, separadamente, ao material de origem quando necessário. Apenas o dono muda o estado nesta versão.
- Reuniões. Crie a pauta, indique versões, link ou anexo e selecione os convidados. Copie o link da sala. Em outra máquina autorizada, entre com conta própria. Uma janela pode apresentar a tela e a outra ampliar o vídeo. A câmera e o áudio só iniciam por ação explícita. Projetar substitui a câmera. Salve a ata antes de fechar. O ditado opcional depende do navegador, pode usar processamento externo e escuta o microfone local. Não captura automaticamente todos os participantes. O Meet abre uma reunião externa independente.

## Servidor compartilhado

Mantenha um único processo Node em máquina com disco persistente. O servidor escuta apenas 127.0.0.1. Para outras telas use um domínio da Clínica com HTTPS e proxy reverso com WebSocket. O Caddyfile fornecido lê ACHAI_HOST (domínio sem protocolo). No processo Node defina PUBLIC_ORIGIN como a origem HTTPS completa sem barra final e PORT=3000. Em banco novo configure SETUP_CODE longo, aleatório e privado para a instalação inicial, removendo-o depois. Caddy e Node devem rodar na mesma máquina. Restrinja o acesso à rede institucional ou VPN. Não publique a pasta em hospedagem estática. Não use o link 127.0.0.1 no celular.

WebRTC usa conexão direta por padrão. ICE_SERVERS aceita uma lista JSON de servidores ICE da instituição. Para redes separadas configure TURN com credenciais temporárias. Os convidados recebem essa configuração, nunca use chave administrativa. Verifique imagem, áudio bidirecional, projeção e encerramento em dois aparelhos reais antes de uma reunião. Use fones e teste primeiro com duas pessoas. A malha multiponto consome banda crescente. O modo texto funciona sem câmera.

## Assistente

Sem chaves há uma busca local por termos ou demandas. Para habilitar provedores configure no servidor OPENAI_KEY, ANTHROPIC_KEY, GEMINI_KEY ou XAI_KEY. Para serviço compatível próprio, configure LOCAL_URL com o endpoint completo de chat completions e LOCAL_KEY. Reinicie, selecione o provedor e informe o identificador do modelo disponível na conta. A consulta é manual, limitada a 12 mil caracteres, sem envio automático do acervo. As credenciais são compartilhadas pelo servidor. Controle gastos antes de habilitar. Não use conteúdo restrito. MANUS_KEY habilita criação de tarefas com o perfil informado no campo de modelo. MUSE_COMPAT_URL e MUSE_KEY exigem um adaptador compatível com chat completions. Não há cliente nativo do Muse. Use somente endpoints confiáveis. O modelo de busca é treinado apenas com o acervo autorizado. O histórico não é usado no treino.

## Operação responsável

O catálogo é uma fotografia de metadados do Drive. A abertura segue as permissões do Google. Compartilhar um registro expõe o título, a pasta e as notas. Não há sincronização contínua. Nunca inclua data/, senhas ou chaves no Git. O administrador do computador consegue ler o banco e os anexos. Use disco criptografado, controle de acesso do sistema e backup protegido de toda a pasta data com o serviço parado. Ensaie restauração em cópia isolada. O banco guarda versões e histórico em texto local. Evite dados sensíveis até validar segurança, retenção, exclusão e restauração. Não há antivírus, auditoria completa, gestão de desligamento ou autorização institucional integrada. Use arquivos confiáveis.

Teste com `npm test`. O teste usa banco temporário isolado. Critérios para avançar incluem revisar áreas, validar os avatares com cada pessoa, testar a sala e confirmar com a equipe se consegue recuperar o material de uma quarta-feira, localizar a página de origem e repassar a referência sem expor outro caso.

## Referências de projeto

Busca em primeiro plano, escopo, histórico e filtros inspirados nas [diretrizes de busca da Apple](https://developer.apple.com/design/human-interface-guidelines/searching). Diretório e avatares ilustrativos baseados no [site da Clínica](https://cfcmjsal.github.io/cfc-ufam-mjsal/). [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Componentes locais incluem Lucide, Leaflet, Turf, PDF.js, Mammoth e Socket.IO. Mosaicos opcionais © OpenStreetMap contributors.
