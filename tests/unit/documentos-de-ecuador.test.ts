import { describe, expect, it } from "vitest";

import { normalizeCnpj } from "@/lib/crm-b2b/normalize";
import { isValidRucEc } from "@/lib/legal/perfil-do-pais";
import { combinarInterfaces, lerInterface } from "@/lib/navigation/interface";
import { somDoAviso } from "@/lib/notifications/sons-da-org";

describe("RUC de Ecuador", () => {
  it.each([
    ["1710034065001", true], // persona natural: cédula válida + 001
    ["1710034064001", false], // verificador de la cédula errado
    ["1790016919001", true], // sociedad privada
    ["1760001550001", true], // entidad pública
    ["1710034065000", false], // establecimiento 000 no existe
    ["9910034065001", false], // provincia inexistente
  ])("%s → %s", (ruc, ok) => expect(isValidRucEc(ruc)).toBe(ok));
  it("la empresa guarda el RUC sin separadores y sigue aceptando el documento de siempre", () => {
    expect(normalizeCnpj("1790016919-001")).toBe("1790016919001");
    expect(normalizeCnpj("11.222.333/0001-81")).toBe("11222333000181");
    expect(normalizeCnpj("171003406500")).toBeNull();
  });
});

describe("menú fijo de la empresa", () => {
  it("sobrevive a la lectura y a la combinación, y no lo enciende una persona", () => {
    expect(lerInterface({ preset: "completa", menuFijo: true }).settings.menuFijo).toBe(true);
    expect(combinarInterfaces({ preset: "completa", menuFijo: true }, { preset: "simplificada" }).menuFijo).toBe(true);
    expect(combinarInterfaces({ preset: "completa" }, { preset: "completa", menuFijo: true }).menuFijo).toBeUndefined();
  });
});

describe("qué avisos llegan al celular", () => {
  it("cliente esperando y WhatsApp caído sí; el parpadeo de red no", () => {
    expect(somDoAviso({ kind: "cliente_sin_respuesta", ref_kind: "conversation" })).toBe("pessoa");
    expect(somDoAviso({ kind: "qr_rescan", ref_kind: "channel_session" })).toBe("pessoa");
    expect(somDoAviso({ kind: "channel_number_alert", ref_kind: "channel_session", severity: "critical" })).toBe("pessoa");
    expect(somDoAviso({ kind: "channel_number_alert", ref_kind: "channel_session", severity: "warn" })).toBeNull();
  });
});
