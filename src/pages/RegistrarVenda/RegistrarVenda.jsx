// src/pages/RegistrarVenda.jsx

import Logo from "../../assets/penteado.png";
import Cabelo from "../../assets/mulher.png";
import Lucao from "../../assets/LucaoLogo.png";
import React, { useState, useEffect, useContext, useMemo } from "react";
import {
  createCliente,
  fetchTiposServicos,
  fetchProdutos,
  createVenda,
} from "../../services/api";
import { toast } from 'react-toastify';
import { FaPlus, FaMinus, FaTimes, FaCut, FaShoppingBag } from "react-icons/fa";
import "./RegistrarVenda.css";
import { ThemeContext } from "../../contexts/ThemeContext";

const FORMAS_PAGAMENTO = [
  { valor: "Pix", rotulo: "Pix" },
  { valor: "Dinheiro", rotulo: "Dinheiro" },
  { valor: "Credito", rotulo: "Crédito" },
  { valor: "Debito", rotulo: "Débito" },
];

const formatarReais = (valor) =>
  Number(valor || 0).toLocaleString("pt-br", { style: "currency", currency: "BRL" });

const RegistrarVenda = ({ usuario }) => {
  const { tema } = useContext(ThemeContext);
  const isSalao = tema === 'salao';
  const emojiLateral = isSalao ? '💅' : '💈';

  const [servicos, setServicos] = useState([]);
  const [nomeCliente, setNomeCliente] = useState("");
  const [itens, setItens] = useState([]);
  // Vitrine: produtos com estoque e o que já foi separado para esta venda ({ [produtoId]: quantidade })
  const [produtos, setProdutos] = useState([]);
  const [carrinho, setCarrinho] = useState({});
  const [abaAtiva, setAbaAtiva] = useState("cortes");
  const [formaPagamento, setFormaPagamento] = useState(""); // Novo estado para a forma de pagamento
  const [loading, setLoading] = useState(false);

  // Só os serviços são carregados; o cliente é apenas o nome digitado.
  const loadData = async () => {
    try {
      setServicos(await fetchTiposServicos());
    } catch (err) {
      toast.error(err.message);
    }
  };

  // A vitrine é opcional: se falhar (ou não houver produtos), o registro de serviços segue normal.
  const carregarProdutos = async () => {
    try {
      setProdutos((await fetchProdutos()) || []);
    } catch {
      setProdutos([]);
    }
  };

  useEffect(() => {
    loadData();
    carregarProdutos();
  }, []);

  // Produtos separados para esta venda, já com nome, preço e quantidade
  const itensProdutos = useMemo(
    () =>
      produtos
        .filter((produto) => carrinho[produto.id] > 0)
        .map((produto) => ({ ...produto, quantidadeVendida: carrinho[produto.id] })),
    [produtos, carrinho]
  );

  const totalEmCentavos = useMemo(() => {
    const servicosEmCentavos = itens.reduce((acc, item) => acc + item.valor_em_centavos, 0);
    const produtosEmCentavos = itensProdutos.reduce(
      (acc, produto) => acc + Math.round(Number(produto.preco) * 100) * produto.quantidadeVendida,
      0
    );
    return servicosEmCentavos + produtosEmCentavos;
  }, [itens, itensProdutos]);

  const totalDeItens =
    itens.length + itensProdutos.reduce((acc, produto) => acc + produto.quantidadeVendida, 0);

  // Quantas vezes cada serviço já foi adicionado (mostrado como "2×" no próprio serviço)
  const quantidadePorServico = useMemo(() => {
    const contagem = {};
    itens.forEach((item) => {
      contagem[item.servico_id] = (contagem[item.servico_id] || 0) + 1;
    });
    return contagem;
  }, [itens]);

  const handleAddServico = (servico) => {
    const valorEmReais = parseFloat(servico.valor_padrao);
    const valorEmCentavos = Math.round(valorEmReais * 100);

    setItens([
      ...itens,
      {
        servico_id: servico.id,
        nome: servico.nome,
        valor_em_centavos: valorEmCentavos,
      },
    ]);
  };

  const handleAddProduto = (produto) => {
    const jaSeparados = carrinho[produto.id] || 0;
    if (jaSeparados >= produto.quantidade) return; // sem estoque sobrando
    setCarrinho({ ...carrinho, [produto.id]: jaSeparados + 1 });
  };

  const handleRemoveProduto = (produtoId) => {
    setCarrinho((atual) => {
      const novo = { ...atual };
      if ((novo[produtoId] || 0) <= 1) delete novo[produtoId];
      else novo[produtoId] -= 1;
      return novo;
    });
  };

  const handleRemoveServico = (index) => {
    const novaLista = [...itens];
    novaLista.splice(index, 1);
    setItens(novaLista);
  };

  // O servidor reaproveita o cliente se já existir um com esse nome; senão, cadastra.
  const getOrCreateCliente = async () => {
    const nomeLimpo = nomeCliente.trim();
    if (!nomeLimpo) throw new Error("O nome do cliente não pode estar vazio.");
    return createCliente({ nome: nomeLimpo, telefone: "" });
  };

  const handleSubmit = async () => {
    // Evita cliques múltiplos
    if (loading) return; // 👈 Bloqueia novas execuções

    setLoading(true);
    // Remove formaPagamento da validação obrigatória
    if (!nomeCliente || totalDeItens === 0) {
      toast.warn("Digite o nome do cliente e adicione pelo menos um item.");
      setLoading(false);
      return;
    }

    try {
      const cliente = await getOrCreateCliente();
      const valorTotalEmReais = totalEmCentavos / 100;

      const vendaData = {
        cliente_id: cliente.id,
        valor_total: valorTotalEmReais,
        itens: itens.map((item) => ({
          servico_id: item.servico_id,
          valor_cobrado: item.valor_em_centavos / 100,
        })),
        produtos: itensProdutos.map((produto) => ({
          produto_id: produto.id,
          quantidade: produto.quantidadeVendida,
        })),
        forma_pagamento: formaPagamento, // Incluindo a forma de pagamento
      };

      await createVenda(vendaData);

      toast.success(`Venda para "${cliente.nome}" registrada com sucesso!`);
      setNomeCliente("");
      setItens([]);
      setCarrinho({});
      setFormaPagamento(""); // Limpa a forma de pagamento após o sucesso
      carregarProdutos(); // O estoque mudou
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Erro ao registrar a venda.");
      carregarProdutos(); // Pode ter faltado estoque: mostra os números atuais
    } finally {
      setLoading(false);
    }
  };

  const renderCortes = () => (
    <>
      <section className="rv-client-section">
        <h3>Cliente</h3>
        <input
          type="text"
          className="rv-client-input"
          value={nomeCliente}
          onChange={(e) => setNomeCliente(e.target.value)}
          placeholder="Nome do Cliente"
          autoComplete="off"
          enterKeyHint="next"
          required
        />
      </section>

      <section className="rv-services-section">
        <h3>Corte Requisitado</h3>
        <div className="rv-services-list rv-services-rolagem" tabIndex={0} aria-label="Lista de serviços">
          {servicos.map((servico) => {
            const quantidade = quantidadePorServico[servico.id] || 0;
            return (
            <div
              key={servico.id}
              className="rv-service-item"
              role="button"
              tabIndex={0}
              onClick={() => handleAddServico(servico)} // Clicar no item adiciona o serviço
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleAddServico(servico);
                }
              }}
            >
              <span className="rv-service-name">
                {servico.nome}
                {quantidade > 0 && <span className="rv-service-qtd">{quantidade}×</span>}
              </span>
              <div className="rv-service-right">
                <span className="rv-service-price">
                  {parseFloat(servico.valor_padrao).toLocaleString("pt-br", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </span>
                <div className="rv-add-button">
                  <FaPlus />
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </section>
    </>
  );

  const renderVitrine = () => (
    <>
      {produtos.length === 0 ? (
        <section className="rv-services-section rv-vitrine-section">
          <h3>Vitrine</h3>
          <p className="rv-vitrine-vazia">
            Nenhum produto na vitrine ainda. O dono cadastra os produtos em Cadastros.
          </p>
        </section>
      ) : (
        <section className="rv-services-section rv-vitrine-section">
          <h3>Vitrine</h3>
          <div className="rv-services-list rv-services-rolagem" tabIndex={0} aria-label="Produtos da vitrine">
            {produtos.map((produto) => {
              const separados = carrinho[produto.id] || 0;
              const restantes = produto.quantidade - separados;
              const esgotado = restantes <= 0;
              const legenda =
                produto.quantidade <= 0
                  ? "Esgotado"
                  : esgotado
                    ? "Todas as unidades já foram adicionadas"
                    : `Restam ${restantes}`;
              return (
                <div
                  key={produto.id}
                  className={`rv-service-item rv-produto-item ${esgotado ? "esgotado" : ""}`}
                  role="button"
                  tabIndex={esgotado ? -1 : 0}
                  aria-disabled={esgotado}
                  onClick={() => handleAddProduto(produto)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleAddProduto(produto);
                    }
                  }}
                >
                  <span className="rv-service-name">
                    {produto.nome}
                    {separados > 0 && <span className="rv-service-qtd">{separados}×</span>}
                    <span className="rv-produto-estoque">{legenda}</span>
                  </span>
                  <div className="rv-service-right">
                    <span className="rv-service-price">{formatarReais(produto.preco)}</span>
                    <div className="rv-add-button">
                      <FaPlus />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );

  // Parte comum às duas abas: itens escolhidos, pagamento e finalizar
  const renderResumo = () => (
    <>
      {/* Lista de itens adicionados (serviços e produtos) */}
      <section className="rv-itens-adicionados">
        <h3>Itens Adicionados</h3>
        {totalDeItens === 0 && <p>Nenhum item adicionado.</p>}
        <ul className="rv-itens-lista">
          {itens.map((item, index) => (
            <li key={index} className="rv-item-adicionado">
              <div className="rv-item-details">
                <span className="rv-item-nome">{item.nome}</span>
                <span className="rv-item-valor">
                  {(item.valor_em_centavos / 100).toLocaleString("pt-br", { style: "currency", currency: "BRL" })}
                </span>
              </div>
              <button
                type="button"
                className="rv-remove-button"
                aria-label={`Remover ${item.nome}`}
                onClick={() => handleRemoveServico(index)}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </li>
          ))}
          {itensProdutos.map((produto) => (
            <li key={`produto-${produto.id}`} className="rv-item-adicionado">
              <div className="rv-item-details">
                <span className="rv-item-nome">
                  {produto.nome}
                  <span className="rv-item-quantidade"> · {produto.quantidadeVendida}×</span>
                </span>
                <span className="rv-item-valor">
                  {formatarReais(Number(produto.preco) * produto.quantidadeVendida)}
                </span>
              </div>
              <button
                type="button"
                className="rv-remove-button"
                aria-label={`Remover uma unidade de ${produto.nome}`}
                onClick={() => handleRemoveProduto(produto.id)}
              >
                {produto.quantidadeVendida > 1 ? <FaMinus aria-hidden="true" /> : <FaTimes aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Campo para a Forma de Pagamento */}
      <section className="rv-payment-method-section">
        <h3>Forma de Pagamento</h3>
        <div className="rv-pagamento-opcoes" role="group" aria-label="Forma de pagamento">
          {FORMAS_PAGAMENTO.map(({ valor, rotulo }) => (
            <button
              key={valor}
              type="button"
              className={`rv-pagamento-opcao ${formaPagamento === valor ? "active" : ""}`}
              aria-pressed={formaPagamento === valor}
              onClick={() => setFormaPagamento(formaPagamento === valor ? "" : valor)}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </section>
      <div className="rv-finalizar-bar">
        <div className="rv-finalizar-resumo" aria-live="polite">
          <span>{totalDeItens} {totalDeItens === 1 ? "item" : "itens"}</span>
          <strong>{formatarReais(totalEmCentavos / 100)}</strong>
        </div>
        <button
          className="rv-submit-button"
          onClick={handleSubmit}
          disabled={loading || !nomeCliente || totalDeItens === 0} // Remove !formaPagamento do disabled
        >
          {loading ? <span className="spinner"></span> : "Finalizar venda"}
        </button>
      </div>
    </>
  );

  const headerLogo = isSalao ? Cabelo : Logo;
  // A logo enviada pela empresa tem prioridade; sem ela, mantém a imagem padrão do tema
  const logoEmpresa = usuario?.configuracoes?.logo_url;

  return (
    <div className="rv-container venda-pagina">
      <header className="rv-header">
        <div className="rv-header-text">
          {usuario?.configuracoes?.nome_exibicao || (isSalao ? "Salão de Beleza" : "Barbearia Lucão")}
          {/* Frase de apoio: só aparece no computador */}
          <span className="rv-header-sub">Registrar venda · escolha o que o cliente levou</span>
        </div>
        <div className="rv-header-logo">
          {logoEmpresa ? (
            <img className="rv-header-logo-empresa" src={logoEmpresa} alt="Logo da empresa" />
          ) : (
            <img src={headerLogo} alt={isSalao ? "Logo fixa do salão" : "Logo fixa da barbearia"} />
          )}
        </div>
      </header>

      <main className="rv-main-card">

        <div className="rv-corpo">
        <div className="rv-coluna-escolha">
        {/* Navegação por abas */}
        <div className="rv-tabs" role="tablist" aria-label="O que o cliente levou">
          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === "cortes"}
            className={`rv-tab-item ${abaAtiva === "cortes" ? "active" : ""}`}
            onClick={() => setAbaAtiva("cortes")}
          >
            <FaCut aria-hidden="true" />
            <span>Cortes</span>
            {itens.length > 0 && <span className="rv-tab-contagem">{itens.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === "vitrine"}
            className={`rv-tab-item ${abaAtiva === "vitrine" ? "active" : ""}`}
            onClick={() => setAbaAtiva("vitrine")}
          >
            <FaShoppingBag aria-hidden="true" />
            <span>Vitrine</span>
            {itensProdutos.length > 0 && (
              <span className="rv-tab-contagem">
                {itensProdutos.reduce((soma, produto) => soma + produto.quantidadeVendida, 0)}
              </span>
            )}
          </button>
        </div>

        {/* Conteúdo baseado na aba ativa */}
        {abaAtiva === "cortes" ? renderCortes() : renderVitrine()}
        </div>

        <div className="rv-coluna-resumo">
          {renderResumo()}
        </div>
        </div>

      </main>
    </div>
  );
};

export default RegistrarVenda;
