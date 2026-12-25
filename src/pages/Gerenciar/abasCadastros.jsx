import React from "react";
import { LuScissors, LuShoppingBag, LuUserPlus, LuBuilding2 } from "react-icons/lu";

// Partes do Cadastros que cada perfil pode usar. Serve para o submenu do menu lateral e para as abas da página.
export const abasCadastrosDoPerfil = (tipoUsuario) => {
  const ehDono = tipoUsuario === "dono";
  const ehAdminOuDono = ehDono || tipoUsuario === "admin";

  return [
    { id: "servicos", rotulo: "Serviços", icone: <LuScissors aria-hidden="true" /> },
    ...(ehDono ? [{ id: "produtos", rotulo: "Produtos", icone: <LuShoppingBag aria-hidden="true" /> }] : []),
    ...(ehAdminOuDono ? [{ id: "colaboradores", rotulo: "Colaboradores", icone: <LuUserPlus aria-hidden="true" /> }] : []),
    ...(ehDono ? [{ id: "empresa", rotulo: "Empresas", icone: <LuBuilding2 aria-hidden="true" /> }] : []),
  ];
};
