// Data layer: Supabase CRUD + Realtime + mappers between DB rows (UUIDs)
// and the existing UI shapes (numeric IDs) used in src/routes/index.tsx.

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// ---------- DB row types ----------
export type PerfilRow = Database["public"]["Tables"]["perfis"]["Row"];
export type AnimalRow = Database["public"]["Tables"]["animais"]["Row"];
export type LeilaoRow = Database["public"]["Tables"]["leiloes"]["Row"];
export type LanceRow = Database["public"]["Tables"]["lances"]["Row"];

// ---------- UUID <-> numeric ID mapping (deterministic hash) ----------
// The UI was built on numeric IDs. We expose a stable positive int derived
// from each UUID and keep a reverse map so mutations can look the UUID up.
const uuidToNum = new Map<string, number>();
const numToUuid = new Map<number, string>();

function hashUuid(uuid: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < uuid.length; i++) {
    h ^= uuid.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0; // positive 32-bit int
}

export function numericId(uuid: string): number {
  const cached = uuidToNum.get(uuid);
  if (cached != null) return cached;
  let n = hashUuid(uuid);
  while (numToUuid.has(n)) n = (n + 1) >>> 0; // resolve rare collision
  uuidToNum.set(uuid, n);
  numToUuid.set(n, uuid);
  return n;
}

export function uuidFromNumeric(n: number): string | undefined {
  return numToUuid.get(n);
}

// ---------- Mappers ----------
export type AnimalMapped = {
  id: number;
  uuid: string;
  name: string;
  breed: string;
  age: number;
  weight: number;
  price: number; // lance_minimo
  image: string;
  status: AnimalRow["status"];
  sellerId: number;
  sellerUuid: string;
  fotos: string[];
};

export function mapAnimal(row: AnimalRow): AnimalMapped {
  const fotos = (row.fotos ?? []) as string[];
  return {
    id: numericId(row.id),
    uuid: row.id,
    name: row.identificacao,
    breed: row.raca ?? "",
    age: row.idade ?? 0,
    weight: row.peso ?? 0,
    price: Number(row.lance_minimo ?? 0),
    image: fotos[0] ?? "",
    status: row.status,
    sellerId: numericId(row.produtor_id),
    sellerUuid: row.produtor_id,
    fotos,
  };
}

export type LeilaoMapped = {
  id: number;
  uuid: string;
  animalId: number;
  animalUuid: string;
  startDate: number;
  endDate: number;
  currentBid: number;
  status: LeilaoRow["status"];
};

export function mapLeilao(row: LeilaoRow): LeilaoMapped {
  return {
    id: numericId(row.id),
    uuid: row.id,
    animalId: numericId(row.animal_id),
    animalUuid: row.animal_id,
    startDate: new Date(row.data_inicio).getTime(),
    endDate: new Date(row.data_fim).getTime(),
    currentBid: Number(row.valor_lance_atual ?? 0),
    status: row.status,
  };
}

export type LanceMapped = {
  id: number;
  uuid: string;
  leilaoId: number;
  leilaoUuid: string;
  userId: number;
  userUuid: string;
  value: number;
  createdAt: number;
};

export function mapLance(row: LanceRow): LanceMapped {
  return {
    id: numericId(row.id),
    uuid: row.id,
    leilaoId: numericId(row.leilao_id),
    leilaoUuid: row.leilao_id,
    userId: numericId(row.comprador_id),
    userUuid: row.comprador_id,
    value: Number(row.valor),
    createdAt: new Date(row.created_at ?? Date.now()).getTime(),
  };
}

export type PerfilMapped = {
  id: number;
  uuid: string;
  nome: string;
  tipo: PerfilRow["tipo_usuario"];
  cpfCnpj: string | null;
  telefone: string | null;
};

export function mapPerfil(row: PerfilRow): PerfilMapped {
  return {
    id: numericId(row.id),
    uuid: row.id,
    nome: row.nome,
    tipo: row.tipo_usuario,
    cpfCnpj: row.cpf_cnpj,
    telefone: row.telefone,
  };
}

// ---------- Perfis ----------
export async function getPerfil(userId: string): Promise<PerfilMapped | null> {
  const { data, error } = await supabase
    .from("perfis")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapPerfil(data) : null;
}

export async function updatePerfil(
  userId: string,
  patch: Partial<Pick<PerfilRow, "nome" | "tipo_usuario" | "cpf_cnpj" | "telefone">>,
): Promise<PerfilMapped> {
  const { data, error } = await supabase
    .from("perfis")
    .update(patch)
    .eq("id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return mapPerfil(data);
}

// ---------- Animais ----------
export async function listAnimais(): Promise<AnimalMapped[]> {
  const { data, error } = await supabase
    .from("animais")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapAnimal);
}

export async function createAnimal(input: {
  produtor_id: string;
  identificacao: string;
  raca?: string;
  idade?: number;
  peso?: number;
  lance_minimo?: number;
  fotos?: string[];
  status?: AnimalRow["status"];
}): Promise<AnimalMapped> {
  const { data, error } = await supabase
    .from("animais")
    .insert({
      produtor_id: input.produtor_id,
      identificacao: input.identificacao,
      raca: input.raca ?? null,
      idade: input.idade ?? null,
      peso: input.peso ?? null,
      lance_minimo: input.lance_minimo ?? 0,
      fotos: input.fotos ?? [],
      status: input.status ?? "cadastrado",
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapAnimal(data);
}

export async function updateAnimal(
  animalUuid: string,
  patch: Partial<
    Pick<AnimalRow, "identificacao" | "raca" | "idade" | "peso" | "lance_minimo" | "fotos" | "status">
  >,
): Promise<AnimalMapped> {
  const { data, error } = await supabase
    .from("animais")
    .update(patch)
    .eq("id", animalUuid)
    .select("*")
    .single();
  if (error) throw error;
  return mapAnimal(data);
}

export async function deleteAnimal(animalUuid: string): Promise<void> {
  const { error } = await supabase.from("animais").delete().eq("id", animalUuid);
  if (error) throw error;
}

// ---------- Leilões ----------
export async function listLeiloes(): Promise<LeilaoMapped[]> {
  const { data, error } = await supabase.from("leiloes").select("*");
  if (error) throw error;
  return (data ?? []).map(mapLeilao);
}

export async function createLeilao(input: {
  animal_id: string;
  data_inicio: Date;
  data_fim: Date;
  status?: LeilaoRow["status"];
}): Promise<LeilaoMapped> {
  const { data, error } = await supabase
    .from("leiloes")
    .insert({
      animal_id: input.animal_id,
      data_inicio: input.data_inicio.toISOString(),
      data_fim: input.data_fim.toISOString(),
      status: input.status ?? "ativo",
      valor_lance_atual: 0,
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapLeilao(data);
}

export async function updateLeilao(
  leilaoUuid: string,
  patch: Partial<Pick<LeilaoRow, "data_inicio" | "data_fim" | "status" | "valor_lance_atual">>,
): Promise<LeilaoMapped> {
  const { data, error } = await supabase
    .from("leiloes")
    .update(patch)
    .eq("id", leilaoUuid)
    .select("*")
    .single();
  if (error) throw error;
  return mapLeilao(data);
}

// ---------- Lances ----------
export async function listLances(): Promise<LanceMapped[]> {
  const { data, error } = await supabase
    .from("lances")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapLance);
}

export async function createLance(input: {
  leilao_id: string;
  comprador_id: string;
  valor: number;
}): Promise<LanceMapped> {
  const { data, error } = await supabase
    .from("lances")
    .insert({
      leilao_id: input.leilao_id,
      comprador_id: input.comprador_id,
      valor: input.valor,
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapLance(data);
}

// ---------- Realtime ----------
export function subscribeLancesRealtime(onInsert: (lance: LanceMapped) => void) {
  const channel = supabase
    .channel("realtime-lances")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "lances" },
      (payload) => onInsert(mapLance(payload.new as LanceRow)),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeLeiloesRealtime(onUpdate: (leilao: LeilaoMapped) => void) {
  const channel = supabase
    .channel("realtime-leiloes")
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "leiloes" },
      (payload) => onUpdate(mapLeilao(payload.new as LeilaoRow)),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
