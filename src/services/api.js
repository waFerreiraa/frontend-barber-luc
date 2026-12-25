// src/services/api.js
const BASE_URL = import.meta.env.VITE_BASE_URL || "http://localhost:5118";

// --- LOGOUT GLOBAL AUTOMÁTICO ---
let globalLogout = null;

// Permite registrar a função de logout do App.jsx
export const registerLogoutHandler = (fn) => {
  globalLogout = fn;
};

// Pega token do localStorage
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// --- HANDLE RESPONSE CENTRALIZADO ---
const handleResponse = async (response) => {
  const contentType = response.headers.get("content-type") || "";

  // Se for PDF, retorna blob
  if (contentType.includes("application/pdf")) {
    if (!response.ok) {
      throw new Error("Erro ao gerar PDF");
    }
    return response.blob();
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Se não for JSON e deu erro
    if (!response.ok) {
      throw new Error("Erro inesperado no servidor. Resposta inválida.");
    }
    // se não for JSON mas ok (ex: 204 No Content), retorna null
    return null;
  }

  if (!response.ok) {
    // Se 401, chama logout global
    if (response.status === 401 && globalLogout) {
      globalLogout();
    }

    const message =
      data?.error || data?.message || "Ocorreu um erro na requisição.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
};

// --- SUMÁRIO ---
export const fetchSumario = async () => {
  const response = await fetch(`${BASE_URL}/api/sumario`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

// --- CLIENTES ---
export const fetchClientes = async () => {
  const response = await fetch(`${BASE_URL}/api/clientes`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

export const createCliente = async (cliente) => {
  const response = await fetch(`${BASE_URL}/api/clientes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(cliente),
  });
  return handleResponse(response);
};

// --- TIPOS DE SERVIÇOS ---
export const fetchTiposServicos = async () => {
  const response = await fetch(`${BASE_URL}/api/tipos_servicos`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

export const createTipoServico = async (servico) => {
  const response = await fetch(`${BASE_URL}/api/tipos_servicos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(servico),
  });
  return handleResponse(response);
};

// --- VITRINE (PRODUTOS COM ESTOQUE) ---
export const fetchProdutos = async () => {
  const response = await fetch(`${BASE_URL}/api/produtos`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

export const createProduto = async (produto) => {
  const response = await fetch(`${BASE_URL}/api/produtos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(produto),
  });
  return handleResponse(response);
};

export const updateProduto = async (id, produto) => {
  const response = await fetch(`${BASE_URL}/api/produtos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(produto),
  });
  return handleResponse(response);
};

export const deleteProduto = async (id) => {
  const response = await fetch(`${BASE_URL}/api/produtos/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

// --- HISTÓRICO ---
export const fetchHistorico = async () => {
  const response = await fetch(`${BASE_URL}/api/historico`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

// --- VENDAS ---
export const createVenda = async (venda) => {
  const response = await fetch(`${BASE_URL}/api/vendas`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(venda),
  });
  return handleResponse(response);
};

// NOVO: Atualizar Tipo de Serviço
export const updateTipoServico = async (id, servicoData) => {
  const response = await fetch(`${BASE_URL}/api/tipos_servicos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(servicoData),
  });
  return handleResponse(response);
};

// NOVO: Excluir Tipo de Serviço
export const deleteTipoServico = async (id) => {
  const response = await fetch(`${BASE_URL}/api/tipos_servicos/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

/**
 * Excluir venda (rota RESTful recomendada)
 * DELETE /api/vendas/:id
 *
 * Retorna:
 *  - null se backend responder 204 No Content
 *  - { message: '...' } ou similar se backend retornar JSON
 */
export const excluirVendaCliente = async (vendaId) => {
  const response = await fetch(`${BASE_URL}/api/vendas/${vendaId}`, {
    method: "DELETE",
    headers: {
      ...getAuthHeaders(),
    },
  });
  return handleResponse(response);
};

/**
 * Compatibilidade temporária: se você preferir não alterar o backend agora,
 * chame a rota antiga "/api/vendas/:id/excluir-cliente".
 * (use só enquanto não atualizar o server)
 */
export const excluirVendaClienteLegacy = async (vendaId) => {
  const response = await fetch(
    `${BASE_URL}/api/vendas/${vendaId}/excluir-cliente`,
    {
      method: "DELETE",
      headers: { ...getAuthHeaders() },
    },
  );
  return handleResponse(response);
};

// --- AGENDAMENTOS ---
export const fetchAgendamentos = async (filters = {}) => {
  const query = new URLSearchParams(filters).toString();
  const response = await fetch(`${BASE_URL}/api/agendamentos?${query}`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

export const createAgendamento = async (agendamentoData) => {
  const response = await fetch(`${BASE_URL}/api/agendamentos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(agendamentoData),
  });
  return handleResponse(response);
};

export const updateAgendamento = async (id, agendamentoData) => {
  const response = await fetch(`${BASE_URL}/api/agendamentos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(agendamentoData),
  });
  return handleResponse(response);
};

export const deleteAgendamento = async (id) => {
  const response = await fetch(`${BASE_URL}/api/agendamentos/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

// --- COLABORADORES (BARBEIROS) ---
export const fetchColaboradores = async () => {
  const response = await fetch(`${BASE_URL}/api/auth/colaboradores`, { headers: { ...getAuthHeaders() } });
  return handleResponse(response);
};

// --- LOGIN ---
export const loginUser = async (email, senha) => {
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha }),
  });

  const data = await handleResponse(response);

  if (!data?.token) {
    throw new Error("Resposta inválida do servidor. Token ausente.");
  }

  const usuario = {
    id: data.id,
    nome: data.nome,
    tipo_usuario: data.tipo_usuario,
    empresa_id: data.empresa_id, // ✅ útil pro front (UI/debug)
    configuracoes: data.configuracoes || {}, // ✅ Salva as configurações
  };

  // O token fica só em "token"; o App grava o usuário (sem o token) ao receber o retorno.
  localStorage.setItem("token", data.token);

  return usuario;
};

// --- RELATÓRIO EM PDF ---
// escopo: "geral" (empresa toda, só dono/admin) ou "meu" (só as vendas de quem está logado).
// O servidor decide: colaborador sempre recebe só as dele, mesmo que peça "geral".
export const gerarRelatorioGanhos = async (mes, ano, escopo = "geral") => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Usuário não autenticado");

  const url = `${BASE_URL}/api/relatorio/ganhos?mes=${mes}&ano=${ano}&escopo=${encodeURIComponent(escopo)}`;

  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      let msg = "Erro ao gerar relatório";
      try {
        const errorData = await response.json();
        msg = errorData?.error || msg;
      } catch (error) {
        console.warn('Não foi possível ler o erro JSON', error);
      }
      throw new Error(msg);
    }

    // Agora recebe JSON com os dados
    const dados = await response.json();
    
    // Gerar PDF usando pdfkit (já tá instalado no frontend via npm)
    // Se não tiver, usa uma solução alternativa
    gerarPDFComDados(dados);
  } catch (error) {
    console.error("Erro ao gerar relatório:", error);
    throw error;
  }
};

// Escapa texto vindo da API antes de colocá-lo no HTML do relatório
const escapeHtml = (valor) =>
  String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Função auxiliar para gerar PDF com os dados
const gerarPDFComDados = (dados) => {
  // Simples: criar um HTML e imprimir
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Relatório Ganhos</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          h1 { text-align: center; }
          h2 { text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
          th { background-color: #f2f2f2; }
          tr.venda-linha td { border-bottom: none; padding-bottom: 4px; font-weight: 600; }
          tr.venda-itens td { padding: 0 10px 10px; font-size: 12px; color: #555; }
          tr.venda-itens .item-linha { display: flex; justify-content: space-between; max-width: 340px; padding: 1px 0; }
          tr.venda-itens em { color: #888; font-style: normal; }
          tr { page-break-inside: avoid; }
          .total { text-align: right; font-weight: bold; margin-top: 20px; font-size: 16px; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(dados.empresa_nome)}</h1>
        <h2>Relatório de Ganhos - ${String(Number(dados.mes)).padStart(2, '0')}/${Number(dados.ano)}</h2>
        ${dados.escopo === 'meu' && dados.colaborador_nome ? `<h3 style="text-align: center; font-weight: normal;">Colaborador: ${escapeHtml(dados.colaborador_nome)}</h3>` : ''}
        
        ${dados.vendas.length === 0 ? 
          '<p style="text-align: center;">Nenhuma venda encontrada para o período.</p>' :
          `
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Data</th>
                  <th>Cliente</th>
                  <th>Colaborador</th>
                  <th style="text-align: right;">Valor</th>
                </tr>
              </thead>
              <tbody>
                ${dados.vendas.map(v => `
                  <tr class="venda-linha">
                    <td>${escapeHtml(v.numero)}</td>
                    <td>${escapeHtml(v.data)}</td>
                    <td>${escapeHtml(v.cliente)}</td>
                    <td>${escapeHtml(v.colaborador)}</td>
                    <td style="text-align: right;">R$ ${Number(v.valor).toFixed(2)}</td>
                  </tr>
                  ${Array.isArray(v.itens) && v.itens.length > 0 ? `
                  <tr class="venda-itens">
                    <td></td>
                    <td colspan="4">
                      ${v.itens.map(i => `
                        <div class="item-linha">
                          <span>${Number(i.quantidade)}&times; ${escapeHtml(i.nome)}${i.tipo === 'produto' ? ' <em>(produto)</em>' : ''}</span>
                          <span>R$ ${Number(i.valor).toFixed(2)}</span>
                        </div>
                      `).join('')}
                    </td>
                  </tr>` : ''}
                `).join('')}
              </tbody>
            </table>
            <div class="total">${dados.escopo === 'meu' ? 'Total' : 'Total Geral'}: R$ ${Number(dados.total_geral).toFixed(2)}</div>
          `
        }
      </body>
    </html>
  `;

  // Abrir em nova janela e imprimir como PDF
  const novaJanela = window.open('', '_blank');
  if (!novaJanela) {
    throw new Error("Não foi possível abrir o relatório. Libere os pop-ups deste site e tente novamente.");
  }
  novaJanela.document.write(html);
  novaJanela.document.close();
  
  // Trigger de impressão
  setTimeout(() => {
    novaJanela.print();
  }, 250);
};

// --- LOGOUT ---
export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

// --- ADMIN CONFIG ---
export const fetchEmpresasParaAdmin = async () => {
  const response = await fetch(`${BASE_URL}/api/admin/empresas-config`, {
    headers: { ...getAuthHeaders() },
  });
  return handleResponse(response);
};

export const saveEmpresaConfig = async (configData) => {
  const response = await fetch(`${BASE_URL}/api/admin/empresas-config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(configData),
  });
  return handleResponse(response);
};

export const createUserByOwner = async (userData) => {
  const response = await fetch(`${BASE_URL}/api/admin/usuarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(userData),
  });
  return handleResponse(response);
};

// --- REGISTRO INICIAL (EMPRESA + ADMIN) ---
export const createInitialUserAndCompany = async (registrationData) => {
  // registrationData deve conter: empresa_nome, nome, email, senha, layout_tipo
  const response = await fetch(`${BASE_URL}/api/registro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() }, // Só o dono pode criar empresa
    body: JSON.stringify(registrationData),
  });
  return handleResponse(response);
};

// --- EQUIPE (admin/dono) ---
export const fetchEquipe = async () => {
  const response = await fetch(`${BASE_URL}/api/auth/equipe`, { headers: { ...getAuthHeaders() } });
  return handleResponse(response);
};

export const atualizarComissaoColaborador = async (colaboradorId, percentual) => {
  const response = await fetch(`${BASE_URL}/api/auth/colaboradores/${colaboradorId}/comissao`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ percentual_comissao: percentual }),
  });
  return handleResponse(response);
};

export const createCollaborator = async (userData) => {
  const response = await fetch(`${BASE_URL}/api/auth/usuarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(userData),
  });
  return handleResponse(response);
};

export const uploadEmpresaLogo = async (empresaId, logoFile) => {
  const formData = new FormData();
  formData.append('logo', logoFile);

  const response = await fetch(`${BASE_URL}/api/admin/empresas-config/${empresaId}/logo`, {
    method: 'POST',
    headers: { ...getAuthHeaders() }, // O browser define o Content-Type para FormData
    body: formData,
  });
  return handleResponse(response);
};

// ✅ NOVO: Função para alterar a senha do usuário logado
export const alterarMinhaSenha = async (senhaData) => {
  const response = await fetch(`${BASE_URL}/api/auth/alterar-senha`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(senhaData),
  });
  return handleResponse(response);
};

// ✅ NOVO: Função para alterar o email do usuário logado
export const alterarMeuEmail = async (emailData) => {
  const response = await fetch(`${BASE_URL}/api/auth/alterar-email`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(emailData),
  });
  return handleResponse(response);
};

// ✅ NOVO: Função para solicitar redefinição de senha
export const solicitarResetSenha = async (email) => {
  const response = await fetch(`${BASE_URL}/api/auth/esqueci-senha`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return handleResponse(response);
};

// ✅ NOVO: Função para redefinir a senha com o token
export const resetarSenha = async (token, nova_senha) => {
  const response = await fetch(`${BASE_URL}/api/auth/resetar-senha`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, nova_senha }),
  });
  return handleResponse(response);
};
