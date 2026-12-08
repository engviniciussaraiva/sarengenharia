# SAR — FRONTEND HIDRANTES REV02A

Publicar somente após o BACKEND REV02A estar online. Quatro arquivos do módulo, sem alterações em SARCAD, arquivos globais, autenticação, permissões, banco ou storage. Base dos quatro arquivos conferida no GitHub antes da alteração (SHA de blob):
- js/redes-hidrantes-motor.js: e2d17f4712787c7ad24c59a9bfdb9ae3c05d64b3
- js/redes-hidrantes-aba03.js: 08f0446d3183f9bed4b04d47fb525d2e169105bb
- projetotecnico/sistemashidraulicos/redes-hidrantes.html: 5ffe12ca83e0283d55e5843d58ce488ef9ca1ef8
- projetotecnico/sistemashidraulicos/redes-hidrantes-aba04.html: 9f936e202c0a988e8a40a82ffb66fd616d388469

Salvar estudo JSON antes de publicar. Após deploy Vercel, Ctrl+F5 fora do desenho e reabrir o estudo. Clicar CALCULAR REDE, escolher automático, informar quantidade de jatos confirmada conforme norma (ex.: 2 para o teste), conferir nível de água, velocidade, todas as referências das válvulas, DI real das mangueiras, série e DN mínimo das tubulações, e conexões. A análise automática nesta UI está restrita às configurações com expedição simples. Rendimento opcional para potência teórica. A tela mantém modo manual anterior. Cotas formatadas, associação de esguicho composto quando o K cadastrado coincide, novos rótulos DN40/DN65 quando o catálogo identifica a bitola.

Memória de cálculo apresenta cenário de H e Q, rede comum, envoltória das pressões e ΔP. Exportação JSON inclui o resultado multicenário inteiro. Resultados não são certificados normativamente. A interface antiga de seleção de acessórios permanece necessária; ainda não há reconhecimento automático de conexões, pressão/diâmetros sobre o desenho, bomba completa, exportação DXF ou painéis recolhíveis. No isométrico, modo XYZ livre inicial, F5 opcional para alternar os planos, mãozinha, pan pelo botão central e símbolo esquemático vermelho para hidrantes.

Testado em Chromium local: cálculo de 3 pares com Python e catálogo simulado, reaproveitamento de esguicho composto, formatação da cota, ΔP e envoltória, descarte de resultados obsoletos; modo manual V1 e resultado de referência; carregamento de rede, pan central, cursor e seis direções. Não publicado em produção nesta sessão. Reversão: reverter commit destes arquivos no frontend; não modificar outros módulos.
