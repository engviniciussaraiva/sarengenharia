SAR — REV03D2 | Motor hidráulico e curvas de esguichos
Base BACKEND: e91f5d340d3cc0a1d9fe7110a00954132bb9c363 (ZIP main 20 fornecido).
1. Confirmar cadastro D1: 4 equipamentos inativos, 14 curvas inativas, 98 pontos.
2. Publicar BACKEND; confirmar Railway e demais módulos.
3. Publicar FRONTEND; confirmar Vercel e Ctrl+F5.
4. Na Aba 03, usar Comparar desempenho dos esguichos para conferir candidatos de 30/60 m.
5. Candidatos inativos são consultados apenas para prévia explícita: NÃO liberados para cálculo de rede. Parin 13170/13713 ficam bloqueados para novos cálculos por falta de dados comprovados. Logo, sem outro modelo ativo e utilizável, não será possível recalcular a rede até liberação técnica dos candidatos.
Não ativar os modelos/curvas indiscriminadamente. Bucka é curva aproximada sem alcance; Kidde DN65 neblina total não monotônica; Kidde compactos limitados aos 50–100 psi do catálogo. Resultados de rede fora da faixa documentada são rejeitados. Curvas interpoladas por segmentos de reta (P x Q); extensões são exclusivamente internas para bracketing, não aceitas como resultado final. K de curva é calculado no ponto de operação, não constante do fabricante. Pressão e vazão mínimas na saída da válvula, perdas da válvula calculadas a montante. A edição 2026 usa J=605*10^4*Q^1.85*C^-1.85*D^-4.87, Q L/min, D mm. Método aplicado em todas operações do motor de hidrantes (inclusive recálculo histórico). Nenhuma alteração em outros motores.
174 testes Python aprovados (44 prévios específicos + novo teste de prévia; suíte CAD excluída por problema preexistente). Sem conexão de produção. JavaScript: sintaxe validada; teste visual Vercel pendente. Os testes usam os 98 pontos da D1 como fixture, não validação laboratorial ou certificação. Não altera main.py, autenticação, permissões, dependências ou outros routers.
STORAGE: sem alteração. BANCO: nenhuma alteração nova nesta revisão; verificar D1 já entregue.
