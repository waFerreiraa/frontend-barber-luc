import React, { useState, useEffect, useContext, useMemo, lazy, Suspense } from "react";
import { toast } from "react-toastify";
import { FaCalendarDay, FaCalendarAlt, FaHandHoldingUsd, FaChartLine, FaReceipt } from "react-icons/fa";
import Logo from "../../assets/penteado.png";
import Cabelo from "../../assets/mulher.png";
import { ThemeContext } from "../../contexts/ThemeContext";
import "./Dashboard.css";
import { fetchSumario, fetchHistorico, gerarRelatorioGanhos } from "../../services/api";
import { filtrarPorPeriodo } from "../../utils/periodo";
import { somarDivisao } from "../../utils/comissao";

// O gráfico (biblioteca recharts) só é baixado quando o Dashboard abre.
const GraficoSemana = lazy(() => import("./GraficoSemana.jsx"));

const FORMAS_PAGAMENTO = [
  { id: "pix", rotulo: "Pix" },
  { id: "dinheiro", rotulo: "Dinheiro" },
  { id: "credito", rotulo: "Crédito" },
  { id: "debito", rotulo: "Débito" },
];

const formatCurrency = (value) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number(value) || 0
  );

const NOMES_MESES = Array.from({ length: 12 }, (_, i) => {
  const nome = new Date(2000, i, 1).toLocaleDateString("pt-BR", { month: "long" });
  return nome.charAt(0).toUpperCase() + nome.slice(1);
});

const Dashboard = ({ token, usuario }) => {
  const { tema } = useContext(ThemeContext);
  const [sumario, setSumario] = useState({ faturamentoDia: 0, faturamentoMes: 0 });
  // Ganho do próprio colaborador (parte dele em cada venda); null = sem porcentagem definida
  const [ganho, setGanho] = useState(null);
  // Vendas visíveis para este usuário: alimentam o gráfico e a divisão por forma de pagamento.
  const [vendas, setVendas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mesSelecionado, setMesSelecionado] = useState(new Date().getMonth() + 1);
  const [anoSelecionado, setAnoSelecionado] = useState(new Date().getFullYear());
  const [gerandoPdf, setGerandoPdf] = useState(false);
  // Dono e admin escolhem entre o relatório geral e só as vendas deles; colaborador sempre vê só as dele.
  const podeEscolherEscopo = usuario?.tipo_usuario !== "colaborador";
  const [escopoPdf, setEscopoPdf] = useState("geral");

  useEffect(() => {
    const getDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const dataSumario = await fetchSumario();
        setSumario({
          faturamentoDia: dataSumario.faturamento_dia,
          faturamentoMes: dataSumario.faturamento_mes,
        });

        // O histórico do colaborador traz só as vendas dele; o do dono e do admin, as da empresa toda.
        // Se ele falhar, o resumo continua aparecendo, só sem o gráfico.
        let historico = [];
        try {
          historico = (await fetchHistorico()) || [];
          setVendas(historico);
        } catch {
          setVendas([]);
        }

        // O colaborador vê quanto ficou para ele.
        if (usuario.tipo_usuario === "colaborador") {
          const vendas = historico;
          const dia = somarDivisao(filtrarPorPeriodo(vendas, "dia"));
          const mes = somarDivisao(filtrarPorPeriodo(vendas, "mes"));
          const percentual = vendas.find(
            (v) => v.percentual_comissao !== null && v.percentual_comissao !== undefined
          )?.percentual_comissao;
          setGanho(
            percentual === undefined
              ? null
              : { dia: dia.colaborador, mes: mes.colaborador, percentual: Number(percentual) }
          );
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    getDashboardData();
  }, [token, usuario]);

  const baixarRelatorio = async () => {
    setGerandoPdf(true);
    try {
      await gerarRelatorioGanhos(mesSelecionado, anoSelecionado, podeEscolherEscopo ? escopoPdf : "meu");
    } catch (err) {
      toast.error(err.message || "Não foi possível gerar o relatório.");
    } finally {
      setGerandoPdf(false);
    }
  };

  const pagamentosDoMes = useMemo(() => {
    const doMes = filtrarPorPeriodo(vendas, "mes");
    const total = doMes.reduce((soma, v) => soma + Number(v.valor_total || 0), 0);
    return FORMAS_PAGAMENTO.map(({ id, rotulo }) => {
      const valor = doMes
        .filter((v) => (v.forma_pagamento || "").toLowerCase() === id)
        .reduce((soma, v) => soma + Number(v.valor_total || 0), 0);
      return { id, rotulo, valor, parte: total > 0 ? (valor / total) * 100 : 0 };
    }).filter((forma) => forma.valor > 0);
  }, [vendas]);

  const vendasNoMes = useMemo(() => filtrarPorPeriodo(vendas, "mes").length, [vendas]);

  const hoje = new Date();
  const dataTexto = hoje.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const dataPorExtenso = dataTexto.charAt(0).toUpperCase() + dataTexto.slice(1);
  const mediaDiaria = sumario.faturamentoMes / hoje.getDate();
  const nomeEmpresa =
    usuario?.configuracoes?.nome_exibicao || (tema === "salao" ? "Salão" : "Barbearia");

  return (
    <div className="resumo">
      <header className="resumo-topo">
        <div className="resumo-titulo">
          <h1>{nomeEmpresa}</h1>
          <p>Resumo · {dataPorExtenso}</p>
        </div>
        <img
          className="resumo-logo"
          src={usuario?.configuracoes?.logo_url || (tema === "salao" ? Cabelo : Logo)}
          alt=""
        />
      </header>

      {loading ? (
        <div className="resumo-grade" role="status" aria-label="Carregando">
          <div className="resumo-card resumo-esqueleto" />
          <div className="resumo-card resumo-esqueleto" />
        </div>
      ) : error ? (
        <p className="resumo-erro" role="alert">{error}</p>
      ) : (
        <>
          {ganho && (
            <section className="resumo-grade" aria-label="Seu ganho">
              <article className="resumo-card resumo-card-destaque">
                <div className="resumo-card-topo">
                  <span className="resumo-icone"><FaHandHoldingUsd aria-hidden="true" /></span>
                  <h2>Seu ganho hoje</h2>
                </div>
                <p className="resumo-valor">{formatCurrency(ganho.dia)}</p>
                <p className="resumo-nota">{ganho.percentual}% de cada venda sua</p>
              </article>
              <article className="resumo-card resumo-card-destaque">
                <div className="resumo-card-topo">
                  <span className="resumo-icone"><FaHandHoldingUsd aria-hidden="true" /></span>
                  <h2>Seu ganho no mês</h2>
                </div>
                <p className="resumo-valor">{formatCurrency(ganho.mes)}</p>
                <p className="resumo-nota">{ganho.percentual}% de cada venda sua</p>
              </article>
            </section>
          )}

          <section className="resumo-grade" aria-label="Faturamento">
            <article className="resumo-card">
              <div className="resumo-card-topo">
                <span className="resumo-icone"><FaCalendarDay aria-hidden="true" /></span>
                <h2>{ganho ? "Vendido hoje" : "Faturamento do dia"}</h2>
              </div>
              <p className="resumo-valor">{formatCurrency(sumario.faturamentoDia)}</p>
            </article>
            <article className="resumo-card">
              <div className="resumo-card-topo">
                <span className="resumo-icone"><FaCalendarAlt aria-hidden="true" /></span>
                <h2>{ganho ? "Vendido no mês" : "Faturamento do mês"}</h2>
              </div>
              <p className="resumo-valor">{formatCurrency(sumario.faturamentoMes)}</p>
              <p className="resumo-nota resumo-nota-celular">Média de {formatCurrency(mediaDiaria)} por dia</p>
            </article>
            {/* Só aparecem no computador: o celular continua com os dois cartões e a média dentro do mês */}
            <article className="resumo-card resumo-extra">
              <div className="resumo-card-topo">
                <span className="resumo-icone"><FaChartLine aria-hidden="true" /></span>
                <h2>Média por dia</h2>
              </div>
              <p className="resumo-valor">{formatCurrency(mediaDiaria)}</p>
            </article>
            <article className="resumo-card resumo-extra">
              <div className="resumo-card-topo">
                <span className="resumo-icone"><FaReceipt aria-hidden="true" /></span>
                <h2>Vendas no mês</h2>
              </div>
              <p className="resumo-valor">{vendasNoMes}</p>
            </article>
          </section>

          {vendas.length > 0 && (
            <section className="resumo-grade resumo-grade-graficos" aria-label="Vendas">
              <article className="resumo-card">
                <div className="resumo-card-topo">
                  <h2>Últimos 7 dias</h2>
                </div>
                <Suspense fallback={<div className="resumo-grafico-vazio" role="status" aria-label="Carregando gráfico" />}>
                  <GraficoSemana vendas={vendas} />
                </Suspense>
              </article>
              <article className="resumo-card">
                <div className="resumo-card-topo">
                  <h2>Forma de pagamento no mês</h2>
                </div>
                {pagamentosDoMes.length === 0 ? (
                  <p className="resumo-nota">Sem vendas neste mês.</p>
                ) : (
                  <ul className="resumo-pagamentos">
                    {pagamentosDoMes.map((forma) => (
                      <li key={forma.id}>
                        <div className="resumo-pagamento-linha">
                          <span>{forma.rotulo}</span>
                          <strong>{formatCurrency(forma.valor)}</strong>
                        </div>
                        <div className="resumo-pagamento-barra" aria-hidden="true">
                          <span style={{ width: `${forma.parte}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </section>
          )}

          <section className="resumo-card resumo-relatorio-card" aria-label="Relatório">
            <h2>Relatório mensal</h2>
            {!podeEscolherEscopo && (
              <p className="resumo-relatorio-nota">O PDF traz só as suas vendas do mês.</p>
            )}
            <div className="resumo-relatorio">
              <label>
                <span>Mês</span>
                <select
                  value={mesSelecionado}
                  onChange={(e) => setMesSelecionado(Number(e.target.value))}
                >
                  {NOMES_MESES.map((nome, i) => (
                    <option key={nome} value={i + 1}>{nome}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Ano</span>
                <select
                  value={anoSelecionado}
                  onChange={(e) => setAnoSelecionado(Number(e.target.value))}
                >
                  {Array.from({ length: 5 }, (_, i) => hoje.getFullYear() - i).map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </label>
              {podeEscolherEscopo && (
                <label className="resumo-relatorio-escopo">
                  <span>Vendas</span>
                  <select value={escopoPdf} onChange={(e) => setEscopoPdf(e.target.value)}>
                    <option value="geral">Geral da empresa</option>
                    <option value="meu">Só as minhas</option>
                  </select>
                </label>
              )}
              <button
                type="button"
                className="resumo-baixar"
                onClick={baixarRelatorio}
                disabled={gerandoPdf}
              >
                {gerandoPdf ? "Gerando..." : "Baixar PDF"}
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Dashboard;
