import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  compararNotaComPedido,
  diasDeAtraso,
  divergenciaDeCusto,
  linkEmailFornecedor,
  linkWhatsAppFornecedor,
  previaDivisaoCotacao,
  textoPedidoFornecedor,
  ultimasCompras,
} from "../src/lib/compras-apoio.ts";

describe("compras: pedido atrasado", () => {
  it("conta os dias depois da previsão só em pedido a caminho", () => {
    assert.equal(diasDeAtraso("pedido_enviado", "2027-01-05", "2027-01-08"), 3);
    assert.equal(diasDeAtraso("aprovado", "2027-01-05", "2027-01-06"), 1);
    assert.equal(diasDeAtraso("parcialmente_recebido", "2027-01-05", "2027-01-10"), 5);
  });
  it("não marca atraso no dia da previsão, sem previsão ou em pedido encerrado ou em rascunho", () => {
    assert.equal(diasDeAtraso("pedido_enviado", "2027-01-05", "2027-01-05"), 0);
    assert.equal(diasDeAtraso("pedido_enviado", null, "2027-01-08"), 0);
    assert.equal(diasDeAtraso("recebido", "2027-01-05", "2027-01-08"), 0);
    assert.equal(diasDeAtraso("cancelado", "2027-01-05", "2027-01-08"), 0);
    assert.equal(diasDeAtraso("rascunho", "2027-01-05", "2027-01-08"), 0);
  });
});

describe("compras: pedido para o fornecedor", () => {
  const texto = textoPedidoFornecedor({
    numero: 42,
    empresa: "Loja Zé",
    fornecedor: "Atacado Sul",
    itens: [
      {
        codigo: "P1",
        descricao: "Ração 15kg",
        quantidade: "10",
        unidade: "UN",
        custo: "R$ 120,00",
      },
      { descricao: "Coleira", quantidade: "5" },
    ],
    total: "R$ 1.300,00",
    condicao: "28 dias",
    previsao: "05/01/2027",
  });
  it("traz número, itens com quantidade, pagamento e entrega", () => {
    assert.match(texto, /pedido de compra nº 42 da Loja Zé/);
    assert.match(texto, /1\. P1 - Ração 15kg: 10 UN \(R\$ 120,00 cada\)/);
    assert.match(texto, /2\. Coleira: 5/);
    assert.match(texto, /Pagamento: 28 dias/);
    assert.match(texto, /Entrega prevista: 05\/01\/2027/);
  });
  it("só monta link com telefone com DDD ou e-mail válido", () => {
    assert.equal(
      linkWhatsAppFornecedor("(16) 98854-7561", "oi"),
      "https://wa.me/5516988547561?text=oi",
    );
    assert.equal(linkWhatsAppFornecedor("8854-7561", "oi"), null);
    assert.equal(linkWhatsAppFornecedor(null, "oi"), null);
    assert.equal(
      linkEmailFornecedor("vendas@sul.com.br", "Pedido 42", "a b"),
      "mailto:vendas@sul.com.br?subject=Pedido%2042&body=a%20b",
    );
    assert.equal(linkEmailFornecedor("sem-arroba", "x", "y"), null);
  });
});

describe("compras: último preço pago", () => {
  it("pega o recebimento mais recente de cada produto e ignora a compra aberta", () => {
    const r = ultimasCompras(
      [
        {
          produto_id: "a",
          custo_unitario: 40,
          data: "2026-11-01",
          compra_id: "c1",
          fornecedor: "X",
        },
        {
          produto_id: "a",
          custo_unitario: 42.5,
          data: "2026-11-15",
          compra_id: "c2",
          fornecedor: "Y",
        },
        {
          produto_id: "a",
          custo_unitario: 50,
          data: "2026-12-01",
          compra_id: "atual",
          fornecedor: "Z",
        },
        {
          produto_id: "b",
          custo_unitario: 0,
          data: "2026-12-01",
          compra_id: "c3",
          fornecedor: "X",
        },
      ],
      "atual",
    );
    assert.deepEqual(r["a"], { custo: 42.5, data: "2026-11-15", fornecedor: "Y" });
    assert.equal(r["b"], undefined);
  });
});

describe("compras: divergência de custo na entrada", () => {
  it("avisa a partir de 5% de diferença, para cima ou para baixo", () => {
    assert.deepEqual(divergenciaDeCusto(105, 100), { sentido: "acima", percentual: 5 });
    assert.deepEqual(divergenciaDeCusto(112.5, 100), { sentido: "acima", percentual: 12.5 });
    assert.deepEqual(divergenciaDeCusto(90, 100), { sentido: "abaixo", percentual: 10 });
  });
  it("não avisa abaixo de 5% nem sem custo anterior", () => {
    assert.equal(divergenciaDeCusto(104.9, 100), null);
    assert.equal(divergenciaDeCusto(96, 100), null);
    assert.equal(divergenciaDeCusto(100, 0), null);
    assert.equal(divergenciaDeCusto(100, null), null);
  });
});

describe("compras: nota ligada a um pedido", () => {
  const pedido = [
    {
      produto_id: "a",
      descricao: "Ração",
      quantidade: 10,
      quantidade_recebida: 0,
      custo_unitario: 4,
    },
    {
      produto_id: "b",
      descricao: "Coleira",
      quantidade: 5,
      quantidade_recebida: 2,
      custo_unitario: 20,
    },
  ];
  it("nota igual ao pedido não tem divergência", () => {
    assert.deepEqual(
      compararNotaComPedido(
        [
          { produto_id: "a", descricao: "RACAO NF", quantidade: 10, custo: 4 },
          { produto_id: "b", descricao: "COLEIRA NF", quantidade: 3, custo: 20.1 },
        ],
        pedido,
      ),
      [],
    );
  });
  it("avisa quantidade a mais, custo acima, item fora do pedido e o que falta chegar", () => {
    assert.deepEqual(
      compararNotaComPedido(
        [
          { produto_id: "a", descricao: "RACAO NF", quantidade: 12, custo: 4.5 },
          { produto_id: "c", descricao: "Brinquedo", quantidade: 1, custo: 9 },
          { produto_id: null, descricao: "Produto novo", quantidade: 2, custo: 3 },
        ],
        pedido,
      ),
      [
        { tipo: "fora_do_pedido", produto: "Produto novo", quantidade: 2 },
        { tipo: "quantidade_a_mais", produto: "Ração", quantidade: 2 },
        { tipo: "custo_acima", produto: "Ração", custo_nota: 4.5, custo_pedido: 4 },
        { tipo: "fora_do_pedido", produto: "Brinquedo", quantidade: 1 },
        { tipo: "falta_chegar", produto: "Coleira", quantidade: 3 },
      ],
    );
  });
});

describe("compras: prévia da divisão da cotação", () => {
  const itens = [
    { id: "i1", descricao: "Lata", quantidade: 10 },
    { id: "i2", descricao: "Pet 2,5L", quantidade: 6 },
    { id: "i3", descricao: "Pet 2L", quantidade: 12 },
  ];
  const a = {
    id: "qa",
    fornecedor_id: "fa",
    fornecedor: "A",
    prazo_entrega_dias: 5,
    created_at: "2027-01-01",
  };
  const b = {
    id: "qb",
    fornecedor_id: "fb",
    fornecedor: "B",
    prazo_entrega_dias: 3,
    created_at: "2027-01-02",
  };
  const preco = (cotacao_id: string, compra_item_id: string, custo_unitario: number) => ({
    cotacao_id,
    compra_item_id,
    custo_unitario,
  });
  it("manda cada item para o menor preço e soma um pedido por fornecedor", () => {
    assert.deepEqual(
      previaDivisaoCotacao(
        itens,
        [a, b],
        [
          preco("qa", "i1", 21.9),
          preco("qa", "i2", 11.8),
          preco("qa", "i3", 6.1),
          preco("qb", "i1", 22.1),
          preco("qb", "i2", 10.95),
          preco("qb", "i3", 6.4),
        ],
      ),
      {
        pedidos: [
          { fornecedor_id: "fa", fornecedor: "A", itens: 2, total: 292.2 },
          { fornecedor_id: "fb", fornecedor: "B", itens: 1, total: 65.7 },
        ],
        semPreco: [],
      },
    );
  });
  it("no empate de preço vence o menor prazo de entrega", () => {
    const r = previaDivisaoCotacao(
      [itens[0]!],
      [a, b],
      [preco("qa", "i1", 20), preco("qb", "i1", 20)],
    );
    assert.deepEqual(
      r.pedidos.map((p) => p.fornecedor),
      ["B"],
    );
  });
  it("proposta só com valor total não entra e item sem preço é apontado", () => {
    const r = previaDivisaoCotacao(
      itens,
      [a, b],
      [preco("qa", "i1", 21.9), preco("qb", "i2", 10.95), preco("qb", "i3", 0)],
    );
    assert.deepEqual(r.semPreco, ["Pet 2L"]);
    assert.deepEqual(
      r.pedidos.map((p) => [p.fornecedor, p.itens]),
      [
        ["A", 1],
        ["B", 1],
      ],
    );
  });
});
