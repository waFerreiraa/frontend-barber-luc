import React from "react";
import { LuScissors, LuShoppingBag, LuUserPlus, LuBuilding2 } from "react-icons/lu";

// Partes do Cadastros que cada perfil pode usar. Serve para o submenu do menu lateral e para as abas da página.
// Dono: só cria empresas novas. Administrador (chefe de cada empresa): serviços, produtos da vitrine e colaboradores.
// Colaborador: só vê a lista de serviços.
export const abasCadastrosDoPerfil = (tipoUsuario) => {
  if (tipoUsuario === "dono") {
    return [{ id: "empresa", rotulo: "Empresas", icone: <LuBuilding2 aria-hidden="true" /> }];
  }

  const ehAdmin = tipoUsuario === "admin";

  return [
    { id: "servicos", rotulo: "Serviços", icone: <LuScissors aria-hidden="true" /> },
    ...(ehAdmin ? [{ id: "produtos", rotulo: "Produtos", icone: <LuShoppingBag aria-hidden="true" /> }] : []),
    ...(ehAdmin ? [{ id: "colaboradores", rotulo: "Colaboradores", icone: <LuUserPlus aria-hidden="true" /> }] : []),
  ];
};
