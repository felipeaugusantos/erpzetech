import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createRootRoute,
  createRoute,
  createRouter,
  createMemoryHistory,
} from "@tanstack/react-router";
import { sitemapStaticPaths, sitemapXML } from "../src/lib/sitemap.ts";

function routerDeTeste() {
  const root = createRootRoute({ staticData: { sitemap: false } });
  const home = createRoute({
    getParentRoute: () => root,
    path: "/",
    staticData: { sitemap: true },
  });
  const contact = createRoute({
    getParentRoute: () => root,
    path: "/contato",
    staticData: { sitemap: true },
  });
  const login = createRoute({
    getParentRoute: () => root,
    path: "/auth",
    staticData: { sitemap: false },
  });
  const privateLayout = createRoute({
    getParentRoute: () => root,
    id: "_private",
    staticData: { sitemap: "exclude-subtree" },
  });
  const clinical = createRoute({
    getParentRoute: () => privateLayout,
    path: "/prontuario",
    staticData: { sitemap: true },
  });
  const dynamic = createRoute({
    getParentRoute: () => root,
    path: "/menu/$empresa",
    staticData: { sitemap: false },
  });
  return createRouter({
    routeTree: root.addChildren([
      home,
      contact,
      login,
      privateLayout.addChildren([clinical]),
      dynamic,
    ]),
    history: createMemoryHistory(),
  });
}

test("sitemap deriva páginas públicas do router e descendente não vence exclusão privada", () => {
  assert.deepEqual(sitemapStaticPaths(routerDeTeste()), ["/", "/contato"]);
});

test("sitemap usa domínio público, elimina duplicatas e não inventa datas de alteração", () => {
  const xml = sitemapXML("https://erpzetech.lovable.app", [
    { path: "/" },
    { path: "/contato" },
    { path: "/contato" },
  ]);
  assert.match(xml, /<loc>https:\/\/erpzetech\.lovable\.app\/<\/loc>/);
  assert.equal((xml.match(/<url>/g) ?? []).length, 2);
  assert.ok(!xml.includes("lastmod"));
});

test("sitemap recusa endereço externo, fragmento e origem inválida", () => {
  for (const path of ["//other.example/", "/contato?token=x", "/contato#x", "/../privado"]) {
    assert.throws(() => sitemapXML("https://erpzetech.lovable.app", [{ path }]));
  }
  assert.throws(() => sitemapXML("https://erpzetech.lovable.app/pasta", [{ path: "/" }]));
});
