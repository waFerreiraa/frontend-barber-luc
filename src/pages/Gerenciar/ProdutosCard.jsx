import React, { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { FaEdit, FaTrash, FaCheck, FaTimes } from "react-icons/fa";
import { fetchProdutos, createProduto, updateProduto, deleteProduto } from "../../services/api";
import Card from "../../components/Card";
import "./ProdutosCard.css";

const FORM_VAZIO = { nome: "", preco: "", quantidade: "" };

const formatarReais = (valor) =>
  Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Vitrine da empresa: o administrador cadastra produtos e acerta o estoque.
const ProdutosCard = () => {
  const [produtos, setProdutos] = useState([]);
  const [novo, setNovo] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);
  const [edicao, setEdicao] = useState(FORM_VAZIO);
  const [removendoId, setRemovendoId] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setProdutos((await fetchProdutos()) || []);
    } catch (err) {
      toast.error(err.message || "Erro ao carregar a vitrine.");
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const paraEnvio = (form) => ({
    nome: form.nome.trim(),
    preco: Number(form.preco),
    quantidade: Number(form.quantidade),
  });

  const executar = async (acao, mensagemSucesso) => {
    setSalvando(true);
    try {
      await acao();
      toast.success(mensagemSucesso);
      await carregar();
      return true;
    } catch (err) {
      toast.error(err.message || "Não foi possível salvar.");
      return false;
    } finally {
      setSalvando(false);
    }
  };

  const handleCriar = async (e) => {
    e.preventDefault();
    const ok = await executar(() => createProduto(paraEnvio(novo)), "Produto cadastrado!");
    if (ok) setNovo(FORM_VAZIO);
  };

  const iniciarEdicao = (produto) => {
    setRemovendoId(null);
    setEditandoId(produto.id);
    setEdicao({ nome: produto.nome, preco: String(produto.preco), quantidade: String(produto.quantidade) });
  };

  const handleSalvarEdicao = async (e) => {
    e.preventDefault();
    const ok = await executar(() => updateProduto(editandoId, paraEnvio(edicao)), "Produto atualizado!");
    if (ok) setEditandoId(null);
  };

  const handleRemover = async (id) => {
    const ok = await executar(() => deleteProduto(id), "Produto removido da vitrine.");
    if (ok) setRemovendoId(null);
  };

  const campos = (valores, setValores, prefixo) => (
    <>
      <div className="form-group">
        <label htmlFor={`${prefixo}-nome`}>Nome do produto</label>
        <input
          id={`${prefixo}-nome`}
          type="text"
          maxLength={120}
          value={valores.nome}
          onChange={(e) => setValores({ ...valores, nome: e.target.value })}
          required
          disabled={salvando}
        />
      </div>
      <div className="produtos-linha">
        <div className="form-group">
          <label htmlFor={`${prefixo}-preco`}>Preço (R$)</label>
          <input
            id={`${prefixo}-preco`}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={valores.preco}
            onChange={(e) => setValores({ ...valores, preco: e.target.value })}
            required
            disabled={salvando}
          />
        </div>
        <div className="form-group">
          <label htmlFor={`${prefixo}-quantidade`}>Em estoque</label>
          <input
            id={`${prefixo}-quantidade`}
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={valores.quantidade}
            onChange={(e) => setValores({ ...valores, quantidade: e.target.value })}
            required
            disabled={salvando}
          />
        </div>
      </div>
    </>
  );

  return (
    <Card className="gerenciar-card produtos-card">
      <h4>Vitrine de Produtos</h4>
      <p className="produtos-ajuda">
        Cadastre o que você vende junto com os serviços. A quantidade baixa a cada venda e volta se a venda for excluída.
      </p>

      <form onSubmit={handleCriar} className="produtos-form">
        {campos(novo, setNovo, "novo-produto")}
        <button type="submit" className="button" disabled={salvando}>
          {salvando && editandoId === null ? "Salvando..." : "Adicionar produto"}
        </button>
      </form>

      {produtos.length === 0 ? (
        <p className="produtos-vazio">Nenhum produto na vitrine ainda.</p>
      ) : (
        <ul className="produtos-lista">
          {produtos.map((produto) =>
            editandoId === produto.id ? (
              <li key={produto.id} className="produtos-item produtos-item-edicao">
                <form onSubmit={handleSalvarEdicao}>
                  {campos(edicao, setEdicao, `produto-${produto.id}`)}
                  <div className="produtos-acoes">
                    <button type="submit" className="button" disabled={salvando}>
                      <FaCheck aria-hidden="true" /> Salvar
                    </button>
                    <button type="button" className="produtos-botao-claro" onClick={() => setEditandoId(null)} disabled={salvando}>
                      <FaTimes aria-hidden="true" /> Cancelar
                    </button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={produto.id} className="produtos-item">
                <div className="produtos-detalhes">
                  <span className="produtos-nome">{produto.nome}</span>
                  <span className="produtos-preco">{formatarReais(produto.preco)}</span>
                  <span className={`produtos-estoque ${produto.quantidade === 0 ? "zerado" : ""}`}>
                    {produto.quantidade === 0 ? "Esgotado" : `${produto.quantidade} em estoque`}
                  </span>
                </div>
                {removendoId === produto.id ? (
                  <div className="produtos-acoes" role="group" aria-label={`Remover ${produto.nome}?`}>
                    <button type="button" className="produtos-botao-perigo" onClick={() => handleRemover(produto.id)} disabled={salvando}>
                      Remover
                    </button>
                    <button type="button" className="produtos-botao-claro" onClick={() => setRemovendoId(null)} disabled={salvando}>
                      Manter
                    </button>
                  </div>
                ) : (
                  <div className="produtos-acoes">
                    <button
                      type="button"
                      className="gerenciar-action-button gerenciar-edit-button"
                      aria-label={`Editar ${produto.nome}`}
                      onClick={() => iniciarEdicao(produto)}
                    >
                      <FaEdit />
                    </button>
                    <button
                      type="button"
                      className="gerenciar-action-button gerenciar-delete-button"
                      aria-label={`Remover ${produto.nome}`}
                      onClick={() => setRemovendoId(produto.id)}
                    >
                      <FaTrash />
                    </button>
                  </div>
                )}
              </li>
            )
          )}
        </ul>
      )}
    </Card>
  );
};

export default ProdutosCard;
