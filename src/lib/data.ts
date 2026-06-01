// Data layer: Supabase CRUD + Realtime + mappers between DB rows (UUIDs)
// and the existing UI shapes (numeric IDs) used in src/routes/index.tsx.

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// ---------- DB row types ----------
export type PerfilRow = Database["public"]["Tables"]["perfis"]["Row"];
export type AnimalRow = Database["public"]["Tables"]["animais"]["Row"];
export type LeilaoRow = Database["public"]["Tables"]["leiloes"]["Row"];
export type LanceRow = Database["public"]["Tables"]["lances"]["Row"];

// ---------- UUID <-> numeric ID mapping ----------
const uuidToNum = new Map<string, number>();
const numToUuid = new Map<number, string>();

function hashUuid(uuid: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < uuid.length; i++) {
    h ^= uuid.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function numIdFor(uuid: string): number {
  const cached = uuidToNum.get(uuid);
  if (cached != null) return cached;
  let n = hashUuid(uuid);
  while (numToUuid.has(n)) n = (n + 1) >>> 0;
  uuidToNum.set(uuid, n);
  numToUuid.set(n, uuid);
  return n;
}

export function uuidFromNumId(n: number): string | undefined {
  return numToUuid.get(n);
}

// ---------- UI shapes (mirror the types in routes/index.tsx) ----------
export type AnimalUI = {
  id: number;
  name: string;
  breed: string;
  age: number;
  weight: number;
  price: number;
  image: string;
  location: string;
  seller: string;
  sellerId?: number;
  farm: string;
  description: string;
  health: { vaccines: string[]; medications: string[]; notes: string };
  status: "cadastrado" | "em_leilao" | "vendido" | "nao_listado" | "finalizado";
  auctionId?: number;
  auctionEndsAt?: number;
  auctionDurationDays?: number;
};

export type AuctionUI = {
  id: number;
  animalId: number;
  startDate: number;
  endDate: number;
  startingPrice: number;
  status: "ativo" | "finalizado" | "cancelado";
};

export type BidUI = {
  id: number;
  userId: number;
  animalId: number;
  auctionId?: number;
  value: number;
  amount: number;
  createdAt: number;
  status: "em leilão" | "arrematado" | "perdido";
  paid: boolean;
};

// ---------- Mapping helpers ----------
function mapAnimal(row: AnimalRow, sellerName: string, leilao?: LeilaoRow): AnimalUI {
  const fotos = (row.fotos ?? []) as string[];
  const lanceMin = Number(row.lance_minimo ?? 0);
  const status = (row.status as AnimalUI["status"]) ?? "cadastrado";
  const auctionEndsAt = leilao ? new Date(leilao.data_fim).getTime() : undefined;
  const auctionDurationDays = leilao
    ? Math.max(
        1,
        Math.round(
          (new Date(leilao.data_fim).getTime() - new Date(leilao.data_inicio).getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      )
    : undefined;
  return {
    id: numIdFor(row.id),
    name: row.identificacao,
    breed: row.raca ?? "",
    age: row.idade ?? 0,
    weight: row.peso ?? 0,
    price: leilao ? Number(leilao.valor_lance_atual ?? 0) || lanceMin : lanceMin,
    image: fotos[0] ?? "",
    location: "",
    seller: sellerName,
    sellerId: numIdFor(row.produtor_id),
    farm: "",
    description: "",
    health: { vaccines: [], medications: [], notes: "" },
    status,
    auctionId: leilao ? numIdFor(leilao.id) : undefined,
    auctionEndsAt,
    auctionDurationDays,
  };
}

function mapAuction(row: LeilaoRow, lanceMinimo: number): AuctionUI {
  const status = (row.status as AuctionUI["status"]) ?? "ativo";
  return {
    id: numIdFor(row.id),
    animalId: numIdFor(row.animal_id),
    startDate: new Date(row.data_inicio).getTime(),
    endDate: new Date(row.data_fim).getTime(),
    startingPrice: lanceMinimo,
    status,
  };
}

function mapBid(row: LanceRow, animalUuid: string | undefined): BidUI {
  const value = Number(row.valor);
  return {
    id: numIdFor(row.id),
    userId: numIdFor(row.comprador_id),
    animalId: animalUuid ? numIdFor(animalUuid) : 0,
    auctionId: numIdFor(row.leilao_id),
    value,
    amount: value,
    createdAt: new Date(row.created_at ?? Date.now()).getTime(),
    status: "em leilão",
    paid: false,
  };
}

// ---------- loadAll ----------
export type LoadAllResult = {
  animalsUI: AnimalUI[];
  auctionsUI: AuctionUI[];
  bidsUI: BidUI[];
  leilaoIdToAnimalUuid: Map<string, string>;
};

export async function loadAll(): Promise<LoadAllResult> {
  const [animaisRes, leiloesRes, lancesRes, perfisRes] = await Promise.all([
    supabase.from("animais").select("*").order("created_at", { ascending: false }),
    supabase.from("leiloes").select("*"),
    supabase.from("lances").select("*").order("created_at", { ascending: false }),
    supabase.from("perfis").select("*"),
  ]);
  if (animaisRes.error) throw animaisRes.error;
  if (leiloesRes.error) throw leiloesRes.error;
  if (lancesRes.error) throw lancesRes.error;
  if (perfisRes.error) throw perfisRes.error;

  const animais = animaisRes.data ?? [];
  const leiloes = leiloesRes.data ?? [];
  const lances = lancesRes.data ?? [];
  const perfis = perfisRes.data ?? [];

  const perfilById = new Map(perfis.map((p) => [p.id, p]));
  const leilaoByAnimal = new Map<string, LeilaoRow>();
  const leilaoIdToAnimalUuid = new Map<string, string>();
  for (const l of leiloes) {
    leilaoIdToAnimalUuid.set(l.id, l.animal_id);
    const prev = leilaoByAnimal.get(l.animal_id);
    // prefer ativo, else most recent data_inicio
    if (!prev) leilaoByAnimal.set(l.animal_id, l);
    else if (prev.status !== "ativo" && l.status === "ativo") leilaoByAnimal.set(l.animal_id, l);
  }

  const animalByUuid = new Map(animais.map((a) => [a.id, a]));
  const animalsUI: AnimalUI[] = animais.map((a) => {
    const sellerName = perfilById.get(a.produtor_id)?.nome ?? "Produtor";
    return mapAnimal(a, sellerName, leilaoByAnimal.get(a.id));
  });

  const auctionsUI: AuctionUI[] = leiloes.map((l) => {
    const a = animalByUuid.get(l.animal_id);
    return mapAuction(l, Number(a?.lance_minimo ?? 0));
  });

  const bidsUI: BidUI[] = lances.map((b) => mapBid(b, leilaoIdToAnimalUuid.get(b.leilao_id)));

  return { animalsUI, auctionsUI, bidsUI, leilaoIdToAnimalUuid };
}

// ---------- Mutations ----------
export async function atualizarPerfil(
  userUuid: string,
  patch: Partial<Pick<PerfilRow, "nome" | "tipo_usuario" | "cpf_cnpj" | "telefone">>,
): Promise<void> {
  const { error } = await supabase.from("perfis").update(patch).eq("id", userUuid);
  if (error) throw error;
}

export async function criarAnimalComLeilao(input: {
  produtorId: string;
  identificacao: string;
  raca?: string;
  idade?: number;
  peso?: number;
  lance_minimo?: number;
  fotos?: string[];
}): Promise<void> {
  const { error } = await supabase.from("animais").insert({
    produtor_id: input.produtorId,
    identificacao: input.identificacao,
    raca: input.raca ?? null,
    idade: input.idade ?? null,
    peso: input.peso ?? null,
    lance_minimo: input.lance_minimo ?? 0,
    fotos: input.fotos ?? [],
    status: "cadastrado",
  });
  if (error) throw error;
}

// Place an existing animal into auction by creating a leilao row and
// flipping the animal status to em_leilao.
export async function listarLeilaoExistente(
  animalNumId: number,
  durationDays: number,
  _startingPrice: number,
): Promise<void> {
  const animalUuid = uuidFromNumId(animalNumId);
  if (!animalUuid) throw new Error("Animal não encontrado");
  const now = new Date();
  const end = new Date(now.getTime() + Math.max(1, durationDays) * 24 * 60 * 60 * 1000);
  const { error: insErr } = await supabase.from("leiloes").insert({
    animal_id: animalUuid,
    data_inicio: now.toISOString(),
    data_fim: end.toISOString(),
    status: "ativo",
    valor_lance_atual: 0,
  });
  if (insErr) throw insErr;
  const { error: updErr } = await supabase
    .from("animais")
    .update({ status: "em_leilao" })
    .eq("id", animalUuid);
  if (updErr) throw updErr;
}

export async function darLance(
  auctionNumId: number,
  userUuid: string,
  amount: number,
): Promise<void> {
  const leilaoUuid = uuidFromNumId(auctionNumId);
  if (!leilaoUuid) throw new Error("Leilão não encontrado");
  const { error } = await supabase.from("lances").insert({
    leilao_id: leilaoUuid,
    comprador_id: userUuid,
    valor: amount,
  });
  if (error) throw error;
}

export async function finalizarLeilao(
  animalNumId: number,
  auctionNumId?: number,
): Promise<void> {
  const animalUuid = uuidFromNumId(animalNumId);
  if (animalUuid) {
    const { error } = await supabase
      .from("animais")
      .update({ status: "vendido" })
      .eq("id", animalUuid);
    if (error) throw error;
  }
  if (auctionNumId != null) {
    const leilaoUuid = uuidFromNumId(auctionNumId);
    if (leilaoUuid) {
      const { error } = await supabase
        .from("leiloes")
        .update({ status: "finalizado" })
        .eq("id", leilaoUuid);
      if (error) throw error;
    }
  }
}
