import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { AVATARES_DE_AGENTE, ehAvatarValido, urlDoAvatar } from "./avatares";

describe("galeria de fotos dos agentes", () => {
  it("toda foto da lista tem o arquivo em public/avatares", () => {
    for (const a of AVATARES_DE_AGENTE) {
      expect(existsSync(join(process.cwd(), "public", "avatares", `${a.id}.jpg`)), a.id).toBe(true);
    }
  });
  it("todo id respeita o CHECK da coluna (migration 9521)", () => {
    for (const a of AVATARES_DE_AGENTE) expect(a.id).toMatch(/^[a-z]{2,24}$/);
  });
  it("id fora da galeria não vira URL", () => {
    expect(urlDoAvatar("sofia")).toBe("/avatares/sofia.jpg");
    expect(urlDoAvatar("../x")).toBeNull();
    expect(urlDoAvatar(null)).toBeNull();
    expect(ehAvatarValido("https://x")).toBe(false);
  });
});
