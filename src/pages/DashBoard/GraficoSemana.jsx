import React, { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatarMoeda } from "../../utils/comissao";
import { lerDataVenda } from "../../utils/dataVenda";

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const chaveDoDia = (data) => `${data.getFullYear()}-${data.getMonth()}-${data.getDate()}`;

// Faturamento de cada um dos últimos 7 dias (hoje é o último), no fuso do aparelho.
export const montarSerieSemana = (vendas, referencia = new Date()) => {
  const dias = Array.from({ length: 7 }, (_, i) => {
    const dia = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate() - (6 - i));
    return { chave: chaveDoDia(dia), rotulo: i === 6 ? "hoje" : DIAS_SEMANA[dia.getDay()], total: 0 };
  });
  const porChave = new Map(dias.map((dia) => [dia.chave, dia]));
  vendas.forEach((venda) => {
    const dia = porChave.get(chaveDoDia(lerDataVenda(venda.data_venda)));
    if (dia) dia.total += Number(venda.valor_total || 0);
  });
  return dias;
};

// Cores vêm das variáveis do tema, para o gráfico acompanhar o visual de barbearia ou de salão.
const lerCor = (nome, reserva) =>
  getComputedStyle(document.body).getPropertyValue(nome).trim() || reserva;

const GraficoSemana = ({ vendas }) => {
  const dados = useMemo(() => montarSerieSemana(vendas), [vendas]);
  const cores = useMemo(
    () => ({
      barra: lerCor("--cor-primaria", "#c9a66b"),
      texto: lerCor("--text-color", "#ddd"),
      grade: lerCor("--border-color", "#444"),
      fundo: lerCor("--surface-color", "#242424"),
    }),
    []
  );

  return (
    <div className="resumo-grafico" role="img" aria-label="Faturamento dos últimos 7 dias">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={cores.grade} strokeDasharray="3 3" />
          <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tick={{ fill: cores.texto, fontSize: 12 }} />
          <YAxis
            width={44}
            tickLine={false}
            axisLine={false}
            tick={{ fill: cores.texto, fontSize: 12 }}
            tickFormatter={(valor) => (valor >= 1000 ? `${valor / 1000}k` : valor)}
          />
          <Tooltip
            cursor={{ fill: "rgba(128,128,128,0.12)" }}
            formatter={(valor) => [formatarMoeda(valor), "Faturado"]}
            contentStyle={{ background: cores.fundo, border: `1px solid ${cores.grade}`, borderRadius: 12, color: cores.texto }}
            labelStyle={{ color: cores.texto }}
          />
          <Bar dataKey="total" fill={cores.barra} radius={[6, 6, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default GraficoSemana;
