import { supabase } from "@/integrations/supabase/client";

// Maps DB uuids <-> numeric ids used by the existing UI components
const numByUuid = new Map<string, number>();
const uuidByNum = new Map<number, string>();
let nextNum = 1;

export function numIdFor(uuid: string): number {
  const c = numByUuid.get(uuid);
  if (c !== undefined) return c;
  const n = nextNum++;
  numByUuid.set(uuid, n);
  uuidByNum.set(n, uuid);
  return n;
}

export function uuidFor(num: number): string | undefined {
  return uuidByNum.get(num);
}

// Shapes (kept compatible with src/routes/index.tsx types)
export type AnimalRow = {
  id: string;
  produtor_id: string;
  identificacao: string;
  raca: string | null;
  idade: number | null;
  peso: number | null;
  lance_minimo: number | string | null;
  status: string | null;
  fotos: string[] | null;
};
export type LeilaoRow = {
  id: string;
  animal_id: string;
  data_inicio: string;
  data_fim: string;
  valor_lance_atual: number | string | null;
  status: string | null;
};
export type LanceRow = {
  id: string;
  leilao_id: string;
  comprador_id: string;
  valor: number | string;
  created_at: string | null;
};
export type PerfilRow = {
  id: string;
  nome: string;
  tipo_usuario: string | null;
  cpf_cnpj: string | null;
  telefone: string | null;
};

type AnimalUI = {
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

type BidUI = {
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

type AuctionUI = {
  id: number;
  animalId: number;
  startDate: number;
  endDate: number;
  startingPrice: number;
  status: "ativo" | "finalizado" | "cancelado";
};

export function mapAnimal(a: AnimalRow, leilao: LeilaoRow | undefined, perfilNome: string | undefined): AnimalUI {
  const min = Number(a.lance_minimo ?? 0);
  const cur = leilao ? Number(leilao.valor_lance_atual ?? 0) : 0;
  const status: AnimalUI["status"] =
    a.status === "vendido"
      ? "vendido"
      : leilao && leilao.status === "ativo"
        ? "em_leilao"
        : leilao && leilao.status === "finalizado"
          ? "vendido"
          : "cadastrado";
  return {
    id: numIdFor(a.id),
    name: a.identificacao,
    breed: a.raca || "Sem raça",
    age: a.idade ?? 0,
    weight: a.peso ?? 0,
    price: cur > 0 ? cur : min,
    image: (a.fotos && a.fotos[0]) || "",
    location: "—",
    seller: perfilNome || "Produtor",
    sellerId: numIdFor(a.produtor_id),
    farm: "Fazenda própria",
    description: "",
    health: { vaccines: [], medications: [], notes: "" },
    status,
    auctionId: leilao ? numIdFor(leilao.id) : undefined,
    auctionEndsAt: leilao ? new Date(leilao.data_fim).getTime() : undefined,
    auctionDurationDays: leilao
      ? Math.max(1, Math.round((new Date(leilao.data_fim).getTime() - new Date(leilao.data_inicio).getTime()) / 86400000))
      : undefined,
  };
}

export function mapAuction(l: LeilaoRow): AuctionUI {
  return {
    id: numIdFor(l.id),
    animalId: numIdFor(l.animal_id),
    startDate: new Date(l.data_inicio).getTime(),
    endDate: new Date(l.data_fim).getTime(),
    startingPrice: Number(l.valor_lance_atual ?? 0),
    status: (l.status as AuctionUI["status"]) || "ativo",
  };
}

export function mapBid(b: LanceRow, animalUuid: string): BidUI {
  return {
    id: numIdFor(b.id),
    userId: numIdFor(b.comprador_id),
    animalId: numIdFor(animalUuid),
    auctionId: numIdFor(b.leilao_id),
    value: Number(b.valor),
    amount: Number(b.valor),
    createdAt: b.created_at ? new Date(b.created_at).getTime() : Date.now(),
    status: "em leilão",
    paid: false,
  };
}

// ---------- Loaders ----------
export async function loadAll() {
  const [{ data: animais }, { data: leiloes }, { data: lances }, { data: perfis }] = await Promise.all([
    supabase.from("animais").select("*"),
    supabase.from("leiloes").select("*"),
    supabase.from("lances").select("*").order("created_at", { ascending: false }),
    supabase.from("perfis").select("id,nome"),
  ]);

  const nomeBy = new Map<string, string>();
  (perfis ?? []).forEach((p: any) => nomeBy.set(p.id, p.nome));

  const leilaoByAnimal = new Map<string, LeilaoRow>();
  (leiloes ?? []).forEach((l: LeilaoRow) => {
    // most recent active leilão wins; fallback to any
    const prev = leilaoByAnimal.get(l.animal_id);
    if (!prev || (l.status === "ativo" && prev.status !== "ativo")) leilaoByAnimal.set(l.animal_id, l);
  });

  const animalUuidById = new Map<string, string>();
  (animais ?? []).forEach((a: AnimalRow) => animalUuidById.set(a.id, a.id));

  const leilaoIdToAnimalUuid = new Map<string, string>();
  (leiloes ?? []).forEach((l: LeilaoRow) => leilaoIdToAnimalUuid.set(l.id, l.animal_id));

  const animalsUI = (animais ?? []).map((a: AnimalRow) => mapAnimal(a, leilaoByAnimal.get(a.id), nomeBy.get(a.produtor_id)));
  const auctionsUI = (leiloes ?? []).map(mapAuction);
  const bidsUI = (lances ?? []).map((b: LanceRow) => mapBid(b, leilaoIdToAnimalUuid.get(b.leilao_id) ?? ""));

  return { animalsUI, auctionsUI, bidsUI, leilaoIdToAnimalUuid };
}

// ---------- Mutations ----------
export async function criarAnimalComLeilao(input: {
  produtorId: string;
  identificacao: string;
  raca: string;
  idade: number;
  peso: number;
  lance_minimo: number;
  fotos: string[];
  durationDays?: number;
}) {
  const { data: animal, error: e1 } = await supabase
    .from("animais")
    .insert({
      produtor_id: input.produtorId,
      identificacao: input.identificacao,
      raca: input.raca,
      idade: input.idade,
      peso: input.peso,
      lance_minimo: input.lance_minimo,
      fotos: input.fotos,
      status: input.durationDays ? "em_leilao" : "cadastrado",
    })
    .select()
    .single();
  if (e1) throw new Error(e1.message);

  if (input.durationDays) {
    const start = new Date();
    const end = new Date(start.getTime() + input.durationDays * 86400000);
    const { error: e2 } = await supabase.from("leiloes").insert({
      animal_id: animal.id,
      data_inicio: start.toISOString(),
      data_fim: end.toISOString(),
      valor_lance_atual: 0,
      status: "ativo",
    });
    if (e2) throw new Error(e2.message);
  }
  return animal;
}

export async function listarLeilaoExistente(animalNumId: number, durationDays: number, startingPrice: number) {
  const animalUuid = uuidFor(animalNumId);
  if (!animalUuid) throw new Error("Animal não encontrado");
  const start = new Date();
  const end = new Date(start.getTime() + durationDays * 86400000);
  const { error: e1 } = await supabase
    .from("animais")
    .update({ status: "em_leilao", lance_minimo: startingPrice })
    .eq("id", animalUuid);
  if (e1) throw new Error(e1.message);
  const { error: e2 } = await supabase.from("leiloes").insert({
    animal_id: animalUuid,
    data_inicio: start.toISOString(),
    data_fim: end.toISOString(),
    valor_lance_atual: 0,
    status: "ativo",
  });
  if (e2) throw new Error(e2.message);
}

export async function darLance(leilaoNumId: number, compradorUuid: string, valor: number) {
  const leilaoUuid = uuidFor(leilaoNumId);
  if (!leilaoUuid) throw new Error("Leilão não encontrado");
  const { error } = await supabase
    .from("lances")
    .insert({ leilao_id: leilaoUuid, comprador_id: compradorUuid, valor });
  if (error) throw new Error(error.message);
}

export async function finalizarLeilao(animalNumId: number, leilaoNumId?: number) {
  const animalUuid = uuidFor(animalNumId);
  if (!animalUuid) throw new Error("Animal não encontrado");
  await supabase.from("animais").update({ status: "vendido" }).eq("id", animalUuid);
  if (leilaoNumId) {
    const leilaoUuid = uuidFor(leilaoNumId);
    if (leilaoUuid) await supabase.from("leiloes").update({ status: "finalizado" }).eq("id", leilaoUuid);
  }
}

export async function atualizarPerfil(userUuid: string, patch: { nome?: string; telefone?: string; cpf_cnpj?: string; tipo_usuario?: string }) {
  const { error } = await supabase.from("perfis").update(patch).eq("id", userUuid);
  if (error) throw new Error(error.message);
}
