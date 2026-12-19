import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  autoridadesSefaz,
  ICP_BRASIL_RAIZ_V10,
} from "../supabase/functions/sefaz-status-teste/icp-brasil.ts";

test("consulta Sefaz confia na raiz oficial ICP-Brasil v10 sem exigir CA no pedido", () => {
  const [pem] = autoridadesSefaz();
  assert.equal(pem, ICP_BRASIL_RAIZ_V10);
  const raiz = new X509Certificate(pem!);
  assert.equal(raiz.ca, true);
  assert.equal(raiz.fingerprint256, "6E:0B:FF:06:9A:26:99:4C:15:DE:2C:48:88:CC:54:AF:84:88:2E:54:95:B7:FB:F6:6B:E9:CC:FF:EC:74:89:F6");
  assert.equal(raiz.verify(raiz.publicKey), true);
});

test("CA adicional não substitui a raiz da Sefaz", () => {
  assert.deepEqual(autoridadesSefaz("ca-adicional"), [ICP_BRASIL_RAIZ_V10, "ca-adicional"]);
});

test("ambas as variantes TLS da consulta Sefaz usam somente HTTP/1.1", () => {
  const codigo = readFileSync(new URL("../supabase/functions/sefaz-status-teste/index.ts", import.meta.url), "utf8");
  assert.match(codigo, /D\.createHttpClient\(\{\s*\.\.\.opcoes,\s*http1:\s*true,\s*http2:\s*false\s*\}\)/);
  assert.match(codigo, /for \(const \[nome, opcoes\] of variantes\)/);
});