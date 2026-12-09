SAR — HIDRANTES REV03C3 | FRONTEND
Base GitHub main conferida por SHA dos blobs: js/redes-hidrantes-motor.js 6a12a9cc3d8736b979e296a1bced22b42c6d8cfc; redes-hidrantes.html a05f2f5924e0e1241efb1cad51085dc0b385ebf8.
Arquivos alterados: somente os dois caminhos incluídos. HTML: apenas versão do script para evitar cache. JS: cards do conjunto motobomba e painel Jockey.
Instalação: publicar os dois arquivos, confirmar Vercel Ready e Ctrl+F5. Reversão: restaurar os dois arquivos REV03C2.
Jockey: vazão inicial 20 L/min editável para baixo, limite validado na interface; rendimento inicial 50%; pressão máxima derivada do shutoff informado no quadro de seleção da principal. Enquanto este não for informado, usa-se a H requerida como estimativa explicitamente provisória. Pressostatos, curva, dispensa por RTI elevada ainda dependem da configuração real. IT 22/2026 C.1.15 e C.1.15.1.
Sucção: ainda recomendação, sem redimensionamento automático. Requer atualização do backend com identificação dos trechos e verificação da velocidade e NPSH. Nenhuma alteração no cálculo hidráulico nesta entrega.
Testes: node --check; Chromium com funções reais do painel isoladas e dados simulados, quatro larguras (1280/900/600/360), ordem dos painéis, vazão 20, rejeição de 21, H provisória, atualização para shutoff, potência, ausência de overflow nos resultados. Sem teste integrado em produção.
