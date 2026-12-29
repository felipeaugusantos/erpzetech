import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { criarContaDeContador, ehContaDeContador } from "../src/lib/contador-conta.ts";

const dados = {
  nome: "Carla Contábil",
  usuario: "carla",
  email: null,
  senha: "12345678",
  empresaId: "e1",
  editaTributos: false,
};

/** Banco de mentira que anota a ordem das gravações; `falha` escolhe o passo que dá erro. */
function banco(falha?: "papel" | "conceder" | "repetido") {
  const passos: string[] = [];
  const resposta = (passo: string) => ({
    error: falha === passo ? { message: `falhou ${passo}` } : null,
  });
  const admin = {
    from: (tabela: string) => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: falha === "repetido" ? { id: "x" } : null,
              error: null,
            }),
          }),
        }),
      }),
      upsert: async (linha: Record<string, unknown>) => {
        passos.push(`perfil ${linha["empresa_id"]}`);
        return { error: null };
      },
      delete: () => ({ eq: async () => ({ error: null }) }),
      insert: async (linha: Record<string, unknown>) => {
        passos.push(`${tabela} ${linha["role"]}`);
        return resposta("papel");
      },
    }),
    auth: {
      admin: {
        createUser: async () => {
          passos.push("login");
          return { data: { user: { id: "novo" } }, error: null };
        },
        deleteUser: async (id: string) => {
          passos.push(`apagou ${id}`);
          return { error: null };
        },
      },
    },
  };
  const usuario = {
    rpc: async (nome: string, args: Record<string, unknown>) => {
      passos.push(`${nome} ${args["p_user"]} ${args["p_empresa"]} ${args["p_edita_tributos"]}`);
      return resposta("conceder");
    },
  };
  return { passos, admin, usuario };
}

const criar = (b: ReturnType<typeof banco>) =>
  criarContaDeContador({ admin: b.admin, usuario: b.usuario, tenantId: "t1" }, dados);

describe("conta própria do contador", () => {
  it("já nasce restrita: o perfil de contador é gravado antes de liberar a empresa", async () => {
    const b = banco();
    assert.deepEqual(await criar(b), { id: "novo" });
    assert.deepEqual(b.passos, [
      "login",
      "perfil e1",
      "user_roles contador",
      "contador_conceder novo e1 false",
    ]);
  });

  it("se a liberação falhar, apaga o login e mostra o motivo do banco", async () => {
    const b = banco("conceder");
    await assert.rejects(criar(b), /falhou conceder/);
    assert.equal(b.passos.at(-1), "apagou novo");
  });

  it("se o perfil de contador não gravar, não libera nada e apaga o login", async () => {
    const b = banco("papel");
    await assert.rejects(criar(b));
    assert.equal(b.passos.at(-1), "apagou novo");
    assert.ok(!b.passos.some((p) => p.startsWith("contador_conceder")));
  });

  it("usuário repetido não cria login", async () => {
    const b = banco("repetido");
    await assert.rejects(criar(b), /Já existe um usuário/);
    assert.deepEqual(b.passos, []);
  });
});

describe("edição de uma conta de contador", () => {
  it("mantém o perfil quando nada muda nos perfis", () => {
    assert.equal(ehContaDeContador(["contador"], ["contador"]), true);
    assert.equal(ehContaDeContador(["contador"], undefined), true);
  });

  it("recusa somar outro perfil, o que tiraria a restrição", () => {
    assert.throws(
      () => ehContaDeContador(["contador"], ["contador", "vendedor"]),
      /não recebe outros perfis/,
    );
    assert.throws(() => ehContaDeContador(["contador"], ["vendedor"]), /não recebe outros perfis/);
  });

  it("quem não é contador segue a regra normal", () => {
    assert.equal(ehContaDeContador(["vendedor"], ["caixa"]), false);
  });
});
