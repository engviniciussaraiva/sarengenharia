/**
 * ============================================================
 * SAR ENGENHARIA — PROTEÇÃO DE PÁGINAS INTERNAS
 * Arquivo: /js/sar.page-guard.js
 * ============================================================
 *
 * OBJETIVO
 *
 * 1. Impedir ferramenta aberta diretamente pela URL.
 * 2. Exigir sessão válida no Supabase.
 * 3. Verificar a permissão específica da ferramenta.
 * 4. Permitir a página somente dentro do iframe do sistema.html.
 *
 * INSTALAÇÃO EM CADA FERRAMENTA
 *
 * Coloque no início do <head>, antes dos demais scripts:
 *
 * <meta
 *   name="sar-recurso-codigo"
 *   content="CODIGO_EXATO_DO_RECURSO"
 * >
 *
 * <script src="/js/sar.page-guard.js"></script>
 *
 * O código precisa ser exatamente igual ao campo:
 *
 * public.sar_modulos.codigo
 * ============================================================
 */

(function () {
    "use strict";

    const SAR_CONFIG = {
        supabaseUrl:
            "https://bjtxbpmrmhfvpmdsthxr.supabase.co",

        supabaseAnonKey:
            "sb_publishable_E1Oxs2VdHcNrVbb7yIGnsg_zd6EYMvM",

        paginaLogin:
            "/acesso.html",

        paginaSistema:
            "/sistema.html"
    };

    /*
     * Cache curto apenas para a navegação entre páginas internas.
     * O backend continua validando usuário e permissão em cada ação privada.
     */
    const PERMISSION_CACHE_KEY = "sar.pageGuard.permissions.v2";
    const PERMISSION_CACHE_TTL_MS = 120000;

    // Fast path apenas para o ClassificaTOR: após uma validação completa, as
    // próximas navegações entre fases não ficam com a página invisível esperando
    // o CDN/Supabase. O backend continua validando autenticação e permissão em
    // todas as ações privadas.
    const FAST_AUTH_CACHE_KEY = "sar.pageGuard.fastAuth.classificator.v1";
    const FAST_AUTH_TTL_MS = 5 * 60 * 1000;

    function fastAuthValido(codigo) {
        if (String(codigo || "").toUpperCase() !== "GAME_CLASSIFICATOR") return false;
        try {
            const raw = sessionStorage.getItem(FAST_AUTH_CACHE_KEY);
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            return parsed?.codigo === "GAME_CLASSIFICATOR" &&
                Date.now() - Number(parsed?.savedAt || 0) <= FAST_AUTH_TTL_MS;
        } catch (_) {
            return false;
        }
    }

    function salvarFastAuth(codigo) {
        if (String(codigo || "").toUpperCase() !== "GAME_CLASSIFICATOR") return;
        try {
            sessionStorage.setItem(FAST_AUTH_CACHE_KEY, JSON.stringify({
                codigo: "GAME_CLASSIFICATOR",
                savedAt: Date.now()
            }));
        } catch (_) {}
    }

    function lerPermissoesCache(userId) {
        try {
            const raw = sessionStorage.getItem(PERMISSION_CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (String(parsed?.userId || "") !== String(userId || "")) return null;
            if (!Array.isArray(parsed?.permissoes)) return null;
            if (Date.now() - Number(parsed?.savedAt || 0) > PERMISSION_CACHE_TTL_MS) return null;
            return parsed.permissoes;
        } catch (erro) {
            return null;
        }
    }

    function salvarPermissoesCache(userId, permissoes) {
        try {
            sessionStorage.setItem(
                PERMISSION_CACHE_KEY,
                JSON.stringify({
                    userId: String(userId || ""),
                    savedAt: Date.now(),
                    permissoes: Array.isArray(permissoes) ? permissoes : []
                })
            );
        } catch (erro) {
            /* Falha de cache não bloqueia a validação normal. */
        }
    }

    /*
     * Navegação quente do ClassificaTOR: se esta mesma ferramenta já foi
     * autorizada recentemente, renderiza imediatamente e revalida em paralelo.
     * Para as demais páginas o comportamento original permanece.
     */
    const codigoInicial = String(
        document.querySelector('meta[name="sar-recurso-codigo"]')?.content || ""
    ).trim().toUpperCase();
    const fastAuth = fastAuthValido(codigoInicial);

    if (!fastAuth) {
        document.documentElement.style.visibility = "hidden";
        document.documentElement.setAttribute("data-sar-validando", "true");
    } else {
        document.documentElement.style.visibility = "visible";
        document.documentElement.removeAttribute("data-sar-validando");
        document.documentElement.setAttribute("data-sar-autorizado", "warm");
    }

    function normalizarCodigo(valor) {
        return String(valor || "")
            .trim()
            .toUpperCase();
    }

    function obterCodigoDaPagina() {
        const meta = document.querySelector(
            'meta[name="sar-recurso-codigo"]'
        );

        return normalizarCodigo(
            meta ? meta.content : ""
        );
    }

    function mostrarPagina() {
        document.documentElement.style.visibility =
            "visible";

        document.documentElement.removeAttribute(
            "data-sar-validando"
        );

        document.documentElement.setAttribute(
            "data-sar-autorizado",
            "true"
        );
    }

    function escaparHtml(valor) {
        return String(valor == null ? "" : valor)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    function redirecionarParaLogin() {
        const destinoAtual =
            window.location.pathname +
            window.location.search;

        const url =
            SAR_CONFIG.paginaLogin +
            "?retorno=" +
            encodeURIComponent(destinoAtual);

        window.location.replace(url);
    }

    function redirecionarParaSistema() {
        window.location.replace(
            SAR_CONFIG.paginaSistema
        );
    }

  function estaDentroDoSistema() {
    try {
        const estaEmIframe =
            window.self !== window.top;

        const origemPai =
            document.referrer || "";

        const veioDoSistema =
            origemPai.includes("/sistema.html");

        return estaEmIframe || veioDoSistema;

    } catch (erro) {
        return true;
    }
}

    function mostrarAcessoNegado(
        codigo,
        mensagem
    ) {
        const codigoSeguro =
            escaparHtml(codigo || "NÃO INFORMADO");

        const mensagemSegura =
            escaparHtml(
                mensagem ||
                "Este recurso não está liberado para seu usuário."
            );

        document.documentElement.style.visibility =
            "visible";

        document.documentElement.removeAttribute(
            "data-sar-validando"
        );

        document.documentElement.setAttribute(
            "data-sar-bloqueado",
            "true"
        );

        document.body.innerHTML = `
            <main
                style="
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-sizing: border-box;
                    padding: 30px;
                    background: #f3f6f5;
                    font-family:
                        Arial,
                        Helvetica,
                        sans-serif;
                    color: #243b3b;
                "
            >
                <section
                    style="
                        width: 100%;
                        max-width: 560px;
                        box-sizing: border-box;
                        padding: 32px;
                        background: #ffffff;
                        border: 1px solid #d9e2df;
                        border-radius: 14px;
                        box-shadow:
                            0 18px 45px
                            rgba(0, 0, 0, 0.09);
                    "
                >
                    <div
                        style="
                            margin-bottom: 12px;
                            color: #b42318;
                            font-size: 13px;
                            font-weight: 800;
                            letter-spacing: 0.5px;
                            text-transform: uppercase;
                        "
                    >
                        Acesso não autorizado
                    </div>

                    <h1
                        style="
                            margin: 0 0 14px;
                            color: #285858;
                            font-size: 27px;
                            line-height: 1.2;
                        "
                    >
                        Recurso não liberado
                    </h1>

                    <p
                        style="
                            margin: 0 0 12px;
                            color: #455b5b;
                            font-size: 16px;
                            line-height: 1.6;
                        "
                    >
                        ${mensagemSegura}
                    </p>

                    <div
                        style="
                            margin: 20px 0 26px;
                            padding: 13px 15px;
                            background: #f4f7f6;
                            border: 1px solid #e0e7e5;
                            border-radius: 8px;
                            color: #607171;
                            font-size: 13px;
                        "
                    >
                        Código do recurso:
                        <strong>
                            ${codigoSeguro}
                        </strong>
                    </div>

                    <button
                        id="sarPageGuardVoltar"
                        type="button"
                        style="
                            min-height: 44px;
                            padding: 0 20px;
                            border: none;
                            border-radius: 8px;
                            background: #315f5f;
                            color: #ffffff;
                            font-size: 14px;
                            font-weight: 700;
                            cursor: pointer;
                        "
                    >
                        Voltar ao SAR
                    </button>
                </section>
            </main>
        `;

        document
            .getElementById(
                "sarPageGuardVoltar"
            )
            ?.addEventListener(
                "click",
                redirecionarParaSistema
            );
    }

    function localizarPermissao(
        permissoes,
        codigo
    ) {
        if (!Array.isArray(permissoes)) {
            return null;
        }

        return permissoes.find(
            function (permissao) {
                return (
                    normalizarCodigo(
                        permissao.codigo
                    ) === codigo
                );
            }
        ) || null;
    }

    async function carregarSupabase() {
        const modulo =
            await import(
                "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
            );

        return modulo.createClient(
            SAR_CONFIG.supabaseUrl,
            SAR_CONFIG.supabaseAnonKey,
            {
                auth: {
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true
                }
            }
        );
    }

    async function validarPagina() {
        const codigo =
            obterCodigoDaPagina();

        /*
         * Toda página protegida precisa informar seu código.
         */
        if (!codigo) {
            mostrarAcessoNegado(
                "",
                "Esta página não possui um código de permissão configurado."
            );

            console.error(
                "SAR Page Guard:",
                "meta sar-recurso-codigo não encontrada."
            );

            return;
        }

        let supabase;

        try {
            supabase =
                await carregarSupabase();
        } catch (erro) {
            console.error(
                "SAR Page Guard — erro ao carregar Supabase:",
                erro
            );

            mostrarAcessoNegado(
                codigo,
                "Não foi possível iniciar a validação de segurança."
            );

            return;
        }

        const {
            data: sessaoData,
            error: sessaoErro
        } = await supabase.auth.getSession();

        if (sessaoErro) {
            console.error(
                "SAR Page Guard — erro de sessão:",
                sessaoErro
            );

            redirecionarParaLogin();
            return;
        }

        const sessao =
            sessaoData &&
            sessaoData.session;

        if (
            !sessao ||
            !sessao.user
        ) {
            redirecionarParaLogin();
            return;
        }

        // Exceção exclusiva para a página oficial do SAR CAD.
        const cadIndependente = codigo === "MODULO_SAR_CAD" &&
            window.location.pathname === "/sarcad/index.html";
        if (cadIndependente) {
            const { data: identidade, error: erroIdentidade } = await supabase.auth.getUser();
            if (erroIdentidade || !identidade?.user || identidade.user.id !== sessao.user.id) {
                redirecionarParaLogin();
                return;
            }
            const { data: cadastro, error: erroCadastro } = await supabase
                .from("sar_usuarios").select("ativo")
                .eq("user_id", identidade.user.id).maybeSingle();
            if (erroCadastro || cadastro?.ativo !== true) {
                mostrarAcessoNegado(codigo, "Não foi possível confirmar um cadastro ativo no SAR.");
                return;
            }
        }

        /*
         * Mesmo estando logado, uma ferramenta não deve abrir
         * diretamente como página principal.
         *
         * Ela precisa ser carregada pelo sistema.html.
         */
        if (!estaDentroDoSistema() && !cadIndependente) {
    mostrarAcessoNegado(
        codigo,
        "Esta ferramenta não pode ser aberta diretamente. Acesse o recurso pelo menu do SAR."
    );

    return;
}

        let permissoes =
            cadIndependente ? null : lerPermissoesCache(
                sessao.user.id
            );

        if (!permissoes) {
            const resultadoPermissoes =
                await supabase.rpc(
                    "sar_minhas_permissoes"
                );

            const permissoesErro =
                resultadoPermissoes.error;

            if (permissoesErro) {
                console.error(
                    "SAR Page Guard — erro ao consultar permissões:",
                    permissoesErro
                );

                mostrarAcessoNegado(
                    codigo,
                    permissoesErro.message ||
                    "Não foi possível confirmar sua permissão."
                );

                return;
            }

            permissoes =
                resultadoPermissoes.data;

            salvarPermissoesCache(
                sessao.user.id,
                permissoes
            );
        }

        const permissao =
            localizarPermissao(
                permissoes,
                codigo
            );

        if (
            !permissao ||
            permissao.visualizar !== true
        ) {
            mostrarAcessoNegado(
                codigo,
                "Este recurso não está liberado para seu usuário."
            );

            return;
        }

        /*
         * Disponibiliza a permissão para a própria ferramenta.
         *
         * Exemplo:
         *
         * window.SAR_PAGINA_PERMISSAO.editar
         */
        window.SAR_PAGINA_PERMISSAO =
            Object.freeze({
                codigo: codigo,

                moduloId:
                    permissao.modulo_id ||
                    null,

                visualizar:
                    permissao.visualizar ===
                    true,

                editar:
                    permissao.editar ===
                    true,

                excluir:
                    permissao.excluir ===
                    true,

                administrar:
                    permissao.administrar ===
                    true
            });

        salvarFastAuth(codigo);

        /*
         * Evento para ferramentas que precisem esperar
         * a autorização antes de inicializar.
         */
        window.dispatchEvent(
            new CustomEvent(
                "sar:pagina-autorizada",
                {
                    detail:
                        window
                            .SAR_PAGINA_PERMISSAO
                }
            )
        );

        mostrarPagina();
    }

    validarPagina().catch(
        function (erro) {
            console.error(
                "SAR Page Guard — falha inesperada:",
                erro
            );

            mostrarAcessoNegado(
                obterCodigoDaPagina(),
                "Ocorreu uma falha inesperada ao validar o acesso."
            );
        }
    );
})();
