# Achaí · Clínica FelizCidade / UFAM

Piloto interno 0.1 · 27/12/2026. Use uma instalação única para colaborar. Instalações independentes criam bancos diferentes. A versão Git começa vazia. O pacote particular do responsável contém também o catálogo inicial autorizado. Não envie esse pacote pelo grupo.

## Primeira execução

1. Instale o [Node.js 24](https://nodejs.org/). Extraia o ZIP em uma pasta pessoal fora de pastas sincronizadas. No Windows abra Iniciar.cmd. No Linux ou macOS execute `sh iniciar.sh`. Alternativa no terminal da pasta: `npm ci` e depois `npm start`. A primeira instalação baixa as dependências. A execução local pode continuar sem internet, desde que o servidor esteja ativo.
2. Entre em http://127.0.0.1:3000 no mesmo computador. Na primeira abertura, Daylan cria a senha individual de pelo menos 12 caracteres. Esta etapa atribui a primeira conta a quem configurar a instalação. Faça isso em computador controlado antes de disponibilizá-la. Não há recuperação automática de senha. Guarde-a no gerenciador de senhas.
3. Se existir data/drive.json no primeiro cadastro, o sistema carrega seus links privados na conta de Daylan. Reiniciar preserva o banco. O catálogo só é importado na criação inicial. Não apague o banco para atualizar arquivos.
4. Abra Busca ou use Ctrl K ou ⌘ K. Teste título, pasta, pessoa proprietária, notas, origem e atributos. Filtre por caso, área ou tipo. O histórico é individual e pode ser apagado. Em Preferências, a ordenação adaptativa dá um pequeno peso a títulos com termos anteriores. Favoritos também contam.
5. Equipe → Convidar. Daylan inicia o acesso do professor Adriano. Depois, os coordenadores habilitam as demais pessoas do diretório. Cada código vale 24 horas e uma única ativação. Gerar outro invalida o anterior para aquele perfil. Transmita em canal privado após conferir a identidade. No primeiro acesso a pessoa usa código e senha nova. Depois usa nome de acesso e senha.
6. Novo → selecione tipo, área, caso e fonte. Escolha os leitores explicitamente. Somente o proprietário edita, compartilha e acessa versões anteriores. Leitores recebem as atualizações. Retire a seleção para revogar leituras futuras. Uma cópia já baixada não pode ser recolhida. A coordenação gerencia convites, sem acesso automático a documentos.

## Roteiro de trabalho

- Jurídico. Anote folha dos autos e página do PDF separadamente. Adicione PDF textual, DOCX ou TXT. Pesquise novamente após a indexação em segundo plano. O índice considera até 500 páginas de PDF, 1,5 milhão de caracteres e 60 segundos por arquivo. Ordem das palavras livre na mesma página, até 100 trechos antes dos filtros. Conferir sempre o original. Sem OCR. Anexo único de até 40 MB por versão. Em caso de conflito, reabra a versão mais recente.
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

Sem chaves há uma busca local por termos ou demandas. Para habilitar provedores configure no servidor OPENAI_KEY, ANTHROPIC_KEY, GEMINI_KEY ou XAI_KEY. Para serviço compatível próprio, configure LOCAL_URL com o endpoint completo de chat completions e LOCAL_KEY. Reinicie, selecione o provedor e informe o identificador do modelo disponível na conta. A consulta é manual, limitada a 12 mil caracteres, sem envio automático do acervo. As credenciais são compartilhadas pelo servidor. Controle gastos antes de habilitar. Não use conteúdo restrito. Manus é um atalho. Personalização e histórico não treinam um modelo.

## Operação responsável

O catálogo é uma fotografia de metadados do Drive. A abertura segue as permissões do Google. Compartilhar um registro expõe o título, a pasta e as notas. Não há sincronização contínua. Nunca inclua data/, senhas ou chaves no Git. O administrador do computador consegue ler o banco e os anexos. Use disco criptografado, controle de acesso do sistema e backup protegido de toda a pasta data com o serviço parado. Ensaie restauração em cópia isolada. O banco guarda versões e histórico em texto local. Evite dados sensíveis até validar segurança, retenção, exclusão e restauração. Não há MFA, antivírus, auditoria completa, gestão de desligamento ou autorização institucional integrada. Use arquivos confiáveis.

Teste com `npm test`. O teste usa banco temporário isolado. Critérios para avançar incluem revisar áreas, validar os avatares com cada pessoa, testar a sala e confirmar com a equipe se consegue recuperar o material de uma quarta-feira, localizar a página de origem e repassar a referência sem expor outro caso.

## Referências de projeto

Busca em primeiro plano, escopo, histórico e filtros inspirados nas [diretrizes de busca da Apple](https://developer.apple.com/design/human-interface-guidelines/searching). Diretório e avatares ilustrativos baseados no [site da Clínica](https://cfcmjsal.github.io/cfc-ufam-mjsal/). [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Componentes locais incluem Lucide, Leaflet, Turf, PDF.js, Mammoth e Socket.IO. Mosaicos opcionais © OpenStreetMap contributors.
