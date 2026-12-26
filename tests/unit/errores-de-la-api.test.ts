import fs from "node:fs";
import path from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

import { mensagemParaQuemLe } from "@/lib/api/wrappers";
import { traduzir } from "@/lib/i18n/dicionario";

/**
 * Todo mensaje literal que una ruta pasa a `fail()` tiene que salir en español.
 * La cerca mira palabras que solo existen en portugués, después de traducir.
 */
const SOLO_PORTUGUES = /[ãõ]|\b(não|você|foi|são|já|nenhum\w*|pelos?|pelas?|falhou|obrigatóri[oa]|tente|agora)\b/i;

function literales(nodo: ts.Expression): string[] {
  if (ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo)) return [nodo.text];
  if (ts.isConditionalExpression(nodo)) return [...literales(nodo.whenTrue), ...literales(nodo.whenFalse)];
  if (ts.isParenthesizedExpression(nodo)) return literales(nodo.expression);
  if (ts.isBinaryExpression(nodo)) {
    if (nodo.operatorToken.kind !== ts.SyntaxKind.PlusToken) return literales(nodo.right);
    const [a, b] = [literales(nodo.left), literales(nodo.right)];
    return a.length === 1 && b.length === 1 ? [a[0]! + b[0]!] : [];
  }
  return [];
}

function mensajesDe(dir: string, salida = new Map<string, string>()): Map<string, string> {
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, entrada.name);
    if (entrada.isDirectory()) mensajesDe(ruta, salida);
    else if (/\.ts$/.test(entrada.name) && !/\.test\.ts$/.test(entrada.name)) {
      const texto = fs.readFileSync(ruta, "utf8");
      if (!texto.includes("fail(")) continue;
      const visitar = (n: ts.Node): void => {
        if (ts.isCallExpression(n) && n.expression.getText() === "fail" && n.arguments[1]) {
          for (const m of literales(n.arguments[1])) salida.set(m, ruta);
        }
        ts.forEachChild(n, visitar);
      };
      visitar(ts.createSourceFile(ruta, texto, ts.ScriptTarget.Latest, true));
    }
  }
  return salida;
}

describe("los errores de la API salen en español", () => {
  it("ningún mensaje literal de fail() queda en portugués", () => {
    const mensajes = mensajesDe(path.join(process.cwd(), "app/api"));
    expect(mensajes.size).toBeGreaterThan(500);
    const sobran = [...mensajes].filter(([m]) => SOLO_PORTUGUES.test(traduzir(m, "es")));
    expect(sobran.map(([m, ruta]) => `${ruta}: ${m}`)).toEqual([]);
  }, 60_000);

  it("los que llevan datos adentro también", () => {
    expect(mensagemParaQuemLe("Meta Ads recusou o token de acesso. Gere um novo em Configurações › Meta Ads.")).toBe(
      "Meta Ads rechazó el token de acceso. Genera uno nuevo en Configuración › Meta Ads.",
    );
    expect(mensagemParaQuemLe('Já existe um material chamado "Precios". Escolha outro nome.')).toBe(
      'Ya existe un material llamado "Precios". Elige otro nombre.',
    );
  });

  it("lo que ya está en español pasa igual", () => {
    expect(mensagemParaQuemLe("No pude guardar la foto.")).toBe("No pude guardar la foto.");
  });
});
