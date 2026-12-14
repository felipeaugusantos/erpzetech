// PDF do documento da clínica (receita, atestado, termo, solicitação de exames), gerado no navegador com jsPDF.
// Mesma informação da tela de impressão, em A4: cabeçalho da clínica, paciente, conteúdo, data, assinatura
// e a nota de que o documento não tem assinatura digital. Chame só em evento de usuário.

import {
  TIPOS_DOCUMENTO,
  dataPorExtenso,
  enderecoDoTutor,
  numeroDoDocumento,
  receitaControlada,
  viasDoDocumento,
  destinoVia,
  type DocumentoClinico,
} from "./documentos-clinica.ts";
import { dateBR } from "./format.ts";
import { ESPECIES, idadeDoPet, rotulo } from "./pet.ts";

const SEXOS: Record<string, string> = { macho: "Macho", femea: "Fêmea" };

const MARGEM = 20;
const LARGURA = 210 - 2 * MARGEM; // A4 em mm

export async function baixarPdfDocumento(
  d: DocumentoClinico,
  logoUrl?: string | null,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const controlado = receitaControlada(d);
  const magistral = d.modalidade_receita === "magistral";
  const vias = viasDoDocumento(d);
  for (const [indice, via] of vias.entries()) {
    if (indice > 0) doc.addPage();
    if (controlado) {
      desenharReceitaModelo(doc, d, via, magistral);
      continue;
    }
    const primeiraPagina = doc.getNumberOfPages();
    let y = MARGEM;
    if (logoUrl) {
      const imagem = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () =>
          reject(new Error("Não foi possível carregar a logo da clínica. Tente novamente."));
        img.src = logoUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = imagem.naturalWidth;
      canvas.height = imagem.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx || !canvas.width || !canvas.height) throw new Error("Logo inválida.");
      ctx.drawImage(imagem, 0, 0);
      const altura = Math.min(20, (45 * canvas.height) / canvas.width);
      const largura = (altura * canvas.width) / canvas.height;
      doc.addImage(canvas.toDataURL("image/png"), "PNG", MARGEM, y, largura, altura);
      y += altura + 6;
    }

    const quebra = (texto: string, largura = LARGURA) =>
      doc.splitTextToSize(texto, largura) as string[];
    const linhas = (texto: string, altura: number, opcoes?: { centro?: boolean }) => {
      for (const l of quebra(texto)) {
        if (y > 282) {
          doc.addPage();
          y = MARGEM;
        }
        if (opcoes?.centro) doc.text(l, 105, y, { align: "center" });
        else doc.text(l, MARGEM, y);
        y += altura;
      }
    };

    const c = d.clinica;
    // cabeçalho da clínica
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    linhas((c?.nome ?? "Clínica veterinária").toUpperCase(), 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    if (c?.razao_social && c.razao_social !== c.nome) linhas(c.razao_social, 5);
    const contato = [c?.cnpj ? `CNPJ ${c.cnpj}` : null, c?.telefone, c?.email]
      .filter(Boolean)
      .join(" · ");
    if (contato) linhas(contato, 5);
    const endereco = c
      ? [
          [c.endereco, c.numero].filter(Boolean).join(", "),
          c.bairro,
          [c.cidade, c.estado].filter(Boolean).join("/"),
        ]
          .filter(Boolean)
          .join(" — ")
      : "";
    if (endereco) linhas(endereco, 5);
    y += 2;
    doc.line(MARGEM, y, 210 - MARGEM, y);
    y += 8;

    if (controlado) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      linhas(
        `${magistral ? "PRESCRIÇÃO DE PREPARAÇÃO MAGISTRAL CONTROLADA" : "REGISTRO INTERNO DE PRESCRIÇÃO CONTROLADA"} — ${via}ª VIA`,
        6,
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      linhas(destinoVia(d, via), 4);
      linhas(
        magistral
          ? "Portaria MAPA 837/2025, art. 5º. Sem assinatura digital; conferir, carimbar e assinar."
          : "Não substitui a notificação ou receituário oficial exigido. Sem assinatura digital.",
        4,
      );
      y += 2;
    }
    // título do documento
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    linhas(
      (d.titulo === "Laudo FIV / FeLV" ? d.titulo : TIPOS_DOCUMENTO[d.tipo].impresso).toUpperCase(),
      7,
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    linhas(
      `${controlado && !magistral ? "Controle interno nº " : "nº "}${numeroDoDocumento(d)}`,
      5,
    );
    if (d.registro_mapa) linhas(`Registro MAPA do veterinário: ${d.registro_mapa}`, 5);
    if (d.numero_notificacao)
      linhas(
        `Notificação oficial informada: ${d.numero_notificacao} · ${d.orgao_notificacao ?? ""}`,
        5,
      );
    if (d.titulo !== TIPOS_DOCUMENTO[d.tipo].rotulo && d.titulo !== "Laudo FIV / FeLV") {
      doc.setFont("helvetica", "bold");
      linhas(d.titulo, 6);
      doc.setFont("helvetica", "normal");
    }
    y += 2;

    if (magistral && d.prescritor_identificacao) {
      const p = d.prescritor_identificacao;
      linhas(
        `Prescritor: ${d.veterinario.nome} · CRMV ${d.veterinario.crmv}/${d.veterinario.crmv_uf}`,
        5,
      );
      linhas(`Endereço do prescritor: ${p.endereco}`, 5);
      linhas(`E-mail: ${p.email} · Telefone: ${p.telefone}`, 5);
    }
    // paciente e tutor
    doc.setFontSize(10);
    const tutorDoc = d.tutor.cpf ?? d.tutor.cnpj;
    linhas(`Paciente: ${d.pet.nome}`, 5.5);
    linhas(`Tutor(a): ${d.tutor.nome}${tutorDoc ? ` · ${tutorDoc}` : ""}`, 5.5);
    linhas(`Endereço do tutor: ${enderecoDoTutor(d.tutor) || "Não registrado nesta emissão"}`, 5.5);
    linhas(
      `Espécie / raça: ${rotulo(ESPECIES, d.pet.especie)}${d.pet.raca ? ` · ${d.pet.raca}` : ""}`,
      5.5,
    );
    linhas(
      `Sexo / idade: ${d.pet.sexo ? (SEXOS[d.pet.sexo] ?? d.pet.sexo) : "—"}` +
        `${d.pet.nascimento ? ` · ${idadeDoPet(d.pet.nascimento)}` : ""}` +
        `${d.pet.peso_kg ? ` · ${String(d.pet.peso_kg).replace(".", ",")} kg` : ""}`,
      5.5,
    );
    y += 4;

    if (d.situacao === "cancelado") {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(180, 0, 0);
      linhas("DOCUMENTO CANCELADO", 6);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      y += 2;
    }

    // conteúdo
    if (d.tipo === "receita") {
      d.itens.forEach((i, k) => {
        doc.setFont("helvetica", "bold");
        linhas(`${k + 1}. ${i.medicamento}${i.quantidade ? ` — ${i.quantidade}` : ""}`, 6);
        doc.setFont("helvetica", "normal");
        if (magistral) {
          linhas(`Forma farmacêutica: ${i.forma_farmaceutica ?? ""}`, 5.5);
          linhas(`Formulação: ${i.formulacao ?? ""}`, 5.5);
        }
        linhas(i.posologia, 5.5);
        const detalhe = [i.via ? `Via ${i.via}` : null, i.duracao ? `Duração: ${i.duracao}` : null]
          .filter(Boolean)
          .join(" · ");
        if (detalhe) {
          doc.setFontSize(9);
          linhas(detalhe, 5);
          doc.setFontSize(10);
        }
        y += 1.5;
      });
    } else if (d.tipo === "solicitacao_exame") {
      for (const i of d.itens) {
        linhas(`☐ ${i.exame}${i.observacao ? ` — ${i.observacao}` : ""}`, 5.5);
      }
    }
    if (d.corpo) {
      y += 2;
      if (d.tipo === "receita" || d.tipo === "solicitacao_exame") {
        doc.setFont("helvetica", "bold");
        linhas(d.tipo === "receita" ? "Orientações" : "Indicação clínica", 6);
        doc.setFont("helvetica", "normal");
      }
      linhas(d.corpo, 5.5);
    }

    if (controlado && !magistral) {
      y += 5;
      doc.setFontSize(9);
      linhas("Identificação do comprador e do fornecedor (preenchimento manual)", 5);
      linhas("Comprador: ______________________ Documento: __________________", 5);
      linhas("Endereço: ___________________________________________________", 5);
      linhas("Fornecedor / estabelecimento: __________________________________", 5);
      linhas("Responsável: ______________ Registro: __________ Data: __________", 5);
      doc.setFontSize(10);
    }
    // data e assinaturas
    y += 8;
    linhas(
      `${magistral ? (d.prescritor_identificacao?.local ?? "") : (c?.cidade ?? "")}, ${dataPorExtenso(d.emitido_em)}.`,
      5.5,
    );
    y = Math.max(y + 22, 245);
    if (y > 262) {
      doc.addPage();
      y = MARGEM + 20;
    }
    doc.line(40, y, 100, y);
    if (d.tipo === "termo") doc.line(115, y, 175, y);
    doc.setFontSize(10);
    doc.text(d.veterinario.nome, 70, y + 5, { align: "center" });
    doc.setFontSize(8.5);
    doc.text(
      `Médico(a) veterinário(a) · CRMV ${d.veterinario.crmv}/${d.veterinario.crmv_uf}`,
      70,
      y + 9.5,
      {
        align: "center",
      },
    );
    if (d.registro_mapa)
      doc.text(`MAPA ${d.registro_mapa}`, 70, y + 14, { align: "center", maxWidth: 95 });
    if (d.tipo === "termo") {
      doc.setFontSize(10);
      doc.text(d.tutor.nome, 145, y + 5, { align: "center" });
      doc.setFontSize(8.5);
      doc.text(`Tutor(a)${tutorDoc ? ` · ${tutorDoc}` : ""}`, 145, y + 9.5, { align: "center" });
    }

    if (magistral) doc.text("Carimbo e assinatura do médico veterinário", MARGEM, y + 19);
    // rodapé
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 110);
    const rodape =
      `Emitido em ${dateBR(d.emitido_em)} pelo ERP Ze Tech. Documento sem assinatura digital. Campo para assinatura do médico-veterinário.` +
      (d.situacao === "cancelado"
        ? ` CANCELADO em ${dateBR(d.cancelado_em)}: ${d.cancelado_motivo ?? ""}.`
        : "");
    const rs = quebra(rodape);
    for (let pagina = primeiraPagina; pagina <= doc.getNumberOfPages(); pagina++) {
      doc.setPage(pagina);
      doc.text(rs, 105, 292 - (rs.length - 1) * 3.5, { align: "center" });
      if (controlado)
        doc.text(
          `${magistral ? "Prescrição magistral" : "Controle interno"} ${numeroDoDocumento(d)} · ${via}ª via`,
          105,
          285 - (rs.length - 1) * 3.5,
          { align: "center" },
        );
    }
    doc.setPage(doc.getNumberOfPages());
  }

  doc.save(
    `${TIPOS_DOCUMENTO[d.tipo].rotulo.toLowerCase().replace(/\s+/g, "-")}-${String(d.numero).padStart(5, "0")}-${d.ano}.pdf`,
  );
}

type Pdf = InstanceType<(typeof import("jspdf"))["jsPDF"]>;
const AZUL: [number, number, number] = [30, 58, 85];

// Modelo "Receituário veterinário" (cabeçalho do veterinário, quadro do paciente e área para
// assinatura digital), usado só nas receitas controladas e magistrais. Mantém vias, endereço do tutor,
// MAPA e numeração oficial exigidos.
function desenharReceitaModelo(doc: Pdf, d: DocumentoClinico, via: number, magistral: boolean) {
  const primeiraPagina = doc.getNumberOfPages();
  const direita = 210 - MARGEM;
  const v = d.veterinario;
  const c = d.clinica;
  let y = 24;
  const quebra = (t: string, l = LARGURA) => doc.splitTextToSize(t, l) as string[];
  const novaPagina = (falta: number) => {
    if (y + falta > 268) {
      doc.addPage();
      y = MARGEM;
    }
  };

  // cabeçalho do veterinário
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  const nome = v.nome.toUpperCase();
  const larguraNome = doc.getTextWidth(nome);
  const xCruz = 105 - larguraNome / 2 - 9;
  doc.setFillColor(76, 160, 140);
  doc.rect(xCruz + 2.2, y - 6.5, 2.6, 7.5, "F");
  doc.rect(xCruz, y - 4.1, 7, 2.6, "F");
  doc.setTextColor(...AZUL);
  doc.text(nome, 105 + 4, y, { align: "center" });
  doc.setTextColor(40, 40, 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  y += 7;
  doc.text(`Médico(a) Veterinário(a) | CRMV-${v.crmv_uf} ${v.crmv}`, 105, y, { align: "center" });
  if (d.registro_mapa) {
    y += 5.5;
    doc.text(`MAPA: Registro nº ${d.registro_mapa}`, 105, y, { align: "center" });
  }
  y += 4;
  doc.setDrawColor(150, 180, 180);
  doc.setLineWidth(0.4);
  doc.line(MARGEM, y, direita, y);
  y += 5;
  doc.setFontSize(9);
  const local = [c?.nome, [c?.cidade, c?.estado].filter(Boolean).join(" - ")]
    .filter(Boolean)
    .join(" • ");
  if (local) {
    doc.text(local, 105, y, { align: "center" });
    y += 4.5;
  }
  if (magistral && d.prescritor_identificacao) {
    const p = d.prescritor_identificacao;
    for (const l of quebra(`${p.endereco} • ${p.email} • ${p.telefone}`)) {
      doc.text(l, 105, y, { align: "center" });
      y += 4.5;
    }
  }

  // via
  y += 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(
    `${magistral ? "PRESCRIÇÃO DE PREPARAÇÃO MAGISTRAL CONTROLADA" : "PRESCRIÇÃO CONTROLADA"} — ${via}ª VIA · ${destinoVia(d, via)}`,
    105,
    y,
    { align: "center", maxWidth: LARGURA },
  );
  doc.setFont("helvetica", "normal");
  y += 9;

  // título e número
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(...AZUL);
  doc.text("RECEITUÁRIO VETERINÁRIO", MARGEM, y);
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  doc.text(`Receita nº: ${numeroDoDocumento(d)}`, direita, y, { align: "right" });
  y += 5;

  // quadro do paciente
  const tutorDoc = d.tutor.cpf ?? d.tutor.cnpj;
  const peso = d.pet.peso_kg ? `${String(d.pet.peso_kg).replace(".", ",")} kg` : "—";
  const campos: [string, string][] = [
    ["TUTOR(A)", `${d.tutor.nome}${tutorDoc ? ` · ${tutorDoc}` : ""}`],
    ["ENDEREÇO", enderecoDoTutor(d.tutor) || "Não registrado nesta emissão"],
    ["PACIENTE", d.pet.nome],
    [
      "ESPÉCIE",
      `${rotulo(ESPECIES, d.pet.especie)}${d.pet.raca ? ` · ${d.pet.raca}` : ""}${d.pet.sexo ? ` · ${SEXOS[d.pet.sexo] ?? d.pet.sexo}` : ""}${d.pet.nascimento ? ` · ${idadeDoPet(d.pet.nascimento)}` : ""}`,
    ],
    ["PESO", peso],
    ["DATA", dateBR(d.emitido_em)],
  ];
  doc.setFontSize(10.5);
  const linhasQuadro = campos.map(([r, t]) => {
    doc.setFont("helvetica", "bold");
    const lr = doc.getTextWidth(`${r}: `);
    doc.setFont("helvetica", "normal");
    return { r, lr, partes: quebra(t, LARGURA - 12 - lr) };
  });
  const alturaQuadro = 6 + linhasQuadro.reduce((a, l) => a + l.partes.length * 5.8, 0);
  doc.setDrawColor(160, 160, 160);
  doc.setLineWidth(0.3);
  doc.rect(MARGEM, y, LARGURA, alturaQuadro);
  let yq = y + 7;
  for (const l of linhasQuadro) {
    doc.setFont("helvetica", "bold");
    doc.text(`${l.r}:`, MARGEM + 6, yq);
    doc.setFont("helvetica", "normal");
    l.partes.forEach((p, i) => {
      doc.text(p, MARGEM + 6 + l.lr, yq + i * 5.8);
    });
    yq += l.partes.length * 5.8;
  }
  y += alturaQuadro + 7;
  doc.setDrawColor(150, 180, 180);
  doc.line(MARGEM, y, direita, y);
  y += 9;

  if (d.situacao === "cancelado") {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(180, 0, 0);
    doc.text("DOCUMENTO CANCELADO", MARGEM, y);
    doc.setTextColor(0, 0, 0);
    y += 8;
  }

  // medicamentos
  const vias = [...new Set(d.itens.map((i) => i.via).filter(Boolean))];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  const tituloUso = [
    vias.length === 1 ? `USO ${String(vias[0]).toUpperCase()}` : "USO VETERINÁRIO",
    magistral ? "Farmácia de Manipulação Veterinária" : null,
  ]
    .filter(Boolean)
    .join(" — ");
  doc.text(tituloUso, MARGEM, y);
  y += 9;
  d.itens.forEach((i, k) => {
    novaPagina(20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    const esq = `${k + 1}.  ${i.medicamento}`;
    const qtd = i.quantidade ?? "";
    if (qtd && doc.getTextWidth(esq) + doc.getTextWidth(qtd) + 12 < LARGURA) {
      doc.text(esq, MARGEM, y);
      doc.text(qtd, direita, y, { align: "right" });
      const x1 = MARGEM + doc.getTextWidth(esq) + 3;
      const x2 = direita - doc.getTextWidth(qtd) - 3;
      doc.setLineDashPattern([1, 1], 0);
      doc.setDrawColor(0, 0, 0);
      doc.line(x1, y - 1.2, x2, y - 1.2);
      doc.setLineDashPattern([], 0);
      y += 7;
    } else {
      for (const l of quebra(`${esq}${qtd ? ` — ${qtd}` : ""}`)) {
        doc.text(l, MARGEM, y);
        y += 6;
      }
      y += 1;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    const extras = [
      magistral && i.forma_farmaceutica ? `Forma farmacêutica: ${i.forma_farmaceutica}` : null,
      magistral && i.formulacao ? `Formulação: ${i.formulacao}` : null,
      `Posologia: ${i.posologia}${i.duracao ? ` (${i.duracao})` : ""}`,
    ].filter(Boolean) as string[];
    for (const e of extras)
      for (const l of quebra(e, LARGURA - 4)) {
        novaPagina(6);
        doc.text(l, MARGEM + 2, y);
        y += 5.6;
      }
    y += 4;
  });

  // observações
  if (d.corpo?.trim()) {
    novaPagina(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.text("Observações:", MARGEM, y);
    y += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    for (const item of d.corpo
      .split(/\n+/)
      .map((t) => t.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean)) {
      quebra(item, LARGURA - 5).forEach((l, i) => {
        novaPagina(6);
        doc.text(i === 0 ? `•  ${l}` : l, i === 0 ? MARGEM : MARGEM + 4.2, y);
        y += 5.6;
      });
    }
  }

  if (!magistral) {
    y += 4;
    novaPagina(28);
    doc.setFontSize(9);
    for (const l of [
      "Identificação do comprador e do fornecedor (preenchimento manual)",
      "Comprador: ______________________ Documento: __________________",
      "Endereço: ___________________________________________________",
      "Fornecedor / estabelecimento: __________________________________",
      "Responsável: ______________ Registro: __________ Data: __________",
    ]) {
      doc.text(l, MARGEM, y);
      y += 5;
    }
  }

  // assinatura
  y = Math.max(y + 10, 222);
  if (y > 240) {
    doc.addPage();
    y = 60;
  }
  doc.setDrawColor(120, 120, 120);
  doc.line(62, y, 148, y);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(v.nome, 105, y + 4.5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `CRMV-${v.crmv_uf} ${v.crmv}${d.registro_mapa ? ` · MAPA ${d.registro_mapa}` : ""}`,
    105,
    y + 8.5,
    { align: "center" },
  );
  y += 24; // espaço do selo gov.br
  doc.setFillColor(232, 238, 242);
  doc.roundedRect(60, y, 90, 16, 2, 2, "F");
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(10);
  doc.text("ÁREA RESERVADA PARA ASSINATURA DIGITAL", 105, y + 6.5, { align: "center" });
  doc.setFontSize(9);
  doc.text("Assinatura eletrônica / certificado digital ICP-Brasil", 105, y + 11.5, {
    align: "center",
  });
  doc.setTextColor(0, 0, 0);

  // rodapé
  for (let pagina = primeiraPagina; pagina <= doc.getNumberOfPages(); pagina++) {
    doc.setPage(pagina);
    doc.setDrawColor(150, 180, 180);
    doc.line(MARGEM, 276, direita, 276);
    doc.setFontSize(9);
    doc.text(
      "Documento válido mediante assinatura digital nos termos da legislação vigente.",
      105,
      281,
      {
        align: "center",
      },
    );
    doc.setFontSize(7.5);
    doc.setTextColor(110, 110, 110);
    const extra =
      d.situacao === "cancelado"
        ? ` · CANCELADO em ${dateBR(d.cancelado_em)}: ${d.cancelado_motivo ?? ""}`
        : "";
    doc.text(
      quebra(
        `${magistral ? "Prescrição magistral" : "Prescrição controlada"} ${numeroDoDocumento(d)} · ${via}ª via · Emitido pelo ERP Ze Tech${d.numero_notificacao ? ` · Notificação ${d.numero_notificacao}` : ""}${extra}`,
      ),
      105,
      286,
      { align: "center" },
    );
    doc.setTextColor(0, 0, 0);
  }
  doc.setPage(doc.getNumberOfPages());
}
