// A API guarda a data da venda já na hora de Brasília (a parte "Z" do texto é só a etiqueta do banco).
// Por isso a data NÃO pode passar por conversão de fuso: lemos a hora exatamente como foi gravada,
// e ela aparece igual em qualquer aparelho e em qualquer fuso.
const TEM_FUSO = /(Z|[+-]\d{2}:?\d{2})$/i;

export const lerDataVenda = (valor) => {
  if (valor instanceof Date) return valor;
  const texto = String(valor ?? "");
  const data = new Date(texto);
  if (Number.isNaN(data.getTime()) || !TEM_FUSO.test(texto)) return data;
  return new Date(
    data.getUTCFullYear(),
    data.getUTCMonth(),
    data.getUTCDate(),
    data.getUTCHours(),
    data.getUTCMinutes(),
    data.getUTCSeconds()
  );
};
