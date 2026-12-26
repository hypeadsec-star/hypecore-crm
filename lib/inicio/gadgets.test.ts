import { describe, expect, it } from "vitest";

import {
  cliquesPeloCtr,
  IDS_DE_GADGET,
  alternarOculto,
  gadgetsDoPapel,
  largurasDeGasto,
  lerPreferencia,
  moldarCanais,
  moldarFunil,
  momentoDoDia,
  montarAgendaDeHoje,
  moverGadget,
  numeroCompacto,
  ordenarGadgets,
  somarCampanhas,
  ultimosSeteDias,
  custoPorLead,
  ultimosDias,
} from "./gadgets";

describe("gadgetsDoPapel", () => {
  it("viewer não vê nenhum gadget (o painel exige agent)", () => {
    expect(gadgetsDoPapel("viewer")).toEqual([]);
  });
  it("agent vê funil, conversas e agenda — nunca anúncios, redes nem agente de IA", () => {
    expect(gadgetsDoPapel("agent")).toEqual(["funil", "conversas", "agenda"]);
  });
  it("manager e admin veem todos", () => {
    expect(gadgetsDoPapel("manager")).toEqual([...IDS_DE_GADGET]);
    expect(gadgetsDoPapel("admin")).toEqual([...IDS_DE_GADGET]);
  });
  it("admin de plataforma vê todos, qualquer que seja o papel", () => {
    expect(gadgetsDoPapel("viewer", true)).toEqual([...IDS_DE_GADGET]);
  });
});

describe("preferência", () => {
  it("lixo, JSON quebrado e null viram a preferência vazia", () => {
    for (const bruto of [null, undefined, "", "{", "42", "null", '"x"']) {
      expect(lerPreferencia(bruto)).toEqual({ ordem: [], ocultos: [] });
    }
  });
  it("descarta ids desconhecidos e repetidos", () => {
    const p = lerPreferencia(JSON.stringify({ ordem: ["agenda", "x", "agenda", 3], ocultos: ["funil", "zzz"] }));
    expect(p).toEqual({ ordem: ["agenda"], ocultos: ["funil"] });
  });
  it("a ordem guardada vem primeiro e o gadget novo entra no fim", () => {
    const disp = gadgetsDoPapel("manager");
    expect(ordenarGadgets(disp, { ordem: ["agenda", "funil"], ocultos: [] })).toEqual([
      "agenda",
      "funil",
      "publicidade",
      "redes",
      "conversas",
      "agente",
    ]);
  });
  it("gadget que o papel não vê nunca entra, mesmo guardado na ordem", () => {
    const disp = gadgetsDoPapel("agent");
    expect(ordenarGadgets(disp, { ordem: ["publicidade", "agenda"], ocultos: [] })).toEqual([
      "agenda",
      "funil",
      "conversas",
    ]);
  });
  it("mover troca com o vizinho e não passa das pontas", () => {
    const o = ["funil", "agenda", "conversas"] as const;
    expect(moverGadget(o, "agenda", -1)).toEqual(["agenda", "funil", "conversas"]);
    expect(moverGadget(o, "funil", -1)).toEqual([...o]);
    expect(moverGadget(o, "conversas", 1)).toEqual([...o]);
  });
  it("alternar oculto liga e desliga", () => {
    const a = alternarOculto({ ordem: [], ocultos: [] }, "redes");
    expect(a.ocultos).toEqual(["redes"]);
    expect(alternarOculto(a, "redes").ocultos).toEqual([]);
  });
});

describe("somarCampanhas", () => {
  it("coluna sem nenhum valor medido fica null, não zero", () => {
    const t = somarCampanhas([
      { gasto: 10, impressoes: 100, cliques: null, resultados: null },
      { gasto: 5.5, impressoes: null, cliques: null, resultados: 2 },
    ]);
    expect(t).toEqual({ gasto: 15.5, impressoes: 100, cliques: null, resultados: 2 });
  });
  it("sem campanhas, tudo null", () => {
    expect(somarCampanhas([])).toEqual({ gasto: null, impressoes: null, cliques: null, resultados: null });
  });
  it("zero medido é zero, não ausência", () => {
    expect(somarCampanhas([{ gasto: 0, impressoes: 0, cliques: 0, resultados: 0 }]).gasto).toBe(0);
  });
});

describe("largurasDeGasto", () => {
  it("a maior é 100 e as outras são proporcionais, na mesma moeda", () => {
    const l = largurasDeGasto([
      { plataforma: "meta", moeda: "USD", gasto: 200 },
      { plataforma: "google", moeda: "USD", gasto: 50 },
      { plataforma: "tiktok", moeda: "USD", gasto: 0 },
      { plataforma: "linkedin", moeda: null, gasto: null },
    ]);
    expect(l).toEqual({ meta: 100, google: 25, tiktok: 0, linkedin: null });
  });
  it("outra moeda fica sem barra em vez de comparar 100 USD com 100 BRL", () => {
    const l = largurasDeGasto([
      { plataforma: "meta", moeda: "USD", gasto: 100 },
      { plataforma: "google", moeda: "BRL", gasto: 90 },
    ]);
    expect(l.meta).toBe(100);
    expect(l.google).toBeNull();
  });
  it("gasto pequeno ainda ganha uma barra visível", () => {
    const l = largurasDeGasto([
      { plataforma: "meta", moeda: "USD", gasto: 1000 },
      { plataforma: "google", moeda: "USD", gasto: 1 },
    ]);
    expect(l.google).toBe(3);
  });
  it("sem nada medido, nenhuma barra", () => {
    expect(largurasDeGasto([])).toEqual({ meta: null, google: null, tiktok: null, linkedin: null });
  });
});

describe("ultimosSeteDias", () => {
  it("termina ontem e cobre sete dias", () => {
    expect(ultimosSeteDias(new Date("2026-12-13T15:00:00Z"))).toEqual({ de: "2026-12-06", ate: "2026-12-12" });
  });
});

describe("moldarFunil", () => {
  const etapas = [
    { id: "a", nome: "Novo", quantidade: 20, ganho: false, perdido: false },
    { id: "b", nome: "Em contato", quantidade: 10, ganho: false, perdido: false },
    { id: "c", nome: "Proposta", quantidade: 0, ganho: false, perdido: false },
    { id: "d", nome: "Ganho", quantidade: 4, ganho: true, perdido: false },
    { id: "e", nome: "Perdido", quantidade: 3, ganho: false, perdido: true },
  ];
  it("largura relativa à maior etapa; vazia fica 0", () => {
    const f = moldarFunil(etapas);
    expect(f.map((e) => e.largura)).toEqual([100, 50, 0, 20, 15]);
  });
  it("la barra es relativa a la etapa mayor y no inventa tasas de paso", () => {
    const f = moldarFunil([
      { id: "x", nome: "A", quantidade: 2, ganho: false, perdido: false },
      { id: "y", nome: "B", quantidade: 4, ganho: false, perdido: false },
    ]);
    expect(f.map((e) => e.largura)).toEqual([50, 100]);
    expect(f[1]).not.toHaveProperty("passagem");
  });
  it("funil sem etapas é lista vazia", () => {
    expect(moldarFunil([])).toEqual([]);
  });
});

describe("montarAgendaDeHoje", () => {
  const fuso = "America/Guayaquil"; // UTC-5, sem horário de verão
  const agora = new Date("2026-12-13T15:00:00Z"); // 10:00 local, dia 13
  it("só entra o que é de hoje no fuso da organização, atrasadas primeiro, depois por horário", () => {
    const itens = montarAgendaDeHoje(
      [
        { id: "1", titulo: "Consulta", inicio: "2026-12-13T20:00:00Z", contato: "Ana" },
        { id: "2", titulo: "Amanhã", inicio: "2026-12-14T20:00:00Z", contato: null },
        // 02:00Z de 14/12 ainda é 21:00 do dia 13 em Guayaquil: é de hoje.
        { id: "3", titulo: "Noite", inicio: "2026-12-14T02:00:00Z", contato: null },
      ],
      [
        { id: "t1", title: "Ligar", due_date: "2026-12-13T14:00:00Z" },
        { id: "t2", title: "Atrasada", due_date: "2026-12-10T14:00:00Z" },
        { id: "t3", title: "Futura", due_date: "2026-12-20T14:00:00Z" },
        { id: "t4", title: "Sem prazo", due_date: null },
      ],
      agora,
      fuso,
    );
    expect(itens.map((i) => i.titulo)).toEqual(["Atrasada", "Ligar", "Ana", "Noite"]);
    expect(itens[0]?.atrasada).toBe(true);
    expect(itens[2]?.detalhe).toBe("Consulta");
  });
  it("respeita o limite", () => {
    const citas = Array.from({ length: 8 }, (_, i) => ({
      id: String(i),
      titulo: `c${i}`,
      inicio: `2026-12-13T${String(16 + i).padStart(2, "0")}:00:00Z`,
      contato: null,
    }));
    expect(montarAgendaDeHoje(citas, [], agora, fuso, 5)).toHaveLength(5);
  });
  it("data ilegível não derruba", () => {
    expect(montarAgendaDeHoje([{ id: "x", titulo: "t", inicio: "lixo", contato: null }], [], agora, fuso)).toEqual([]);
  });
});

describe("moldarCanais", () => {
  const rot = (t: string | null) => t ?? "Canal";
  it("tira arquivados e vazios, ordena e dá a barra relativa ao maior", () => {
    const b = moldarCanais(
      [
        { channel_session_id: "1", channel_name: "Ventas", channel: "whatsapp", is_archived: false, conversations_handled: 10 },
        { channel_session_id: "2", channel_name: null, channel: "instagram", is_archived: false, conversations_handled: 40 },
        { channel_session_id: "3", channel_name: "Velho", channel: "whatsapp", is_archived: true, conversations_handled: 99 },
        { channel_session_id: "4", channel_name: "Vazio", channel: "whatsapp", is_archived: false, conversations_handled: 0 },
      ],
      rot,
    );
    expect(b.map((x) => [x.rotulo, x.largura])).toEqual([
      ["instagram", 100],
      ["Ventas", 25],
    ]);
  });
});

describe("formatação", () => {
  it("numeroCompacto devolve — para ausente", () => {
    expect(numeroCompacto(null, "es")).toBe("—");
    expect(numeroCompacto(1500, "en")).toBe("1.5K");
  });
  it("momentoDoDia usa o fuso da organização, não o do servidor", () => {
    const instante = new Date("2026-12-13T03:00:00Z");
    expect(momentoDoDia(instante, "America/Guayaquil")).toBe("noite"); // 22:00
    expect(momentoDoDia(instante, "Asia/Tokyo")).toBe("tarde"); // 12:00
    expect(momentoDoDia(new Date("2026-12-13T13:00:00Z"), "America/Guayaquil")).toBe("manha"); // 08:00
  });
});

describe("costo por lead", () => {
  it("divide el gasto entre los leads de anuncio; sin leads o sin gasto no hay número", () => {
    expect(custoPorLead(15, 3)).toBe(5);
    expect(custoPorLead(15, 0)).toBeNull();
    expect(custoPorLead(null, 3)).toBeNull();
  });
  it("el período de 30 días termina ayer y tiene 30 días", () => {
    expect(ultimosDias(30, new Date("2026-12-25T15:00:00Z"))).toEqual({ de: "2026-11-25", ate: "2026-12-24" });
  });
});

describe("cliquesPeloCtr", () => {
  it("recupera a contagem inteira e respeita o ausente", () => {
    expect(cliquesPeloCtr(1900, 2.105263)).toBe(40);
    expect(cliquesPeloCtr(1900, null)).toBeNull();
    expect(cliquesPeloCtr(null, 2)).toBeNull();
  });
});
