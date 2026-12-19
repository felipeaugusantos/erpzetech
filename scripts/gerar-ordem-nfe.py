#!/usr/bin/env python3
"""Gera src/lib/nfe-xml-ordem.ts: a ORDEM dos elementos da NF-e (infNFe) tirada dos XSDs oficiais.

A Sefaz recusa a nota se um campo vier fora da ordem do schema; em vez de copiar a ordem à mão, ela sai do XSD.
Uso:  python3 -I scripts/gerar-ordem-nfe.py <pasta-com-leiauteNFe_v4.00.xsd-e-DFeTiposBasicos_v1.00.xsd> > src/lib/nfe-xml-ordem.ts
(rode de novo quando sair pacote de schemas novo; os XSDs vêm do Portal da NF-e e não são guardados no projeto).
"""
import sys
from lxml import etree

X = "{http://www.w3.org/2001/XMLSchema}"
pasta = sys.argv[1].rstrip("/") + "/"
docs = [etree.parse(pasta + n).getroot() for n in ("leiauteNFe_v4.00.xsd", "DFeTiposBasicos_v1.00.xsd")]
tipos = {t.get("name"): t for d in docs for t in d.findall(X + "complexType")}
globais = {e.get("name"): e for d in docs for e in d.findall(X + "element")}

# Partes do leiaute que o sistema não emite (ficam de fora para a tabela não crescer sem necessidade).
IGNORAR = {
    "avulsa", "retirada", "entrega", "autXML", "cobr", "infIntermed", "exporta", "compra", "cana",
    "infSolicNFF", "agropecuario", "DI", "detExport", "rastro", "infProdNFF", "infProdEmb", "veicProd",
    "med", "arma", "comb", "obsItem", "impostoDevol", "IPI", "II", "ISSQN", "PISST", "COFINSST", "IS",
    "ISSQNtot", "retTrib", "ISTot", "veicTransp", "reboque", "vagao", "balsa", "vol", "transporta",
    "retTransp", "card", "gCompraGov", "gPagAntecipado",
}


def tipo_do(el):
    ref = el.get("ref")
    if ref:
        el = globais[ref.split(":")[-1]]
    ct = el.find(X + "complexType")
    if ct is None and el.get("type", "").split(":")[-1] in tipos:
        ct = tipos[el.get("type").split(":")[-1]]
    return el, ct


def filhos(no):
    res = []

    def anda(n):
        for c in n:
            if c.tag == X + "element":
                res.append(c)
            elif c.tag in (X + "sequence", X + "choice", X + "all", X + "complexContent", X + "extension"):
                anda(c)

    anda(no)
    return res


saida = {}


def visita(el, caminho):
    el, ct = tipo_do(el)
    if ct is None:
        return
    ks = filhos(ct)
    if not ks:
        return
    nomes = []
    for k in ks:
        n = k.get("name") or k.get("ref").split(":")[-1]
        if n in IGNORAR:
            continue
        if n not in nomes:
            nomes.append(n)
    saida[caminho] = nomes
    for k in ks:
        n = k.get("name") or k.get("ref").split(":")[-1]
        if n not in IGNORAR:
            visita(k, caminho + "/" + n)


tnfe = tipos["TNFe"]
infnfe = [e for e in filhos(tnfe) if e.get("name") == "infNFe"][0]
visita(infnfe, "infNFe")

print("// GERADO por scripts/gerar-ordem-nfe.py a partir dos XSDs da NF-e (leiaute 4.00). Não edite à mão.")
print("// Caminho do elemento (sem índices) -> filhos na ordem do schema.")
print("export const ORDEM_NFE: Record<string, string[]> = {")
for caminho in sorted(saida):
    print(f'  "{caminho}": {saida[caminho]!r},'.replace("'", '"'))
print("};")
