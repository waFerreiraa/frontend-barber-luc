import React, { useState, useEffect, useMemo, useContext, useRef } from "react";
import { fetchHistorico, excluirVendaCliente } from "../../services/api";
import { toast } from 'react-toastify';
import { FaTrash, FaCreditCard, FaMoneyBillWave, FaQrcode, FaUser, FaRegClock, FaReceipt, FaTimes, FaChevronDown } from 'react-icons/fa';
import Logo from "../../assets/penteado.png";
import Cabelo from "../../assets/mulher.png";
import "../RegistrarVenda/RegistrarVenda.css";
import "./Historico.css";
import { ThemeContext } from "../../contexts/ThemeContext";
import { lerDataVenda } from "../../utils/dataVenda";
import { PERIODOS, filtrarPorPeriodo, descreverIntervalo } from "../../utils/periodo";
import { formatarMoeda } from "../../utils/comissao";

const Historico = ({ usuario }) => {
  const { tema } = useContext(ThemeContext);
  const isSalao = tema === 'salao';

  const [vendas, setVendas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedDate, setExpandedDate] = useState(null);
  const [vendaParaExcluir, setVendaParaExcluir] = useState(null); // venda selecionada para exclusão
  const [modalAberto, setModalAberto] = useState(false);
  const [vendaDoRecibo, setVendaDoRecibo] = useState(null); // venda aberta no recibo
  const fecharReciboRef = useRef(null);
  const [filtroPeriodo, setFiltroPeriodo] = useState('mes'); // 'dia', 'semana', 'mes'

  useEffect(() => {
    const getHistorico = async () => {
      try {
        const data = await fetchHistorico();
        setVendas(data || []);
      } catch (err) {
        toast.error(err.message || "Erro ao carregar histórico.");
      } finally {
        setLoading(false);
      }
    };
    getHistorico();
  }, []);

  // Fecha o recibo com Esc e leva o foco para o botão de fechar ao abrir
  useEffect(() => {
    if (!vendaDoRecibo) return undefined;
    fecharReciboRef.current?.focus();
    const aoTeclar = (e) => {
      if (e.key === "Escape") setVendaDoRecibo(null);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [vendaDoRecibo]);

  const toggleDateDetails = (date) => {
    setExpandedDate(expandedDate === date ? null : date);
  };

  const formatCurrency = (value) => {
    return Number(value).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const formatHora = (data) => {
    return lerDataVenda(data).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDataHora = (data) =>
    lerDataVenda(data).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // Helper para ícone e texto do método de pagamento
  const getPaymentMethodInfo = (paymentMethod) => {
    if (!paymentMethod) return null;
    const method = paymentMethod.toLowerCase();
    if (method === 'pix') return { icon: <FaQrcode />, text: 'Pix' };
    if (method === 'dinheiro') return { icon: <FaMoneyBillWave />, text: 'Dinheiro' };
    if (method === 'credito') return { icon: <FaCreditCard />, text: 'Crédito' };
    if (method === 'debito') return { icon: <FaCreditCard />, text: 'Débito' };
    return { icon: null, text: paymentMethod };
  };


  // Função para abrir modal
  const abrirModalExclusao = (venda) => {
    setVendaParaExcluir(venda);
    setModalAberto(true);
  };

  // Confirma exclusão
  const confirmarExclusao = async () => {
    try {
      await excluirVendaCliente(vendaParaExcluir.id);
      setVendas(vendas.filter((v) => v.id !== vendaParaExcluir.id));
      toast.success("Venda excluída com sucesso!");
      setModalAberto(false);
      setVendaParaExcluir(null);
    } catch (err) {
      toast.error(err.message || "Erro ao excluir venda.");
    }
  };

  // Cancela exclusão
  const cancelarExclusao = () => {
    setModalAberto(false);
    setVendaParaExcluir(null);
  };

  // Filtra as vendas com base no período selecionado
  const vendasFiltradas = useMemo(
    () => filtrarPorPeriodo(vendas, filtroPeriodo),
    [vendas, filtroPeriodo]
  );

  const totalPeriodo = useMemo(
    () => vendasFiltradas.reduce((soma, v) => soma + Number(v.valor_total || 0), 0),
    [vendasFiltradas]
  );

  // Agrupa as vendas filtradas por dia
  const vendasPorDia = vendasFiltradas.reduce((acc, venda) => {
    const dataStr = lerDataVenda(venda.data_venda).toLocaleDateString("pt-BR");
    if (!acc[dataStr]) acc[dataStr] = [];
    acc[dataStr].push(venda);
    return acc;
  }, {});

  // No computador há espaço de sobra: o dia mais recente já abre mostrando as vendas.
  const primeiroDia = Object.keys(vendasPorDia)[0];
  useEffect(() => {
    if (loading || !primeiroDia) return;
    if (!window.matchMedia?.("(min-width: 1100px)").matches) return;
    setExpandedDate((atual) => atual ?? primeiroDia);
  }, [loading, primeiroDia]);

  const headerLogo = isSalao ? Cabelo : Logo;

  return (
    <div className="rv-container historico-pagina"> {/* Mantém o container principal do RegistrarVenda */}
      <header className="rv-header" role="banner"> {/* Usa o header do RegistrarVenda */}
        <div className="rv-header-text"> {/* Usa o texto do header do RegistrarVenda */}
          {usuario?.configuracoes?.nome_exibicao || (isSalao ? "Salão de Beleza" : "Barbearia Lucão")}
          {/* Frase de apoio: só aparece no computador */}
          <span className="rv-header-sub">Histórico de vendas · {descreverIntervalo(filtroPeriodo)}</span>
        </div>
        <div className="rv-header-logo">
          {usuario?.configuracoes?.logo_url ? (
            <img className="rv-header-logo-empresa" src={usuario.configuracoes.logo_url} alt="" aria-hidden="true" />
          ) : (
            <img src={headerLogo} alt="" aria-hidden="true" />
          )}
        </div>
      </header>

      <main className="rv-main-card" role="main"> {/* Usa o main card do RegistrarVenda */}
        <h2 className="historico-titulo" style={{ textAlign: 'center' }}>Histórico de Vendas</h2>

        {loading && (
          <div className="historico-skeleton" role="status" aria-label="Carregando histórico">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="historico-skeleton-item" />
            ))}
          </div>
        )}

        <div className="historico-barra">
        <div className="historico-filtros" role="group" aria-label="Período">
          {PERIODOS.map((periodo) => (
            <button
              key={periodo.id}
              type="button"
              className={`historico-filtro-button ${filtroPeriodo === periodo.id ? 'active' : ''}`}
              aria-pressed={filtroPeriodo === periodo.id}
              onClick={() => setFiltroPeriodo(periodo.id)}
            >
              {periodo.rotulo}
            </button>
          ))}
        </div>

        {!loading && (
          <section className="historico-resumo" aria-label="Resumo do período">
            <div className="historico-resumo-principal">
              <span className="historico-resumo-rotulo">
                Faturado · {descreverIntervalo(filtroPeriodo)}
              </span>
              <strong className="historico-resumo-valor">{formatarMoeda(totalPeriodo)}</strong>
              <span className="historico-resumo-detalhe">
                {vendasFiltradas.length} {vendasFiltradas.length === 1 ? "venda" : "vendas"}
              </span>
            </div>
          </section>
        )}
        </div>

        {!loading &&
          (Object.keys(vendasPorDia).length === 0 ? (
            <p className="historico-sem-vendas">Nenhuma venda registrada para o período selecionado.</p>
          ) : (
            <ul className="historico-list">
              {Object.entries(vendasPorDia).map(([data, vendasDoDia]) => {
                const vendasPorColaborador = vendasDoDia.reduce((acc, v) => {
                  const nomeColab = v.usuario_nome || "Colaborador";
                  if (!acc[nomeColab]) acc[nomeColab] = [];
                  acc[nomeColab].push(v);
                  return acc;
                }, {});

                const totalDoDia = vendasDoDia.reduce(
                  (sum, v) => sum + Number(v.valor_total || 0),
                  0
                );

                return (
                  <li key={data} className="historico-item">
                    <div
                      className="historico-header-item"
                      role="button"
                      tabIndex={0}
                      aria-expanded={expandedDate === data}
                      onClick={() => toggleDateDetails(data)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleDateDetails(data);
                        }
                      }}
                    >
                      <div className="historico-meta">
                        <div className="historico-date">
                          <strong>{data}</strong>
                        </div>
                      </div>
                      <div className="historico-total">
                        <span className="historico-dia-contagem">
                          {vendasDoDia.length} {vendasDoDia.length === 1 ? "venda" : "vendas"}
                        </span>
                        <strong>{formatCurrency(totalDoDia)}</strong>
                        <FaChevronDown className="historico-chevron" aria-hidden="true" />
                      </div>
                    </div>

                    {expandedDate === data && (
                      <div className="historico-details">
                        <h4 className="historico-details-title">Vendas do Dia</h4>
                        <ul className="historico-items-list">
                          {Object.entries(vendasPorColaborador).map(
                            ([colab, vendasDoColab]) => {
                              const totalColab = vendasDoColab.reduce(
                                (sum, v) => sum + Number(v.valor_total || 0),
                                0
                              );
                              return (
                                <li
                                  key={colab}
                                  className="historico-item-detail"
                                >
                                  <strong className="historico-colab-linha">
                                    <FaUser aria-hidden="true" /> {colab} — {formatCurrency(totalColab)}
                                  </strong>
                                  <ul>
                                    {vendasDoColab.map((venda) => {
                                      const paymentInfo = getPaymentMethodInfo(venda.forma_pagamento);
                                      return (
                                        <li key={venda.id} className="historico-venda-individual">
                                          <div className="historico-venda-linha-superior">
                                            <span className="historico-venda-horario"><FaRegClock aria-hidden="true" /> {formatHora(venda.data_venda)}</span>
                                            <span className="historico-venda-cliente-nome">{venda.cliente_nome || "Cliente não informado"}</span>
                                          </div>
                                          <div className="historico-venda-linha-inferior">
                                            <div className="historico-venda-detalhes-pagamento">
                                              {paymentInfo && (
                                                <span className="historico-venda-pagamento">
                                                  {paymentInfo.icon}
                                                  {paymentInfo.text}
                                                </span>
                                              )}
                                              <strong className="historico-venda-valor">{formatCurrency(venda.valor_total || 0)}</strong>
                                            </div>
                                            <div className="historico-venda-acoes">
                                              <button
                                                type="button"
                                                className="historico-recibo-button"
                                                aria-label={`Ver recibo da venda de ${venda.cliente_nome || "cliente não informado"}`}
                                                title="Ver recibo"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setVendaDoRecibo(venda);
                                                }}
                                              >
                                                <FaReceipt aria-hidden="true" />
                                              </button>
                                              <button
                                                type="button"
                                                className="historico-delete-button"
                                                aria-label="Excluir venda"
                                                title="Excluir venda"
                                                onClick={(e) => {
                                                  e.stopPropagation(); // Previne que o card do dia feche
                                                  abrirModalExclusao(venda);
                                                }}
                                              >
                                                <FaTrash aria-hidden="true" />
                                              </button>
                                            </div>
                                          </div>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </li>
                              );
                            }
                          )}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ))}

        {/* Recibo da venda: o que foi feito e vendido */}
        {vendaDoRecibo && (() => {
          const linhas = vendaDoRecibo.itens || [];
          const servicos = linhas.filter((l) => l.tipo === "servico");
          const produtos = linhas.filter((l) => l.tipo === "produto");
          const pagamento = getPaymentMethodInfo(vendaDoRecibo.forma_pagamento);
          const renderLinhas = (lista) => (
            <ul className="recibo-linhas">
              {lista.map((l, i) => (
                <li key={`${l.tipo}-${i}`} className="recibo-linha">
                  <span className="recibo-linha-qtd">{l.quantidade}×</span>
                  <span className="recibo-linha-nome">{l.nome}</span>
                  <span className="recibo-linha-valor">{formatCurrency(l.valor)}</span>
                </li>
              ))}
            </ul>
          );
          return (
            <div
              className="historico-modal-overlay"
              onClick={(e) => {
                if (e.target === e.currentTarget) setVendaDoRecibo(null);
              }}
            >
              <div className="historico-modal recibo-modal" role="dialog" aria-modal="true" aria-labelledby="recibo-titulo">
                <div className="recibo-topo">
                  <h3 id="recibo-titulo">Recibo da venda</h3>
                  <button
                    type="button"
                    ref={fecharReciboRef}
                    className="recibo-fechar"
                    aria-label="Fechar recibo"
                    onClick={() => setVendaDoRecibo(null)}
                  >
                    <FaTimes aria-hidden="true" />
                  </button>
                </div>

                <dl className="recibo-cabecalho">
                  <div><dt>Cliente</dt><dd>{vendaDoRecibo.cliente_nome || "Não informado"}</dd></div>
                  <div><dt>Data</dt><dd>{formatDataHora(vendaDoRecibo.data_venda)}</dd></div>
                  <div><dt>Atendido por</dt><dd>{vendaDoRecibo.usuario_nome || "Colaborador"}</dd></div>
                  {pagamento && <div><dt>Pagamento</dt><dd>{pagamento.text}</dd></div>}
                </dl>

                {linhas.length === 0 ? (
                  <p className="recibo-vazio">
                    Esta venda não tem o detalhamento dos itens guardado.
                  </p>
                ) : (
                  <>
                    {servicos.length > 0 && (
                      <section className="recibo-secao">
                        <h4>Serviços</h4>
                        {renderLinhas(servicos)}
                      </section>
                    )}
                    {produtos.length > 0 && (
                      <section className="recibo-secao">
                        <h4>Produtos</h4>
                        {renderLinhas(produtos)}
                      </section>
                    )}
                  </>
                )}

                <div className="recibo-total">
                  <span>Total</span>
                  <strong>{formatCurrency(vendaDoRecibo.valor_total || 0)}</strong>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Modal de confirmação */}
        {modalAberto && (
          <div className="historico-modal-overlay">
            <div className="historico-modal">
              <p>Tem certeza que deseja excluir esta venda?</p>
              <div className="historico-modal-buttons">
                <button
                  className="historico-modal-confirm"
                  onClick={confirmarExclusao}
                >
                  Sim, excluir
                </button>
                <button className="historico-modal-cancel" onClick={cancelarExclusao}>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Historico;