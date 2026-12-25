import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ThemeContext } from "../../contexts/ThemeContext";
import {
    fetchTiposServicos,
    createTipoServico,
    updateTipoServico, // Importar nova função
    deleteTipoServico, // Importar nova função
    createInitialUserAndCompany,
    createCollaborator,
} from '../../services/api';
import Logo from "../../assets/penteado.png";
import Lucao from "../../assets/LucaoLogo.png";
import EditServicoModal from './EditServicoModal'; // Importar o novo modal
import DeleteConfirmationModal from './DeleteConfirmationModal'; // Importar o novo modal
import ProdutosCard from './ProdutosCard';
import Card from '../../components/Card';
import { toast } from 'react-toastify';
import { FaEdit, FaTrash, FaEye, FaEyeSlash } from 'react-icons/fa'; // Importar ícones
import { abasCadastrosDoPerfil } from './abasCadastros';
import './Gerenciar.css';

const Gerenciar = ({ usuario }) => {
    const { tema } = useContext(ThemeContext);
    const isSalao = tema === 'salao';
    const [servicos, setServicos] = useState([]);
    const [nomeServico, setNomeServico] = useState('');
    const [valorServico, setValorServico] = useState('');
    const [duracaoServico, setDuracaoServico] = useState('');

    // Estados para criação de usuário (apenas para 'dono')
    const [novoUsuario, setNovoUsuario] = useState({
        empresa_nome: '', // ✅ MUDANÇA: Nome da nova empresa
        nome: '',
        email: '',
        senha: '',
        layout_tipo: 'barbearia',
    });
    // Estado para criação de colaborador (admin/dono)
    const [novoColaborador, setNovoColaborador] = useState({
        nome: '',
        email: '',
        senha: '',
        tipo_usuario: 'colaborador',
        percentual_comissao: '',
    });

    const [isAdmin, setIsAdmin] = useState(false); // Estado para verificar se é admin
    const [loading, setLoading] = useState(false); // Estado de loading para operações
    const [showEditModal, setShowEditModal] = useState(false); // Estado para controlar a visibilidade do modal
    const [showDeleteModal, setShowDeleteModal] = useState(false); // Estado para controlar a visibilidade do modal de exclusão
    const [currentServicoToEdit, setCurrentServicoToEdit] = useState(null); // Estado para o serviço sendo editado
    const [servicoToDelete, setServicoToDelete] = useState(null); // Estado para o serviço a ser excluído
    const [showPassword, setShowPassword] = useState(false);

    // Submenu do Cadastros: cada perfil só vê as partes que pode usar
    const [searchParams, setSearchParams] = useSearchParams();
    const ehDono = usuario?.tipo_usuario === 'dono';
    const ehAdminOuDono = ehDono || usuario?.tipo_usuario === 'admin';
    const abas = abasCadastrosDoPerfil(usuario?.tipo_usuario);
    const abaPedida = searchParams.get('aba');
    const aba = abas.some((a) => a.id === abaPedida) ? abaPedida : abas[0].id;
    const trocarAba = (id) => setSearchParams({ aba: id }, { replace: true });

    const loadData = useCallback(async () => {
        try {
            const servicosData = await fetchTiposServicos();
            setServicos(servicosData);
        } catch (err) {
            toast.error(err.message);
        }
    }, []);

    useEffect(() => {
        if (usuario && (usuario.tipo_usuario === "admin" || usuario.tipo_usuario === "dono")) {
            setIsAdmin(true);
        } else {
            setIsAdmin(false);
        }

        loadData();
    }, [usuario, loadData]);

    const handleAddServico = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const servico = {
                nome: nomeServico,
                valor_padrao: valorServico,
                ...(isSalao && { duracao_minutos: Number(duracaoServico) }),
            };
            await createTipoServico(servico);
            toast.success('Serviço adicionado!');
            setNomeServico(''); setValorServico(''); setDuracaoServico('');
            loadData(); // Recarrega a lista
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Handler para o formulário de novo usuário
    const handleNewUserChange = (e) => {
        const { name, value } = e.target;
        const newValue = name === 'email' ? value.toLowerCase() : value;
        setNovoUsuario(prev => ({ ...prev, [name]: newValue }));
    };
    
    // Handler para criar o usuário
    const handleCreateUser = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // ✅ MUDANÇA: Chama a nova função da API
            await createInitialUserAndCompany(novoUsuario);
            toast.success(`Empresa "${novoUsuario.empresa_nome}" e admin "${novoUsuario.nome}" criados com sucesso!`);
            setNovoUsuario({ empresa_nome: '', nome: '', email: '', senha: '' });
        } catch (err) {
            toast.error(err.message || 'Erro ao criar usuário.');
        } finally {
            setLoading(false);
        }
    };

    // Handler para o formulário de novo colaborador
    const handleNewCollaboratorChange = (e) => {
        const { name, value } = e.target;
        const newValue = name === 'email' ? value.toLowerCase() : value;
        setNovoColaborador(prev => ({ ...prev, [name]: newValue }));
    };

    // Handler para criar o colaborador
    const handleCreateCollaborator = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const percentual = novoColaborador.percentual_comissao === ''
                ? null
                : Number(String(novoColaborador.percentual_comissao).replace(',', '.'));
            if (percentual !== null && (Number.isNaN(percentual) || percentual < 0 || percentual > 100)) {
                toast.error('A porcentagem deve estar entre 0 e 100.');
                setLoading(false);
                return;
            }
            await createCollaborator({ ...novoColaborador, percentual_comissao: percentual });
            toast.success(`Colaborador "${novoColaborador.nome}" criado com sucesso!`);
            setNovoColaborador({ nome: '', email: '', senha: '', tipo_usuario: 'colaborador', percentual_comissao: '' });
        } catch (err) {
            toast.error(err.message || 'Erro ao criar colaborador.');
        } finally {
            setLoading(false);
        }
    };

    // Função para abrir o modal de edição
    const handleOpenEditModal = (servico) => {
        if (!isAdmin) {
            toast.error("Você não tem permissão para editar serviços.");
            return;
        }
        setCurrentServicoToEdit(servico);
        setShowEditModal(true);
    };

    // Função para salvar as edições (chamada pelo modal)
    const handleSaveEditedServico = async (servicoData) => { // Aceita um objeto servicoData
        try {
            setLoading(true);
            await updateTipoServico(servicoData.id, servicoData); // Passa o objeto completo
            toast.success("Serviço atualizado com sucesso!");
            loadData(); // Recarrega a lista de serviços
        } catch (err) {
            toast.error(err.message || "Erro ao atualizar serviço.");
            console.error("Erro ao atualizar serviço:", err);
        } finally {
            setLoading(false);
            setShowEditModal(false); // Fecha o modal
            setCurrentServicoToEdit(null); // Limpa o serviço em edição
        }
    };

    // Função para cancelar a edição do modal
    const handleCancelEdit = () => {
        setShowEditModal(false);
        setCurrentServicoToEdit(null);
    };

    // Função para abrir o modal de confirmação de exclusão
    const handleOpenDeleteModal = (servico) => {
        if (!isAdmin) {
            toast.error("Você não tem permissão para excluir serviços.");
            return;
        }
        setServicoToDelete(servico);
        setShowDeleteModal(true);
    };

    // Função para confirmar a exclusão (chamada pelo modal)
    const handleConfirmDelete = async () => {
        if (!servicoToDelete) return; // Garante que há um serviço selecionado

        try {
            setLoading(true);
            await deleteTipoServico(servicoToDelete.id);
            toast.success("Serviço excluído com sucesso!");
            loadData(); // Recarrega a lista de serviços
        } catch (err) {
            toast.error(err.message || "Erro ao excluir serviço.");
            console.error("Erro ao excluir serviço:", err);
        } finally {
            setLoading(false);
            setShowDeleteModal(false); // Fecha o modal
            setServicoToDelete(null); // Limpa o serviço em exclusão
        }
    };

    // Função para cancelar a exclusão (chamada pelo modal)
    const handleCancelDelete = () => {
        setShowDeleteModal(false);
        setServicoToDelete(null);
    };

    const content = (
        <>
            {isSalao ? <h2>Cadastros</h2> : <h1>Cadastros</h1>}

            {abas.length > 1 && (
                <div className="cadastros-abas" role="tablist" aria-label="O que você quer cadastrar">
                    {abas.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={aba === item.id}
                            className={`cadastros-aba ${aba === item.id ? 'active' : ''}`}
                            onClick={() => trocarAba(item.id)}
                        >
                            {item.icone}
                            <span>{item.rotulo}</span>
                        </button>
                    ))}
                </div>
            )}

            <div className="grid-container">
                {/* Formulário de criação de usuário (apenas para 'dono') */}
                {aba === 'empresa' && ehDono && (
                    <Card className="gerenciar-card">
                        <h3>Criar Nova Empresa e Admin</h3>
                        <form onSubmit={handleCreateUser}>
                            <div className="form-group">
                                <label>Nome da Nova Empresa</label>
                                <input type="text" name="empresa_nome" value={novoUsuario.empresa_nome} onChange={handleNewUserChange} required />
                            </div>
                            <div className="form-group">
                                <label>Nome do Admin</label>
                                <input type="text" name="nome" value={novoUsuario.nome} onChange={handleNewUserChange} required />
                            </div>
                            <div className="form-group">
                                <label>Email</label>
                                <input type="email" name="email" value={novoUsuario.email} onChange={handleNewUserChange} required />
                            </div>
                            <div className="form-group">
                                <label>Senha</label>
                                <div style={{ position: 'relative' }}>
                                    <input 
                                        type={showPassword ? "text" : "password"} 
                                        name="senha" 
                                        value={novoUsuario.senha} 
                                        onChange={handleNewUserChange} 
                                        required 
                                        style={{ width: '100%', paddingRight: '40px', boxSizing: 'border-box' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#bbb', display: 'flex', alignItems: 'center' }}
                                    >
                                        {showPassword ? <FaEye size={18} /> : <FaEyeSlash size={18} />}
                                    </button>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Tipo de Empresa</label>
                                <select name="layout_tipo" value={novoUsuario.layout_tipo} onChange={handleNewUserChange} required>
                                    <option value="barbearia">Barbearia</option>
                                    <option value="salao">Salão</option>
                                </select>
                            </div>
                            <button type="submit" className="button" disabled={loading}>
                                {loading ? 'Criando...' : 'Criar Empresa e Admin'}
                            </button>
                        </form>
                    </Card>
                )}

                {/* Formulário de criação de colaborador (para 'admin' e 'dono') */}
                {aba === 'colaboradores' && ehAdminOuDono && (
                    <Card className="gerenciar-card">
                        <h3>Adicionar Novo Colaborador</h3>
                        <form onSubmit={handleCreateCollaborator}>
                            <div className="form-group">
                                <label>Nome do Colaborador</label>
                                <input type="text" name="nome" value={novoColaborador.nome} onChange={handleNewCollaboratorChange} required />
                            </div>
                            <div className="form-group">
                                <label>Email</label>
                                <input type="email" name="email" value={novoColaborador.email} onChange={handleNewCollaboratorChange} required />
                            </div>
                            <div className="form-group">
                                <label>Senha</label>
                                <div style={{ position: 'relative' }}>
                                    <input 
                                        type={showPassword ? "text" : "password"} 
                                        name="senha" 
                                        value={novoColaborador.senha} 
                                        onChange={handleNewCollaboratorChange} 
                                        required 
                                        style={{ width: '100%', paddingRight: '40px', boxSizing: 'border-box' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#bbb', display: 'flex', alignItems: 'center' }}
                                    >
                                        {showPassword ? <FaEye size={18} /> : <FaEyeSlash size={18} />}
                                    </button>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Tipo de Usuário</label>
                                <select name="tipo_usuario" value={novoColaborador.tipo_usuario} onChange={handleNewCollaboratorChange} required>
                                    <option value="colaborador">Colaborador</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label htmlFor="percentual_comissao">Porcentagem do colaborador (%)</label>
                                <input
                                    id="percentual_comissao"
                                    type="number"
                                    inputMode="decimal"
                                    name="percentual_comissao"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="Ex.: 50"
                                    value={novoColaborador.percentual_comissao}
                                    onChange={handleNewCollaboratorChange}
                                />
                                <small>Parte de cada venda que fica com o colaborador. O resto é da empresa. Pode deixar em branco.</small>
                            </div>
                            <button type="submit" className="button" disabled={loading}>
                                {loading ? 'Criando...' : 'Criar Colaborador'}
                            </button>
                        </form>
                    </Card>
                )}

                {aba === 'colaboradores' && ehAdminOuDono && (
                    <Card className="gerenciar-card">
                        <h4>Quem já está na equipe</h4>
                        <p className="cadastros-dica">
                            Para ver as vendas de cada um e ajustar a porcentagem, abra a tela <Link to="/equipe">Equipe</Link>.
                        </p>
                    </Card>
                )}

                {/* Card de Serviços, visível para admin e dono */}
                {aba === 'servicos' && ehAdminOuDono && (
                    <Card className="gerenciar-card">
                        <h3>Adicionar Novo Serviço</h3>
                        <form onSubmit={handleAddServico}>
                            <div className="form-group">
                                <label>Nome do Serviço</label>
                                <input type="text" value={nomeServico} onChange={e => setNomeServico(e.target.value)} required disabled={loading} />
                            </div>
                            <div className="form-group">
                                <label>Valor Padrão (ex: 25.00)</label>
                                <input type="number" step="0.01" value={valorServico} onChange={e => setValorServico(e.target.value)} required disabled={loading} />
                            </div>
                            {isSalao && (
                                <div className="form-group">
                                    <label>Duração (minutos)</label>
                                    <input type="number" min="1" step="1" value={duracaoServico} onChange={e => setDuracaoServico(e.target.value)} required disabled={loading} />
                                </div>
                            )}
                            <button type="submit" className="button" disabled={loading}>{loading ? 'Adicionando...' : 'Adicionar Serviço'}</button>
                        </form>
                    </Card>
                )}

                {/* Lista de serviços visível para todos, mas com ações apenas para admin/dono */}
                {aba === 'servicos' && (
                <Card className="gerenciar-card">
                <h4>Serviços Cadastrados</h4>
                <ul className="gerenciar-servicos-list">
                    {servicos.map(servico => (
                        <li key={servico.id} className="gerenciar-servico-item">
                            <div className="gerenciar-servico-details">
                                <span className="gerenciar-servico-name">{servico.nome}</span>
                                <span className="gerenciar-servico-price">{parseFloat(servico.valor_padrao).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                            </div>
                            {isAdmin && (
                                <div className="gerenciar-servico-actions">
                                    <button
                                        className="gerenciar-action-button gerenciar-edit-button"
                                        onClick={() => handleOpenEditModal(servico)}
                                    >
                                        <FaEdit />
                                    </button>
                                    <button
                                        className="gerenciar-action-button gerenciar-delete-button"
                                        onClick={() => handleOpenDeleteModal(servico)} // Abre o modal de exclusão
                                    >
                                        <FaTrash />
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </Card>
                )}

            {/* Vitrine de produtos com estoque: só o dono cadastra */}
            {aba === 'produtos' && ehDono && <ProdutosCard />}
            </div>
        </>
    );

    return (
        <div className="gerenciar-container">
            {content}

            {/* Renderiza o modal de edição se showEditModal for true e houver um serviço para editar */}
            {showEditModal && currentServicoToEdit && (
                <EditServicoModal
                    servico={currentServicoToEdit}
                    isSalao={isSalao}
                    onSave={handleSaveEditedServico}
                    onCancel={handleCancelEdit}
                    loading={loading}
                />
            )}

            {/* Renderiza o modal de confirmação de exclusão se showDeleteModal for true */}
            {showDeleteModal && servicoToDelete && (
                <DeleteConfirmationModal
                    servicoNome={servicoToDelete.nome}
                    onConfirm={handleConfirmDelete}
                    onCancel={handleCancelDelete}
                    loading={loading}
                />
            )}
        </div>
    );
};

export default Gerenciar;
