import { createFileRoute } from "@tanstack/react-router";
import React, { useState, useMemo } from "react";
import logo from "@/assets/agrobov-logo.png";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Agrobov | Leilões de gado" },
      { name: "description", content: "Encontre animais em leilão, acompanhe lances e gerencie seus animais na Agrobov." },
      { property: "og:title", content: "Agrobov | Leilões de gado" },
      { property: "og:description", content: "Encontre animais em leilão, acompanhe lances e gerencie seus animais na Agrobov." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

// ---------- Types ----------
type Tab = "home" | "bids" | "myanimals" | "profile";
type View =
  | { name: "auth" }
  | { name: "tab"; tab: Tab }
  | { name: "detail"; animalId: number }
  | { name: "addAnimal"; animalId?: number; returnTo?: "detail" | "myanimals" }
  | { name: "producerSignup" }
  | { name: "editProfile" }
  | { name: "addCard" }
  | { name: "editCard"; cardId: number }
  | { name: "changePassword" }
  | { name: "purchaseHistory" }
  | { name: "addressForm"; pendingBidId?: number; returnTo?: "detail" | "purchaseHistory" }
  | { name: "shipment"; shipmentId: number };

// Canonical statuses: "cadastrado" | "em_leilao" | "vendido".
// Legacy values ("nao_listado", "finalizado") are kept as aliases so existing UI keeps working.
type AnimalStatus =
  | "cadastrado"
  | "em_leilao"
  | "vendido"
  | "nao_listado"
  | "finalizado";
type Animal = {
  id: number;
  name: string;
  breed: string;
  age: number;
  weight: number;
  sex?: string;
  price: number;
  image: string;
  location: string;
  seller: string;
  sellerId?: number;
  farm: string;
  description: string;
  health: {
    vaccines: string[];
    medications: string[];
    notes: string;
  };
  status: AnimalStatus;
  auctionId?: number;
  auctionEndsAt?: number;
  auctionDurationDays?: number;
};

type AuctionStatus = "ativo" | "finalizado" | "cancelado";
type Auction = {
  id: number;
  animalId: number;
  startDate: number; // epoch ms
  endDate: number;   // epoch ms
  startingPrice: number;
  status: AuctionStatus;
};

type Bid = {
  id: number;
  userId: number;
  animalId: number;
  auctionId?: number;
  value: number;          // canonical bid value
  amount: number;         // legacy alias kept for existing UI
  createdAt: number;      // epoch ms
  status: "em leilão" | "arrematado" | "perdido";
  paid: boolean;
};

type Address = {
  recipientName?: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood?: string;
  city: string;
  state: string;
  zip: string;
};

type ShipmentStatus = "processando" | "enviado" | "entregue";
type Shipment = {
  id: number;
  bidId: number;
  animalId: number;
  userId: number;
  amount: number;
  address: Address;
  status: ShipmentStatus;
  createdAt: number;
};

type User = {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  cpf: string;
  cpfOrCnpj: string;
  createdAt: number;
  city: string;
  state: string;
  avatar: string;
  address: Address;
  isProducer?: boolean;
  cnpj?: string;
  farmName?: string;
  ruralCep?: string;
};

type Card = {
  id: number;
  brand: string;
  last4: string;
  holder: string;
  exp: string;
  number: string;
};

// ---------- Data ----------
const SEED_ANIMALS: Animal[] = ([
  {
    id: 1,
    name: "Touro Nelore",
    breed: "Nelore",
    age: 4,
    weight: 720,
    price: 8500,
    image: "https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=800&q=80",
    location: "Ribeirão Preto, SP",
    seller: "Carlos Mendes",
    farm: "Fazenda Boa Vista",
    description: "Reprodutor puro de origem, excelente padrão racial.",
    health: {
      vaccines: ["Aftosa", "Brucelose", "Raiva"],
      medications: ["Vermífugo (jan/26)"],
      notes: "Animal saudável, sem histórico de doenças.",
    },
  },
  {
    id: 2,
    name: "Vaca Gir",
    breed: "Gir",
    age: 5,
    weight: 540,
    price: 6200,
    image: "https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800&q=80",
    location: "Uberaba, MG",
    seller: "Ana Souza",
    farm: "Fazenda Bela Vista",
    description: "Boa produtora de leite, dócil e adaptada.",
    health: {
      vaccines: ["Aftosa", "Brucelose"],
      medications: ["Antiparasitário"],
      notes: "Produção média de 22L/dia.",
    },
  },
  {
    id: 3,
    name: "Bezerro Angus",
    breed: "Angus",
    age: 1,
    weight: 280,
    price: 4100,
    image: "https://images.unsplash.com/photo-1605191240745-99cef9817be8?w=800&q=80",
    location: "Bagé, RS",
    seller: "João Pereira",
    farm: "Estância Pampas",
    description: "Bezerro de excelente genética para corte.",
    health: {
      vaccines: ["Aftosa", "Clostridioses"],
      medications: [],
      notes: "Recém desmamado.",
    },
  },
  {
    id: 4,
    name: "Touro Brahman",
    breed: "Brahman",
    age: 5,
    weight: 810,
    price: 9800,
    image: "https://images.unsplash.com/photo-1583952077630-66deba554c1d?w=800&q=80",
    location: "Goiânia, GO",
    seller: "Roberto Lima",
    farm: "Fazenda Cerrado",
    description: "Touro rústico, ótimo para cruzamento industrial.",
    health: {
      vaccines: ["Aftosa", "Brucelose", "IBR/BVD"],
      medications: ["Vitamina ADE"],
      notes: "Em ótima condição corporal.",
    },
  },
  {
    id: 5,
    name: "Vaca Hereford",
    breed: "Hereford",
    age: 4,
    weight: 600,
    price: 7300,
    image: "https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?w=800&q=80",
    location: "Castro, PR",
    seller: "Marcos Silva",
    farm: "Sítio Leite Puro",
    description: "Alta produção leiteira, segunda cria.",
    health: {
      vaccines: ["Aftosa", "Brucelose", "Raiva"],
      medications: ["Mineralização"],
      notes: "Produção 30L/dia.",
    },
  },
] as Omit<Animal, "status">[]).map((a) => ({ ...a, status: "em_leilao" as const }));


const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const PRIMARY = "#336A29";

const BREEDS = ["Nelore", "Angus", "Brahman", "Hereford", "Gir", "Guzerá", "Senepol", "Charolês"] as const;
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"] as const;

// ---------- Root ----------
function Index() {
  const [view, setView] = useState<View>({ name: "auth" });
  const [user, setUser] = useState<User | null>(null);
  const [animals, setAnimals] = useState<Animal[]>(SEED_ANIMALS);
  const [bids, setBids] = useState<Bid[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [paidShipmentId, setPaidShipmentId] = useState<number | null>(null);
  const [toast, setToast] = useState<string>("");
  const [deleteAnimalId, setDeleteAnimalId] = useState<number | null>(null);
  const animalToDelete = animals.find((a) => a.id === deleteAnimalId);
  const detailAnimal = view.name === "detail" ? animals.find((a) => a.id === view.animalId) : undefined;

  const ownsAnimal = (a: Animal) => !!user && (a.sellerId != null ? a.sellerId === user.id : a.seller === user.fullName);
  const requestDelete = (id: number) => {
    const animal = animals.find((a) => a.id === id);
    if (animal && ownsAnimal(animal)) setDeleteAnimalId(id);
  };
  const confirmDelete = () => {
    const id = deleteAnimalId;
    if (id == null || !animals.some((a) => a.id === id && ownsAnimal(a))) return;
    setAnimals((all) => all.filter((a) => a.id !== id));
    setAuctions((all) => all.filter((a) => a.animalId !== id));
    setBids((all) => all.filter((b) => b.animalId !== id));
    setShipments((all) => all.filter((s) => s.animalId !== id));
    setPaidShipmentId(null);
    setDeleteAnimalId(null);
    setView({ name: "tab", tab: "myanimals" });
    showToast("Animal excluído.");
  };

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2200);
  };

  const goTab = (tab: Tab) => {
    setPaidShipmentId(null);
    setView({ name: "tab", tab });
  };

  const hasAddress = (u: User | null) => !!(u && u.address && u.address.zip && u.address.street && u.address.city);

  const completePayment = (bidId: number, addr: Address): number | null => {
    const paidBid = bids.find((x) => x.id === bidId);
    setBids((b) =>
      b.map((x) =>
        x.id === bidId ? { ...x, paid: true, status: "arrematado" } : x,
      ),
    );
    if (!paidBid) {
      showToast("Pagamento confirmado!");
      return null;
    }
    setAnimals((all) =>
      all.map((a) =>
        a.id === paidBid.animalId ? { ...a, status: "vendido" } : a,
      ),
    );
    if (paidBid.auctionId) {
      setAuctions((all) =>
        all.map((au) =>
          au.id === paidBid.auctionId ? { ...au, status: "finalizado" } : au,
        ),
      );
    }
    const shipmentId = Date.now();
    const shipment: Shipment = {
      id: shipmentId,
      bidId,
      animalId: paidBid.animalId,
      userId: paidBid.userId,
      amount: paidBid.value,
      address: addr,
      status: "processando",
      createdAt: Date.now(),
    };
    setShipments((s) => [shipment, ...s]);
    setPaidShipmentId(shipmentId);
    showToast("Pagamento confirmado!");
    return shipmentId;
  };


  return (
    <div className="min-h-screen bg-stone-100">

      <div className="mx-auto max-w-md min-h-screen bg-white shadow-xl flex flex-col relative">
        {view.name !== "auth" && (
          <AppHeader
            title={titleFor(view, animals)}
            showBack={view.name !== "tab"}
            onBack={() => setView({ name: "tab", tab: "home" })}
          />
        )}

        <main className="flex-1 pb-20">
          {view.name === "auth" && (
            <AuthScreen
              onAuth={(u) => {
                setUser(u);
                setView({ name: "tab", tab: "home" });
              }}
            />
          )}

          {view.name === "tab" && view.tab === "home" && (
            <HomeScreen
              animals={animals.filter(
                (a) =>
                  a.status === "em_leilao" &&
                  !bids.some((b) => b.animalId === a.id && b.status === "arrematado"),
              )}
              onSelect={(a) => setView({ name: "detail", animalId: a.id })}
              onAddAnimal={() => setView({ name: "addAnimal" })}
            />
          )}

          {view.name === "tab" && view.tab === "bids" && (
            <MyBidsScreen
              bids={bids}
              animals={animals}
              onGoHome={() => setView({ name: "tab", tab: "home" })}
              onSelect={(id) => setView({ name: "detail", animalId: id })}
            />
          )}

          {view.name === "tab" && view.tab === "myanimals" && (
            <MyAnimalsScreen
              user={user}
              animals={animals}
              onAdd={() => setView({ name: "addAnimal" })}
              onEdit={(id) => setView({ name: "addAnimal", animalId: id, returnTo: "myanimals" })}
              onDelete={requestDelete}
              onList={(id, durationDays, startingPrice) => {
                const auctionId = Date.now();
                const startDate = Date.now();
                const endDate = startDate + durationDays * 24 * 60 * 60 * 1000;
                setAuctions((all) => [
                  ...all,
                  {
                    id: auctionId,
                    animalId: id,
                    startDate,
                    endDate,
                    startingPrice,
                    status: "ativo",
                  },
                ]);
                setAnimals((all) =>
                  all.map((a) =>
                    a.id === id
                      ? {
                          ...a,
                          status: "em_leilao",
                          price: startingPrice,
                          auctionId,
                          auctionDurationDays: durationDays,
                          auctionEndsAt: endDate,
                        }
                      : a,
                  ),
                );
                showToast("Animal colocado em leilão!");
              }}
            />
          )}

          {view.name === "tab" && view.tab === "profile" && user && (
            <ProfileScreen
              user={user}
              bids={bids}
              animals={animals}
              onEdit={() => setView({ name: "editProfile" })}
              onGoTab={(t) => setView({ name: "tab", tab: t })}
              onPurchaseHistory={() => setView({ name: "purchaseHistory" })}
              onChangePassword={() => setView({ name: "changePassword" })}
              onChangeEmail={(newEmail) => {
                setUser({ ...user, email: newEmail });
                showToast("E-mail atualizado.");
              }}
              onAvatarChange={(url) => setUser({ ...user, avatar: url })}
              onLogout={() => {
                setUser(null);
                setView({ name: "auth" });
              }}
            />
          )}

          {view.name === "detail" && detailAnimal && (
            <DetailScreen
              animal={detailAnimal}
              isOwner={ownsAnimal(detailAnimal)}
              onEdit={() => setView({ name: "addAnimal", animalId: view.animalId, returnTo: "detail" })}
              onDelete={() => requestDelete(view.animalId)}
              bids={bids}
              currentUserId={user?.id ?? 0}
              paidShipmentId={paidShipmentId}
              onViewShipment={(id) => {
                setPaidShipmentId(null);
                setView({ name: "shipment", shipmentId: id });
              }}
              onBid={(amount) => {
                const animal = animals.find((a) => a.id === view.animalId);
                const newBid: Bid = {
                  id: Date.now(),
                  userId: user?.id ?? 0,
                  animalId: view.animalId,
                  auctionId: animal?.auctionId,
                  value: amount,
                  amount,
                  createdAt: Date.now(),
                  status: "em leilão",
                  paid: false,
                };
                setBids((b) => [newBid, ...b]);
                setAnimals((all) =>
                  all.map((a) =>
                    a.id === view.animalId ? { ...a, price: amount } : a,
                  ),
                );
                showToast("Lance registrado com sucesso!");
                return newBid.id;
              }}
              onEndAuction={() => {
                setAnimals((all) =>
                  all.map((a) =>
                    a.id === view.animalId
                      ? { ...a, status: "vendido", auctionEndsAt: Date.now() }
                      : a,
                  ),
                );
                showToast("Leilão encerrado. Pagamento liberado.");
              }}
              onPaid={(bidId) => {
                if (!hasAddress(user)) {
                  setView({ name: "addressForm", pendingBidId: bidId, returnTo: "detail" });
                  showToast("Cadastre seu endereço para concluir a entrega.");
                  return;
                }
                completePayment(bidId, user!.address);
              }}
            />
          )}

          {view.name === "addAnimal" && (
            user?.isProducer ? (
              <AddAnimalScreen
                key={view.animalId ?? "new"}
                user={user}
                animal={view.animalId == null ? undefined : animals.find((a) => a.id === view.animalId && ownsAnimal(a))}
                onSave={(a) => {
                  if (view.name === "addAnimal" && view.animalId != null) {
                    const existing = animals.find((item) => item.id === view.animalId && ownsAnimal(item));
                    if (!existing) return;
                    const active = existing.status === "em_leilao";
                    setAnimals((all) => all.map((item) => item.id === existing.id
                      ? { ...item, ...(active ? {
                          description: a.description, image: a.image, location: a.location, health: a.health,
                        } : {
                          name: a.name, breed: a.breed, age: a.age, weight: a.weight, sex: a.sex,
                          price: item.auctionId ? item.price : a.price, image: a.image,
                          location: a.location, description: a.description, health: a.health,
                        }) }
                      : item));
                    showToast("Animal atualizado!");
                    setView(view.returnTo === "detail" ? { name: "detail", animalId: existing.id } : { name: "tab", tab: "myanimals" });
                    return;
                  }
                  setAnimals((all) => [
                    { ...a, id: Date.now(), sellerId: user?.id, status: "cadastrado" },
                    ...all,
                  ]);
                  showToast("Animal cadastrado em Meus animais!");
                  setView({ name: "tab", tab: "myanimals" });
                }}
              />
            ) : (
              <ProducerGateScreen
                onSignup={() => setView({ name: "producerSignup" })}
              />
            )
          )}

          {view.name === "producerSignup" && user && (
            <ProducerSignupScreen
              user={user}
              onSave={(data) => {
                setUser({
                  ...user,
                  isProducer: true,
                  cnpj: data.cnpj,
                  cpfOrCnpj: data.cnpj,
                  farmName: data.farmName,
                  ruralCep: data.ruralCep,
                });
                showToast("Cadastro de produtor concluído!");
                setView({ name: "addAnimal" });
              }}
            />
          )}


          {view.name === "editProfile" && user && (
            <EditProfileScreen
              user={user}
              onSave={(u) => {
                setUser(u);
                showToast("Perfil atualizado!");
                setView({ name: "tab", tab: "profile" });
              }}
            />
          )}

          {view.name === "addCard" && (
            <AddCardScreen
              onSave={(c) => {
                setCards((cs) => [...cs, { ...c, id: Date.now() }]);
                showToast("Cartão salvo com segurança.");
                setView({ name: "tab", tab: "profile" });
              }}
            />
          )}

          {view.name === "editCard" && (
            <EditCardScreen
              card={cards.find((c) => c.id === view.cardId)!}
              onSave={(updated) => {
                setCards((cs) => cs.map((c) => (c.id === view.cardId ? { ...c, ...updated } : c)));
                showToast("Cartão atualizado.");
                setView({ name: "tab", tab: "profile" });
              }}
              onRemove={() => {
                setCards((cs) => cs.filter((c) => c.id !== view.cardId));
                showToast("Cartão removido.");
                setView({ name: "tab", tab: "profile" });
              }}
            />
          )}

          {view.name === "changePassword" && (
            <ChangePasswordScreen
              onSave={() => {
                showToast("Senha alterada com sucesso!");
                setView({ name: "tab", tab: "profile" });
              }}
            />
          )}

          {view.name === "purchaseHistory" && (
            <PurchaseHistoryScreen
              bids={bids}
              animals={animals}
              currentUserId={user?.id ?? 0}
              onPay={(bidId: number) => {
                if (!hasAddress(user)) {
                  setView({ name: "addressForm", pendingBidId: bidId, returnTo: "purchaseHistory" });
                  showToast("Cadastre seu endereço para concluir a entrega.");
                  return;
                }
                completePayment(bidId, user!.address);
              }}
            />
          )}

          {view.name === "addressForm" && user && (
            <AddressFormScreen
              initial={user.address}
              defaultName={user.fullName}
              onSave={(addr) => {
                const nextUser = { ...user, address: addr };
                setUser(nextUser);
                showToast("Endereço salvo!");
                const pending = view.name === "addressForm" ? view.pendingBidId : undefined;
                  if (pending != null) {
                    const returnTo = view.name === "addressForm" ? view.returnTo : undefined;
                  completePayment(pending, addr);
                    setView(
                      returnTo === "purchaseHistory"
                        ? { name: "purchaseHistory" }
                        : { name: "detail", animalId: bids.find((b) => b.id === pending)?.animalId ?? 0 },
                    );
                } else {
                  setView({ name: "tab", tab: "profile" });
                }
              }}
            />
          )}

          {view.name === "shipment" && (
            <ShipmentBlock
              shipment={shipments.find((s) => s.id === view.shipmentId)}
              animals={animals}
              onAdvance={(next) =>
                setShipments((all) =>
                  all.map((s) => (s.id === view.shipmentId ? { ...s, status: next } : s)),
                )
              }
              onGoBids={() => setView({ name: "tab", tab: "bids" })}
            />
          )}
        </main>

        {animalToDelete && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={() => setDeleteAnimalId(null)}>
              <div role="alertdialog" aria-modal="true" aria-labelledby="delete-animal-title" className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <h2 id="delete-animal-title" className="text-lg font-bold text-stone-800">Excluir animal</h2>
                <p className="mt-3 text-sm text-stone-700">{animalToDelete.status === "em_leilao"
                  ? "Este animal está em leilão. Ao excluí-lo, o leilão será encerrado e todos os lances serão cancelados. Deseja continuar?"
                  : "Tem certeza que deseja excluir este animal? Esta ação não poderá ser desfeita."}</p>
                <div className="mt-5 flex gap-2">
                  <button type="button" onClick={() => setDeleteAnimalId(null)} className="flex-1 rounded-lg border border-stone-300 py-2.5 text-sm font-semibold text-stone-700">Cancelar</button>
                  <button type="button" onClick={confirmDelete} className="flex-1 rounded-lg bg-red-700 py-2.5 text-sm font-semibold text-white">Excluir</button>
                </div>
              </div>
            </div>
        )}

        {view.name !== "auth" && (
          <BottomNav
            current={view.name === "tab" ? view.tab : null}
            onChange={goTab}
          />
        )}

        {toast && (
          <div
            className="fixed left-1/2 bottom-24 -translate-x-1/2 rounded-full px-4 py-2 text-sm text-white shadow-lg z-50"
            style={{ backgroundColor: PRIMARY }}
          >
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

function titleFor(view: View, animals: Animal[]): string {
  if (view.name === "tab") {
    return {
      home: "Animais em leilão",
      bids: "Meus lances",
      myanimals: "Meus animais",
      profile: "Perfil",
    }[view.tab];
  }
  if (view.name === "detail")
    return animals.find((a) => a.id === view.animalId)?.name ?? "Detalhes";
  if (view.name === "addAnimal") return view.animalId != null ? "Editar animal" : "Cadastrar animal";
  if (view.name === "producerSignup") return "Cadastro de Produtor";
  if (view.name === "editProfile") return "Editar perfil";
  if (view.name === "addCard") return "Adicionar cartão";
  if (view.name === "editCard") return "Editar cartão";
  if (view.name === "changePassword") return "Alterar senha";
  if (view.name === "purchaseHistory") return "Meus arremates";
  if (view.name === "addressForm") return "Cadastrar endereço";
  if (view.name === "shipment") return "Envio";
  return "agrobov";
}

// ---------- Header / Nav ----------
function AppHeader({
  title,
  showBack,
  onBack,
}: {
  title: string;
  showBack: boolean;
  onBack: () => void;
}) {
  return (
    <header
      className="flex items-center gap-3 px-4 py-3 text-white sticky top-0 z-10"
      style={{ backgroundColor: PRIMARY }}
    >
      {showBack ? (
        <button
          onClick={onBack}
          aria-label="Voltar"
          className="rounded-full p-1 hover:bg-white/15"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
      ) : (
        <img src={logo} alt="agrobov" className="h-9 w-9 rounded-full object-cover bg-white" />
      )}
      <div className="flex-1">
        <div className="text-base font-semibold leading-tight">{title}</div>
        {!showBack && <div className="text-[11px] opacity-80">agrobov · leilão</div>}
      </div>
    </header>
  );
}

function BottomNav({
  current,
  onChange,
}: {
  current: Tab | null;
  onChange: (t: Tab) => void;
}) {
  const items: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "home", label: "Início", icon: <IconHome /> },
    { key: "bids", label: "Lances", icon: <IconGavel /> },
    { key: "myanimals", label: "Animais", icon: <IconCow /> },
    { key: "profile", label: "Perfil", icon: <IconUser /> },
  ];
  return (
    <nav className="absolute bottom-0 left-0 right-0 border-t border-stone-200 bg-white">
      <div className="flex">
        {items.map((it) => {
          const active = current === it.key;
          return (
            <button
              key={it.key}
              onClick={() => onChange(it.key)}
              className="flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px]"
              style={{ color: active ? PRIMARY : "#78716c" }}
            >
              <span className={active ? "scale-110 transition" : ""}>{it.icon}</span>
              <span className={active ? "font-semibold" : ""}>{it.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ---------- Auth ----------
function AuthScreen({ onAuth }: { onAuth: (u: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    cpf: "",
    city: "",
    state: "",
  });

  const upd = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) return;
    const cpf = form.cpf || "000.000.000-00";
    onAuth({
      id: Date.now(),
      fullName: form.fullName || form.email.split("@")[0],
      email: form.email,
      phone: form.phone || "(00) 00000-0000",
      cpf,
      cpfOrCnpj: cpf,
      createdAt: Date.now(),
      city: form.city || "—",
      state: form.state || "—",
      avatar: "",
      address: {
        street: "",
        number: "",
        neighborhood: "",
        city: form.city || "",
        state: form.state || "",
        zip: "",
      },
    });
  };

  return (
    <div className="px-6 py-8">
      <div className="flex flex-col items-center">
        <img src={logo} alt="agrobov" className="h-28 w-28 rounded-2xl object-cover shadow-lg" />
        <h1 className="mt-3 text-2xl font-bold" style={{ color: PRIMARY }}>agrobov</h1>
        <p className="text-sm text-stone-500 font-bold">Transparência e bons negócios em leilões</p>
      </div>

      <div className="mt-6 flex w-full rounded-lg bg-stone-100 p-1">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 rounded-md py-2 text-sm font-medium ${
              mode === m ? "bg-white shadow text-stone-900" : "text-stone-500"
            }`}
          >
            {m === "login" ? "Entrar" : "Cadastrar"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-5 space-y-3">
        {mode === "register" && (
          <>
            <Field label="Nome completo" value={form.fullName} onChange={upd("fullName")} required />
            <Field label="Telefone" value={form.phone} onChange={upd("phone")} placeholder="(11) 99999-9999" />
            <Field label="CPF / Documento" value={form.cpf} onChange={upd("cpf")} placeholder="000.000.000-00" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Cidade" value={form.city} onChange={upd("city")} />
              <Field label="Estado" value={form.state} onChange={upd("state")} placeholder="UF" />
            </div>
          </>
        )}
        <Field label="E-mail" type="email" value={form.email} onChange={upd("email")} required />
        <Field label="Senha" type="password" value={form.password} onChange={upd("password")} required />

        <button
          type="submit"
          className="w-full rounded-lg py-3 font-semibold text-white shadow mt-2"
          style={{ backgroundColor: PRIMARY }}
        >
          {mode === "login" ? "Entrar" : "Criar conta"}
        </button>
      </form>
    </div>
  );
}

// ---------- Home ----------
const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'><rect width='200' height='200' fill='#f5f5f4'/><text x='50%' y='50%' font-family='sans-serif' font-size='14' fill='#a8a29e' text-anchor='middle' dominant-baseline='middle'>Sem imagem</text></svg>`,
  );

// Deterministic auction end time per animal (so countdowns are stable per id)
function getAuctionEnd(a: Animal): number {
  if (a.auctionEndsAt) return a.auctionEndsAt;
  const base = Date.now();
  const offsets = [75, 180, 8 * 60, 26 * 60, 52 * 60, 3 * 60, 14 * 60];
  return base + offsets[a.id % offsets.length] * 60 * 1000;
}

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, target - now);
  const finished = diff === 0;
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  let label = "";
  if (finished) {
    label = "Finalizado";
  } else if (h >= 24) {
    const days = Math.floor(h / 24);
    const restH = h % 24;
    label =
      restH > 0
        ? `Termina em ${days} ${days === 1 ? "dia" : "dias"} e ${restH} ${restH === 1 ? "hora" : "horas"}`
        : `Termina em ${days} ${days === 1 ? "dia" : "dias"}`;
  } else if (h >= 1) {
    label = `Termina em ${h} ${h === 1 ? "hora" : "horas"}`;
  } else if (m >= 1) {
    label = `Termina em ${m} min`;
  } else {
    label = `Termina em ${s}s`;
  }
  return { label, finished, totalMs: diff };
}

function HomeScreen({
  animals,
  onSelect,
  onAddAnimal,
}: {
  animals: Animal[];
  onSelect: (a: Animal) => void;
  onAddAnimal: () => void;
}) {
  const [query, setQuery] = useState("");
  const [breed, setBreed] = useState<string>("Todas");

  const breeds = useMemo(
    () => ["Todas", ...Array.from(new Set(animals.map((a) => a.breed)))],
    [animals],
  );

  const filtered = animals.filter(
    (a) =>
      (breed === "Todas" || a.breed === breed) &&
      (query === "" ||
        a.name.toLowerCase().includes(query.toLowerCase()) ||
        a.breed.toLowerCase().includes(query.toLowerCase()) ||
        a.location.toLowerCase().includes(query.toLowerCase())),
  );

  const hasFilter = breed !== "Todas" || query !== "";

  return (
    <div className="relative p-4 space-y-4">
      {/* Search */}
      <div className="relative">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome, raça, cidade..."
          className="w-full rounded-xl border border-stone-200 bg-white py-3 pl-10 pr-3 text-sm shadow-sm focus:border-[#336A29] focus:outline-none focus:ring-2 focus:ring-[#336A29]/15"
        />
        <svg className="absolute left-3 top-3 text-stone-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
      </div>

      {/* Filter chips */}
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {breeds.map((b) => {
            const active = b === breed;
            return (
              <button
                key={b}
                onClick={() => setBreed(b)}
                className="whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95"
                style={
                  active
                    ? { backgroundColor: PRIMARY, color: "white", borderColor: PRIMARY, boxShadow: "0 4px 10px -4px rgba(51,106,41,0.5)" }
                    : { backgroundColor: "white", color: "#44403c", borderColor: "#e7e5e4" }
                }
              >
                {b}
              </button>
            );
          })}
        </div>
        {hasFilter && (
          <button
            onClick={() => {
              setBreed("Todas");
              setQuery("");
            }}
            className="shrink-0 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-[#336A29]"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Section header */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between pt-1">
          <h2 className="text-sm font-semibold text-stone-700">
            {filtered.length} {filtered.length === 1 ? "animal" : "animais"} disponíveis
          </h2>
          <span className="text-[11px] uppercase tracking-wide text-stone-400">Ao vivo</span>
        </div>
      )}

      {/* Cards */}
      <div className="space-y-3 pb-4">
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-2xl">
              🐄
            </div>
            <h3 className="font-semibold text-stone-800">Nenhum animal encontrado</h3>
            <p className="mt-1 text-sm text-stone-500">
              {hasFilter
                ? "Tente outros filtros ou limpe a busca."
                : "Seja o primeiro a cadastrar um animal para leilão."}
            </p>
            <button
              onClick={hasFilter ? () => { setBreed("Todas"); setQuery(""); } : onAddAnimal}
              className="mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm active:scale-95"
              style={{ backgroundColor: PRIMARY }}
            >
              {hasFilter ? "Limpar filtros" : "+ Adicionar animal"}
            </button>
          </div>
        )}

        {filtered.map((a) => (
          <AnimalCard key={a.id} animal={a} onClick={() => onSelect(a)} />
        ))}
      </div>

      {/* Floating add button */}
      <button
        onClick={onAddAnimal}
        aria-label="Adicionar animal"
        className="fixed bottom-24 right-4 z-30 flex h-14 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-lg active:scale-95"
        style={{ backgroundColor: PRIMARY, boxShadow: "0 12px 24px -8px rgba(51,106,41,0.55)" }}
      >
        <span className="text-xl leading-none">+</span>
        <span>Adicionar</span>
      </button>
    </div>
  );
}

function AnimalCard({ animal: a, onClick }: { animal: Animal; onClick: () => void }) {
  const end = useMemo(() => getAuctionEnd(a), [a]);
  const { label, finished, totalMs } = useCountdown(end);
  const lastCalls = !finished && totalMs <= 60 * 60 * 1000; // last hour

  const status = finished
    ? { text: "Finalizado", dot: "🔴", bg: "#fee2e2", color: "#b91c1c" }
    : lastCalls
      ? { text: "Últimos lances", dot: "🟡", bg: "#fef3c7", color: "#a16207" }
      : { text: "Em leilão", dot: "🟢", bg: "#dcfce7", color: "#15803d" };

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()}
      className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition active:scale-[0.98] hover:shadow-md cursor-pointer"
    >
      <div className="flex gap-3 p-3">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100">
          <img
            src={a.image || PLACEHOLDER_IMG}
            alt={a.name}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = PLACEHOLDER_IMG;
            }}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
          {lastCalls && (
            <div className="absolute left-1 top-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
              🔥
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-semibold text-stone-800">{a.name}</h3>
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{ backgroundColor: status.bg, color: status.color }}
            >
              {status.dot} {status.text}
            </span>
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] text-stone-600">
            <span className="truncate">🐄 {a.breed}</span>
            <span className="truncate">⚖️ {a.weight} kg</span>
            <span className="truncate">📅 {a.age} {a.age === 1 ? "ano" : "anos"}</span>
            <span className="truncate text-stone-400">📍 {a.location.split(",")[0]}</span>
          </div>

          <div className="mt-auto pt-2">
            <div className="text-[10px] font-medium uppercase tracking-wide text-stone-400">
              Lance atual
            </div>
            <div className="text-xl font-extrabold leading-tight" style={{ color: PRIMARY }}>
              {fmt(a.price)}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-stone-100 bg-stone-50/60 px-3 py-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-600">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span className={finished ? "text-red-600" : lastCalls ? "text-amber-600" : ""}>
            {label}
          </span>
        </div>
        <span
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
          style={{ backgroundColor: finished ? "#9ca3af" : PRIMARY }}
        >
          {finished ? "Ver detalhes" : "Dar lance"}
        </span>
      </div>
    </div>
  );
}

// ---------- Shared payment panel (Pix + Cartão de Crédito) ----------
function PaymentPanel({
  amount,
  pixCode,
  onConfirm,
}: {
  amount: number;
  pixCode: string;
  onConfirm: () => void;
}) {
  const [method, setMethod] = useState<"pix" | "cartao">("pix");
  const [pixShown, setPixShown] = useState(false);
  const [paying, setPaying] = useState(false);
  const [card, setCard] = useState({ holder: "", number: "", exp: "", cvv: "", installments: 1 });
  const [error, setError] = useState("");

  const pay = () => {
    setPaying(true);
    setTimeout(onConfirm, 700);
  };

  const payCard = () => {
    const digits = card.number.replace(/\D/g, "");
    if (!card.holder.trim()) return setError("Informe o nome do titular");
    if (digits.length < 13) return setError("Número do cartão inválido");
    if (!/^\d{2}\/\d{2}$/.test(card.exp)) return setError("Validade deve estar no formato MM/AA");
    if (!/^\d{3,4}$/.test(card.cvv)) return setError("CVV inválido");
    setError("");
    pay();
  };

  const parcela = amount / card.installments;

  return (
    <>
      <div className="rounded-xl border border-stone-200 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-stone-600">Valor final</span>
          <span className="text-2xl font-bold" style={{ color: PRIMARY }}>{fmt(amount)}</span>
        </div>
        <div className="mt-1 text-xs text-stone-400">
          {method === "pix" ? "Pagamento via Pix" : "Pagamento via Cartão de Crédito"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(["pix", "cartao"] as const).map((m) => {
          const active = method === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => { setMethod(m); setError(""); }}
              className={`rounded-lg border py-2.5 text-sm font-semibold ${active ? "text-white" : "border-stone-200 bg-white text-stone-600"}`}
              style={active ? { backgroundColor: PRIMARY, borderColor: PRIMARY } : undefined}
            >
              {m === "pix" ? "Pix" : "Cartão de Crédito"}
            </button>
          );
        })}
      </div>

      {method === "pix" ? (
        !pixShown ? (
          <button
            onClick={() => setPixShown(true)}
            className="w-full rounded-lg py-3 font-semibold text-white"
            style={{ backgroundColor: PRIMARY }}
          >
            Gerar Pix
          </button>
        ) : (
          <>
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
              <div className="text-xs uppercase text-stone-500 mb-2">Código Pix copia e cola</div>
              <div className="break-all rounded bg-white p-3 text-xs font-mono text-stone-700 border border-stone-200">
                {pixCode}
              </div>
              <div className="mt-3 flex justify-center">
                <div className="h-32 w-32 bg-[repeating-conic-gradient(#000_0_25%,#fff_0_50%)] bg-[size:8px_8px] rounded" />
              </div>
            </div>
            <button
              onClick={pay}
              disabled={paying}
              className="w-full rounded-lg py-3 font-semibold text-white disabled:opacity-60"
              style={{ backgroundColor: PRIMARY }}
            >
              {paying ? "Processando..." : "Confirmar pagamento"}
            </button>
          </>
        )
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
            <label className="block">
              <span className="text-xs font-semibold uppercase text-stone-500">Nome do titular</span>
              <input
                value={card.holder}
                onChange={(e) => setCard((p) => ({ ...p, holder: e.target.value }))}
                placeholder="Como está no cartão"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-500"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase text-stone-500">Número do cartão</span>
              <input
                value={card.number}
                inputMode="numeric"
                maxLength={19}
                onChange={(e) =>
                  setCard((p) => ({
                    ...p,
                    number: e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim(),
                  }))
                }
                placeholder="0000 0000 0000 0000"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono outline-none focus:border-stone-500"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold uppercase text-stone-500">Validade</span>
                <input
                  value={card.exp}
                  inputMode="numeric"
                  maxLength={5}
                  onChange={(e) => {
                    const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setCard((p) => ({ ...p, exp: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d }));
                  }}
                  placeholder="MM/AA"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase text-stone-500">CVV</span>
                <input
                  value={card.cvv}
                  inputMode="numeric"
                  maxLength={4}
                  onChange={(e) => setCard((p) => ({ ...p, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                  placeholder="000"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-500"
                />
              </label>
            </div>
            <label className="block">
              <span className="text-xs font-semibold uppercase text-stone-500">Parcelas</span>
              <select
                value={card.installments}
                onChange={(e) => setCard((p) => ({ ...p, installments: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}x de {fmt(amount / n)}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs text-stone-400">
                {card.installments}x de {fmt(parcela)} · total {fmt(amount)}
              </span>
            </label>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}

          <button
            onClick={payCard}
            disabled={paying}
            className="w-full rounded-lg py-3 font-semibold text-white disabled:opacity-60"
            style={{ backgroundColor: PRIMARY }}
          >
            {paying ? "Processando..." : "Confirmar pagamento"}
          </button>
        </div>
      )}
    </>
  );
}


// ---------- Detail + Bid + Payment ----------
function DetailScreen({
  animal,
  isOwner,
  onEdit,
  onDelete,
  bids,
  onBid,
  onPaid,
  onEndAuction,
  paidShipmentId,
  onViewShipment,
  currentUserId,
}: {
  animal: Animal;
  isOwner: boolean;
  onEdit: () => void;
  onDelete: () => void;
  bids: Bid[];
  onBid: (amount: number) => number;
  onPaid: (bidId: number) => void;
  onEndAuction: () => void;
  paidShipmentId: number | null;
  onViewShipment: (id: number) => void;
  currentUserId: number;
}) {
  const [bid, setBid] = useState(animal.price + 100);
  const [bidId, setBidId] = useState<number | null>(null);
  const [confirmedAmount, setConfirmedAmount] = useState(0);

  const animalBids = useMemo(
    () => bids.filter((b) => b.animalId === animal.id).sort((a, b) => b.createdAt - a.createdAt),
    [bids, animal.id],
  );
  const winningBid = useMemo(
    () =>
      bids
        .filter((b) => b.animalId === animal.id)
        .sort((a, b) => b.value - a.value || b.createdAt - a.createdAt)[0] ?? null,
    [bids, animal.id],
  );
  const auctionEnd = useMemo(() => getAuctionEnd(animal), [animal]);
  const { finished: timeFinished } = useCountdown(auctionEnd);
  const auctionEnded = animal.status === "vendido" || timeFinished;
  // Winner is determined by the highest bid in the global bid list (survives navigation).
  const userIsWinner = !!winningBid && winningBid.userId === currentUserId;
  const userHighestBid = useMemo(
    () => animalBids.find((b) => b.userId === currentUserId) ?? null,
    [animalBids, currentUserId],
  );
  
  const canPay = auctionEnded && userIsWinner;
  const winnerBidId = winningBid?.id ?? bidId;
  const displayAmount = winningBid?.value ?? confirmedAmount;

  const [pixCode, setPixCode] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const place = () => {
    if (bid <= animal.price) return;
    const id = onBid(bid);
    setBidId(id);
    setConfirmedAmount(bid);
  };

  const generatePix = () => {
    const code =
      "00020126" +
      Math.random().toString(36).slice(2, 12).toUpperCase() +
      "5204000053039865802BR5910AGROBOV6009SAOPAULO" +
      Math.floor(Math.random() * 9999);
    setPixCode(code);
  };

  const confirm = () => {
    const idToPay = winnerBidId;
    if (!idToPay) return;
    setPaying(true);
    setTimeout(() => onPaid(idToPay), 900);
  };

  return (
    <div className="pb-4">
      <img src={animal.image} alt={animal.name} className="h-56 w-full object-cover" />
      <div className="p-4 space-y-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-stone-800">{animal.name}</h2>
              <p className="text-sm text-stone-500">{animal.breed} · {animal.location}</p>
            </div>
            <span className="rounded-full px-2 py-1 text-[10px] font-semibold text-white" style={{ backgroundColor: PRIMARY }}>
              EM LEILÃO
            </span>
          </div>
        </div>

        {isOwner && (
          <div className="flex gap-2">
            <button type="button" onClick={onEdit} className="flex-1 rounded-lg border border-stone-300 py-2 text-sm font-semibold text-stone-700">✏️ Editar</button>
            <button type="button" onClick={onDelete} className="flex-1 rounded-lg border border-red-200 py-2 text-sm font-semibold text-red-700">🗑️ Excluir</button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <Stat label="Peso" value={`${animal.weight} kg`} />
          <Stat label="Idade" value={`${animal.age} anos`} />
          <Stat label="Lance atual" value={fmt(animal.price)} />
        </div>

        <Section title="Vendedor">
          <div className="text-sm text-stone-700">{animal.seller}</div>
          <div className="text-xs text-stone-500">{animal.farm}</div>
        </Section>

        <Section title="Descrição">
          <p className="text-sm text-stone-600">{animal.description}</p>
        </Section>

        <Section title="Ficha sanitária">
          <div className="text-xs">
            <div className="font-semibold text-stone-700">Vacinas</div>
            <ul className="list-disc list-inside text-stone-600 mb-2">
              {animal.health.vaccines.map((v) => <li key={v}>{v}</li>)}
            </ul>
            <div className="font-semibold text-stone-700">Medicamentos</div>
            <ul className="list-disc list-inside text-stone-600 mb-2">
              {animal.health.medications.length
                ? animal.health.medications.map((m) => <li key={m}>{m}</li>)
                : <li className="list-none text-stone-400">Nenhum registro</li>}
            </ul>
            <div className="font-semibold text-stone-700">Observações</div>
            <p className="text-stone-600">{animal.health.notes}</p>
          </div>
        </Section>

        <Section title="Histórico de lances">
          {animalBids.length === 0 ? (
            <p className="text-sm text-stone-500">Sem lances ainda</p>
          ) : (
            <div className="space-y-2">
              {animalBids.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-stone-800">{fmt(b.value)}</div>
                    <div className="text-xs text-stone-500">Usuário</div>
                  </div>
                  <div className="text-xs text-stone-400">
                    {new Date(b.createdAt).toLocaleString("pt-BR")}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        {paidShipmentId !== null ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
              <div className="text-3xl">✅</div>
              <div className="mt-2 text-lg font-bold" style={{ color: PRIMARY }}>
                Pagamento confirmado
              </div>
              <p className="mt-1 text-sm text-stone-600">
                Seu pedido foi registrado e o envio já está sendo preparado.
              </p>
            </div>
            <button
              onClick={() => onViewShipment(paidShipmentId)}
              className="w-full rounded-lg py-3 font-semibold text-white"
              style={{ backgroundColor: PRIMARY }}
            >
              Ver envio
            </button>
          </div>
        ) : !canPay ? (
          <div className="rounded-lg border border-stone-200 p-4 bg-stone-50">
            {auctionEnded ? (
              <p className="text-sm text-stone-600">Leilão encerrado.</p>
            ) : (
              <>
                <label className="text-sm font-medium text-stone-700">
                  Seu lance (mínimo {fmt(animal.price + 100)})
                </label>
                <input
                  type="number"
                  value={bid}
                  min={animal.price + 100}
                  step={100}
                  onChange={(e) => setBid(Number(e.target.value))}
                  className="mt-2 w-full rounded-lg border border-stone-200 bg-white px-3 py-3 text-lg font-semibold focus:border-[#336A29] focus:outline-none"
                />
                <button
                  onClick={place}
                  className="mt-3 w-full rounded-lg py-3 font-semibold text-white"
                  style={{ backgroundColor: PRIMARY }}
                >
                  Dar lance
                </button>
              </>
            )}
            {!auctionEnded && animal.status === "em_leilao" && (
              <button
                onClick={onEndAuction}
                className="mt-3 w-full rounded-lg border border-amber-300 bg-amber-50 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-100"
              >
                ⚡ Simular fim do leilão
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <div className="font-semibold" style={{ color: PRIMARY }}>✓ Lance confirmado</div>
              <p className="text-sm text-stone-600 mt-1">
                Lance de {fmt(userHighestBid?.value ?? confirmedAmount)} registrado.
                {canPay
                  ? " Você venceu o leilão — finalize o pagamento abaixo."
                  : " Aguardando o fim do leilão para liberar pagamento."}
              </p>
            </div>

            {!canPay && animal.status === "em_leilao" && (
              <button
                onClick={onEndAuction}
                className="w-full rounded-lg border border-amber-300 bg-amber-50 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-100"
              >
                ⚡ Simular fim do leilão
              </button>
            )}

            {canPay && (
              <PaymentPanel
                amount={displayAmount}
                pixCode={pixCode ?? `00020126${String(winnerBidId ?? 0).padStart(8, "0")}5204000053039865802BR5910AGROBOV6009SAOPAULO${Math.floor(displayAmount)}`}
                onConfirm={confirm}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- My Bids ----------
type BidView = "todos" | "ganhando" | "ultrapassado" | "finalizado";

function MyBidsScreen({
  bids,
  animals,
  onGoHome,
  onSelect,
}: {
  bids: Bid[];
  animals: Animal[];
  onGoHome: () => void;
  onSelect: (animalId: number) => void;
}) {
  const [filter, setFilter] = useState<BidView>("todos");

  const enriched = bids
    .map((b) => {
      const a = animals.find((x) => x.id === b.animalId);
      if (!a) return null;
      const ended =
        a.status === "finalizado" ||
        (a.auctionEndsAt !== undefined && a.auctionEndsAt <= Date.now());
      const winning = b.amount >= a.price;
      const view: BidView = ended
        ? "finalizado"
        : winning
        ? "ganhando"
        : "ultrapassado";
      return { b, a, view, ended, winning };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const counts = {
    todos: enriched.length,
    ganhando: enriched.filter((e) => e.view === "ganhando").length,
    ultrapassado: enriched.filter((e) => e.view === "ultrapassado").length,
    finalizado: enriched.filter((e) => e.view === "finalizado").length,
  };

  const visible = enriched.filter((e) => filter === "todos" || e.view === filter);

  const tabs: { key: BidView; label: string }[] = [
    { key: "todos", label: `Todos (${counts.todos})` },
    { key: "ganhando", label: `Ganhando (${counts.ganhando})` },
    { key: "ultrapassado", label: `Ultrapassados (${counts.ultrapassado})` },
    { key: "finalizado", label: `Finalizados (${counts.finalizado})` },
  ];

  return (
    <div className="p-4 space-y-4">
      <p className="text-sm text-stone-500 -mt-1">Acompanhe seus leilões</p>

      <div className="grid grid-cols-3 rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
        <BidStat color="#15803d" label="Ganhando" value={counts.ganhando} />
        <BidStat color="#b91c1c" label="Ultrapassados" value={counts.ultrapassado} divider />
        <BidStat color="#525252" label="Finalizados" value={counts.finalizado} divider />
      </div>

      <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
        {tabs.map((t) => {
          const active = filter === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: active ? PRIMARY : "white",
                color: active ? "white" : "#44403c",
                borderColor: active ? PRIMARY : "#e7e5e4",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {enriched.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-400">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>
          </div>
          <div className="font-semibold text-stone-800">Você ainda não fez nenhum lance</div>
          <div className="text-sm text-stone-500 mt-1">Comece a dar lances nos leilões ativos</div>
          <button
            onClick={onGoHome}
            className="mt-5 rounded-lg px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: PRIMARY }}
          >
            Ver leilões
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm text-sm text-stone-500">
          Nenhum lance neste filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(({ b, a, view, winning, ended }) => {
            const meta =
              view === "ganhando"
                ? { label: "Ganhando", dot: "🟢", color: "#15803d", bg: "#dcfce7" }
                : view === "ultrapassado"
                ? { label: "Ultrapassado", dot: "🔴", color: "#b91c1c", bg: "#fee2e2" }
                : { label: "Finalizado", dot: "⚫", color: "#525252", bg: "#e7e5e4" };
            return (
              <button
                key={b.id}
                onClick={() => onSelect(a.id)}
                className="w-full text-left rounded-2xl border border-stone-200 bg-white p-3 shadow-sm active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center gap-3">
                  <img src={a.image} alt={a.name} className="h-16 w-16 rounded-lg object-cover" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-stone-800 truncate">{a.name}</div>
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                        style={{ color: meta.color, backgroundColor: meta.bg }}
                      >
                        {meta.dot} {meta.label}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 truncate">
                      {a.breed} · {a.location}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div
                    className="rounded-lg border p-2"
                    style={{
                      borderColor: winning && !ended ? PRIMARY : "#e7e5e4",
                      backgroundColor: winning && !ended ? "#f0f7ee" : "#fafaf9",
                    }}
                  >
                    <div className="text-[10px] font-semibold uppercase text-stone-500">
                      Seu lance
                    </div>
                    <div
                      className="text-sm font-bold mt-0.5"
                      style={{ color: winning && !ended ? PRIMARY : "#1c1917" }}
                    >
                      {fmt(b.amount)}
                    </div>
                  </div>
                  <div
                    className="rounded-lg border p-2"
                    style={{
                      borderColor: !winning && !ended ? "#b91c1c" : "#e7e5e4",
                      backgroundColor: !winning && !ended ? "#fef2f2" : "#fafaf9",
                    }}
                  >
                    <div className="text-[10px] font-semibold uppercase text-stone-500">
                      Lance atual
                    </div>
                    <div
                      className="text-sm font-bold mt-0.5"
                      style={{ color: !winning && !ended ? "#b91c1c" : "#1c1917" }}
                    >
                      {fmt(a.price)}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BidStat({ color, label, value, divider }: { color: string; label: string; value: number; divider?: boolean }) {
  return (
    <div className={`py-3 px-2 text-center ${divider ? "border-l border-stone-200" : ""}`}>
      <div className="text-2xl font-bold" style={{ color }}>{value}</div>
      <div className="flex items-center justify-center gap-1 text-[11px] text-stone-600 mt-0.5">
        <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </div>
    </div>
  );
}

// ---------- My Animals ----------
function MyAnimalsScreen({
  user,
  animals,
  onAdd,
  onEdit,
  onDelete,
  onList,
}: {
  user: User | null;
  animals: Animal[];
  onAdd: () => void;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onList: (id: number, durationDays: number, startingPrice: number) => void;
}) {
  const mine = animals.filter((a) => !!user && (a.sellerId != null ? a.sellerId === user.id : a.seller === user.fullName));
  const [listingFor, setListingFor] = useState<Animal | null>(null);

  const statusBadge = (s: AnimalStatus) => {
    if (s === "em_leilao")
      return { text: "Em leilão", dot: "🟢", bg: "#dcfce7", color: "#15803d" };
    if (s === "finalizado" || s === "vendido")
      return { text: "Finalizado", dot: "🔴", bg: "#fee2e2", color: "#b91c1c" };
    return { text: "Não listado", dot: "🟡", bg: "#fef3c7", color: "#a16207" };
  };

  return (
    <div className="p-4 space-y-3">
      <button
        onClick={onAdd}
        className="w-full rounded-lg py-3 font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        + Cadastrar animal
      </button>

      {mine.length === 0 ? (
        <EmptyState
          icon={<IconCow />}
          title="Você ainda não cadastrou animais"
          subtitle="Toque no botão acima para começar."
        />
      ) : (
        mine.map((a) => {
          const b = statusBadge(a.status);
          return (
            <div
              key={a.id}
              className="rounded-xl border border-stone-200 bg-white p-3 space-y-3"
            >
              <div className="flex items-center gap-3">
                <img
                  src={a.image}
                  alt={a.name}
                  className="h-16 w-16 rounded-lg object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-stone-800 truncate">
                      {a.name}
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: b.bg, color: b.color }}
                    >
                      {b.dot} {b.text}
                    </span>
                  </div>
                  <div className="text-xs text-stone-500 truncate">
                    {a.breed} · {a.weight}kg
                  </div>
                  <div
                    className="text-sm font-bold"
                    style={{ color: PRIMARY }}
                  >
                    {fmt(a.price)}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => onEdit(a.id)} className="flex-1 rounded-lg border border-stone-300 py-2 text-sm font-semibold text-stone-700">✏️ Editar</button>
                <button type="button" onClick={() => onDelete(a.id)} className="flex-1 rounded-lg border border-red-200 py-2 text-sm font-semibold text-red-700">🗑️ Excluir</button>
              </div>
              {(a.status === "nao_listado" || a.status === "cadastrado") && (
                <button
                  onClick={() => setListingFor(a)}
                  className="w-full rounded-lg py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: PRIMARY }}
                >
                  Colocar em leilão
                </button>
              )}
            </div>
          );
        })
      )}

      {listingFor && (
        <ListAuctionModal
          animal={listingFor}
          onClose={() => setListingFor(null)}
          onConfirm={(days, price) => {
            onList(listingFor.id, days, price);
            setListingFor(null);
          }}
        />
      )}
    </div>
  );
}

function ListAuctionModal({
  animal,
  onClose,
  onConfirm,
}: {
  animal: Animal;
  onClose: () => void;
  onConfirm: (days: number, price: number) => void;
}) {
  const [days, setDays] = useState<string>("7");
  const [price, setPrice] = useState<string>(String(animal.price || 1000));
  const [error, setError] = useState<string>("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const d = Number(days);
    const p = Number(price);
    if (!Number.isFinite(d) || d < 1 || d > 30) {
      setError("O leilão deve ter duração entre 1 e 30 dias");
      return;
    }
    if (!Number.isFinite(p) || p <= 0) {
      setError("Informe um preço inicial válido");
      return;
    }
    setError("");
    onConfirm(d, p);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-5 space-y-4 shadow-xl"
      >
        <div>
          <h3 className="text-lg font-bold text-stone-800">
            Colocar em leilão
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">{animal.name}</p>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-stone-600">
            Duração do leilão (dias)
          </span>
          <input
            type="number"
            min={1}
            max={30}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <span className="mt-1 block text-[11px] text-stone-500">
            Mínimo 1 dia · Máximo 30 dias
          </span>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-stone-600">
            Preço inicial (R$)
          </span>
          <input
            type="number"
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <span className="mt-1 block text-[11px] text-stone-500">
            Valor inicial visível para os compradores.
          </span>
        </label>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-stone-300 py-2.5 text-sm font-semibold text-stone-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 rounded-lg py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: PRIMARY }}
          >
            Confirmar
          </button>
        </div>
      </form>
    </div>
  );
}

function AddAnimalScreen({
  user,
  animal,
  onSave,
}: {
  user: User | null;
  animal?: Animal;
  onSave: (a: Omit<Animal, "id">) => void;
}) {
  const auctionLocked = animal?.status === "em_leilao";
  const [initialCity, initialState = ""] = animal?.location.split(", ") ?? ["", ""];
  const [f, setF] = useState({
    name: animal?.name ?? "",
    breed: animal ? (BREEDS.some((b) => b === animal.breed) ? animal.breed : "Outro") : "",
    customBreed: animal && !BREEDS.some((b) => b === animal.breed) ? animal.breed : "",
    age: animal ? String(animal.age) : "",
    weight: animal ? String(animal.weight) : "",
    sex: animal?.sex ?? "",
    price: animal ? String(animal.price) : "",
    city: initialCity,
    state: initialState,
    description: animal?.description ?? "",
    image: animal?.image ?? "",
    vaccines: animal?.health.vaccines.join(", ") ?? "",
    medications: animal?.health.medications.join(", ") ?? "",
    notes: animal?.health.notes ?? "",
  });
  const upd = (k: keyof typeof f) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setF((p) => ({ ...p, [k]: e.target.value }));

  const [preview, setPreview] = useState<string>(animal?.image ?? "");
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setPreview(url);
      setF((p) => ({ ...p, image: url }));
    };
    reader.readAsDataURL(file);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const location = `${f.city.trim().replace(/,\s*[A-Z]{2}$/i, "")}, ${f.state}`;
    const cap = (s: string) =>
      s.trim().replace(/\s+/g, " ").split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    const breed = f.breed === "Outro" ? cap(f.customBreed) : f.breed;
    if (!breed) return;
    onSave({
      name: f.name,
      breed,
      age: Number(f.age) || 0,
      weight: Number(f.weight) || 0,
      sex: f.sex,
      price: Number(f.price) || 1000,
      image: f.image || "https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=800&q=80",
      location,
      seller: animal?.seller ?? user?.fullName ?? "Vendedor",
      farm: animal?.farm ?? user?.farmName ?? "Fazenda própria",
      description: f.description,
      health: {
        vaccines: f.vaccines.split(",").map((s) => s.trim()).filter(Boolean),
        medications: f.medications.split(",").map((s) => s.trim()).filter(Boolean),
        notes: f.notes,
      },
      status: animal?.status ?? "nao_listado",
    });
  };

  return (
    <form onSubmit={submit} className="p-4 space-y-3">
      <label className="block">
        <span className="text-xs font-medium text-stone-600">Imagem do animal</span>
        <div className="mt-1 flex items-center gap-3">
          <div className="h-20 w-20 rounded-lg bg-stone-100 border border-dashed border-stone-300 overflow-hidden flex items-center justify-center">
            {preview ? (
              <img src={preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-stone-400 text-xs">Sem foto</span>
            )}
          </div>
          <input type="file" accept="image/*" onChange={onFile} className="text-xs" />
        </div>
      </label>

       <fieldset disabled={auctionLocked} className="space-y-3 disabled:opacity-60">
       <Field label="Nome / Identificação" value={f.name} onChange={upd("name")} required />

      <label className="block">
        <span className="text-xs font-medium text-stone-600">Raça</span>
        <select
          value={f.breed}
          onChange={upd("breed")}
          required
          className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm focus:border-[#336A29] focus:outline-none appearance-none"
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2378716c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center" }}
        >
          <option value="" disabled>Selecione a raça</option>
          {BREEDS.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
          <option value="Outro">Outro</option>
        </select>
        {f.breed === "Outro" && (
          <input
            type="text"
            value={f.customBreed}
            onChange={upd("customBreed")}
            required
            placeholder="Digite a raça"
            className="mt-2 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm focus:border-[#336A29] focus:outline-none"
          />
        )}
      </label>


      <div className="grid grid-cols-2 gap-3">
        <Field label="Idade (anos)" type="number" value={f.age} onChange={upd("age")} />
        <Field label="Peso (kg)" type="number" value={f.weight} onChange={upd("weight")} />
      </div>
       <label className="block"><span className="text-xs font-medium text-stone-600">Sexo</span><select value={f.sex} onChange={upd("sex")} className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm"><option value="">Não informado</option><option value="Macho">Macho</option><option value="Fêmea">Fêmea</option></select></label>
      <Field label="Preço inicial (R$)" type="number" value={f.price} onChange={upd("price")} required />
       </fieldset>

      <div className="grid grid-cols-[1fr_90px] gap-3">
        <Field label="Cidade" value={f.city} onChange={upd("city")} placeholder="Cidade" required />
        <label className="block">
          <span className="text-xs font-medium text-stone-600">UF</span>
          <select
            value={f.state}
            onChange={upd("state")}
            required
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm focus:border-[#336A29] focus:outline-none appearance-none"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2378716c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center" }}
          >
            <option value="" disabled>UF</option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>{uf}</option>
            ))}
          </select>
        </label>
      </div>

      <TextArea label="Descrição" value={f.description} onChange={upd("description")} />

      <div className="rounded-lg border border-stone-200 p-3 space-y-2 bg-stone-50">
        <div className="text-sm font-semibold text-stone-700">Ficha sanitária</div>
        <Field label="Vacinas (separadas por vírgula)" value={f.vaccines} onChange={upd("vaccines")} />
        <Field label="Medicamentos (separados por vírgula)" value={f.medications} onChange={upd("medications")} />
        <TextArea label="Observações" value={f.notes} onChange={upd("notes")} />
      </div>

      <button
        type="submit"
        className="w-full rounded-lg py-3 font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        {animal ? "Salvar alterações" : "Cadastrar animal"}
      </button>
    </form>
  );
}

// ---------- Profile ----------
function ProfileScreen({
  user,
  bids,
  animals,
  onEdit,
  onGoTab,
  onPurchaseHistory,
  onChangePassword,
  onChangeEmail,
  onAvatarChange,
  onLogout,
}: {
  user: User;
  bids: Bid[];
  animals: Animal[];
  onEdit: () => void;
  onGoTab: (t: Tab) => void;
  onPurchaseHistory: () => void;
  onChangePassword: () => void;
  onChangeEmail: (newEmail: string) => void;
  onAvatarChange: (url: string) => void;
  onLogout: () => void;
}) {
  const [newEmail, setNewEmail] = useState("");
  const onAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onAvatarChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  const purchases = animals.filter((a) => {
    if (a.status !== "vendido") return false;
    const winner = bids
      .filter((b) => b.animalId === a.id)
      .sort((x, y) => y.value - x.value || y.createdAt - x.createdAt)[0];
    return winner?.userId === user.id;
  }).length;
  const myAnimalsCount = animals.filter((a) => a.seller === user.fullName).length;

  return (
    <div className="p-4 space-y-4">
      {/* Avatar card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt="Avatar"
                className="h-24 w-24 rounded-full object-cover ring-4 ring-stone-100"
              />
            ) : (
              <div
                className="h-24 w-24 rounded-full flex items-center justify-center text-white text-3xl font-bold ring-4 ring-stone-100"
                style={{ backgroundColor: PRIMARY }}
              >
                {user.fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <label
              className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full text-white flex items-center justify-center shadow-md cursor-pointer"
              style={{ backgroundColor: PRIMARY }}
              aria-label="Trocar foto"
            >
              <input type="file" accept="image/*" className="hidden" onChange={onAvatarFile} />
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </label>
          </div>
          <div className="mt-3 font-bold text-stone-800 text-lg">{user.fullName}</div>
          <div className="text-xs text-stone-500">{user.email}</div>
          <button
            onClick={onEdit}
            className="mt-4 w-full rounded-lg py-2.5 text-sm font-semibold text-white shadow"
            style={{ backgroundColor: PRIMARY }}
          >
            Editar perfil
          </button>
        </div>
      </div>

      {/* Quick access */}
      <div className="grid grid-cols-3 gap-2">
        <QuickAction icon={<IconGavel />} label="Meus lances" badge={bids.length} onClick={() => onGoTab("bids")} />
        <QuickAction icon={<IconCow />} label="Meus animais" badge={myAnimalsCount} onClick={() => onGoTab("myanimals")} />
        <QuickAction icon={<IconHistory />} label="Meus arremates" badge={purchases} onClick={onPurchaseHistory} />
      </div>

      {/* Personal info */}
      <SectionWithIcon title="Dados pessoais" icon={<IconUser />}>
        <Info k="Nome" v={user.fullName} />
        <Info k="E-mail" v={user.email} />
        <Info k="Telefone" v={user.phone} />
        <Info k="CPF" v={user.cpf} />
      </SectionWithIcon>

      {/* Address */}
      <SectionWithIcon title="Endereço" icon={<IconPin />}>
        {user.address.street || user.address.city ? (
          <>
            <Info k="Rua" v={`${user.address.street || "—"}${user.address.number ? ", " + user.address.number : ""}`} />
            <Info k="Bairro" v={user.address.neighborhood || "—"} />
            <Info k="Cidade" v={`${user.address.city || "—"} / ${user.address.state || "—"}`} />
            <Info k="CEP" v={user.address.zip || "—"} />
          </>
        ) : (
          <p className="text-sm text-stone-500">Nenhum endereço cadastrado. Toque em "Editar perfil" para adicionar.</p>
        )}
      </SectionWithIcon>

      {/* Security */}
      <SectionWithIcon title="Segurança" icon={<IconLock />}>
        <button
          onClick={onChangePassword}
          className="w-full flex items-center justify-between rounded-lg border border-stone-200 px-3 py-3 text-sm hover:bg-stone-50"
        >
          <span className="font-medium text-stone-800">Alterar senha</span>
          <span className="text-stone-400">›</span>
        </button>

        <div className="mt-3 rounded-lg border border-stone-200 p-3 space-y-2">
          <div>
            <label className="text-xs font-medium text-stone-600">E-mail atual</label>
            <input
              type="email"
              value={user.email}
              disabled
              className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-sm text-stone-600"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-stone-600">Novo e-mail</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="novo@email.com"
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-[#336A29] focus:outline-none"
            />
          </div>
          <button
            onClick={() => {
              if (!newEmail || !/.+@.+\..+/.test(newEmail)) return;
              onChangeEmail(newEmail);
              setNewEmail("");
            }}
            disabled={!newEmail}
            className="w-full rounded-lg py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: PRIMARY }}
          >
            Alterar e-mail
          </button>
        </div>
      </SectionWithIcon>

      <button
        onClick={onLogout}
        className="w-full rounded-lg border border-red-200 text-red-600 py-3 text-sm font-medium hover:bg-red-50"
      >
        Sair da conta
      </button>
    </div>
  );
}

function QuickAction({ icon, label, badge, onClick }: { icon: React.ReactNode; label: string; badge: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative flex flex-col items-center justify-center gap-1 rounded-xl border border-stone-200 bg-white p-3 shadow-sm hover:shadow-md transition"
    >
      <div className="text-stone-700" style={{ color: PRIMARY }}>{icon}</div>
      <div className="text-[11px] font-medium text-stone-700 text-center leading-tight">{label}</div>
      {badge > 0 && (
        <span
          className="absolute top-1.5 right-1.5 text-[10px] font-bold text-white rounded-full px-1.5 py-0.5 min-w-[18px] text-center"
          style={{ backgroundColor: PRIMARY }}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function BrandBadge({ brand }: { brand: string }) {
  const colors: Record<string, string> = {
    Visa: "#1a1f71",
    Mastercard: "#eb001b",
    Amex: "#2e77bb",
  };
  return (
    <div
      className="h-9 w-12 rounded-md text-white text-[10px] font-bold flex items-center justify-center"
      style={{ backgroundColor: colors[brand] ?? "#44403c" }}
    >
      {brand.toUpperCase()}
    </div>
  );
}

function SectionWithIcon({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <div className="flex items-center gap-2 mb-3">
        <span style={{ color: PRIMARY }}>{icon}</span>
        <div className="text-sm font-semibold text-stone-800">{title}</div>
      </div>
      {children}
    </div>
  );
}

function EditProfileScreen({ user, onSave }: { user: User; onSave: (u: User) => void }) {
  const [f, setF] = useState<User>(user);
  const upd = (k: keyof Omit<User, "address" | "avatar">) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));
  const updAddr = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, address: { ...p.address, [k]: e.target.value } }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          ...f,
          cpfOrCnpj: f.cpf,
          city: f.address.city || f.city,
          state: f.address.state || f.state,
        });
      }}
      className="p-4 space-y-4"
    >
      <SectionWithIcon title="Dados pessoais" icon={<IconUser />}>
        <div className="space-y-3">
          <Field label="Nome completo" value={f.fullName} onChange={upd("fullName")} required />
          <Field label="E-mail" type="email" value={f.email} onChange={upd("email")} required />
          <Field label="Telefone" value={f.phone} onChange={upd("phone")} />
          <Field label="CPF" value={f.cpf} onChange={upd("cpf")} />
        </div>
      </SectionWithIcon>

      <SectionWithIcon title="Endereço" icon={<IconPin />}>
        <div className="space-y-3">
          <div className="grid grid-cols-[1fr_90px] gap-3">
            <Field label="Rua" value={f.address.street} onChange={updAddr("street")} />
            <Field label="Número" value={f.address.number} onChange={updAddr("number")} />
          </div>
          <Field label="Bairro" value={f.address.neighborhood} onChange={updAddr("neighborhood")} />
          <div className="grid grid-cols-[1fr_90px] gap-3">
            <Field label="Cidade" value={f.address.city} onChange={updAddr("city")} />
            <Field label="UF" value={f.address.state} onChange={updAddr("state")} />
          </div>
          <Field label="CEP" value={f.address.zip} onChange={updAddr("zip")} placeholder="00000-000" />
        </div>
      </SectionWithIcon>

      <button
        type="submit"
        className="w-full rounded-lg py-3 font-semibold text-white shadow"
        style={{ backgroundColor: PRIMARY }}
      >
        Salvar alterações
      </button>
    </form>
  );
}

function EditCardScreen({
  card,
  onSave,
  onRemove,
}: {
  card: Card;
  onSave: (c: Omit<Card, "id">) => void;
  onRemove: () => void;
}) {
  const [f, setF] = useState({ number: card.number, holder: card.holder, exp: card.exp, cvv: "" });
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const brandFor = (n: string) => {
    const d = n.replace(/\s/g, "");
    if (d.startsWith("4")) return "Visa";
    if (d.startsWith("5")) return "Mastercard";
    if (d.startsWith("3")) return "Amex";
    return "Cartão";
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = f.number.replace(/\s/g, "");
    onSave({
      brand: brandFor(f.number),
      last4: digits.slice(-4),
      holder: f.holder,
      exp: f.exp,
      number: f.number,
    });
  };

  return (
    <form onSubmit={submit} className="p-4 space-y-3">
      <div
        className="rounded-2xl p-4 text-white shadow-lg"
        style={{ background: `linear-gradient(135deg, ${PRIMARY}, #5a8f4d)` }}
      >
        <div className="text-xs opacity-80">Cartão de crédito</div>
        <div className="mt-6 text-lg tracking-widest font-mono">
          {f.number || "•••• •••• •••• ••••"}
        </div>
        <div className="mt-4 flex justify-between text-xs">
          <div>
            <div className="opacity-70">Titular</div>
            <div className="font-semibold uppercase">{f.holder || "NOME COMPLETO"}</div>
          </div>
          <div>
            <div className="opacity-70">Validade</div>
            <div className="font-semibold">{f.exp || "MM/AA"}</div>
          </div>
        </div>
      </div>

      <Field label="Número do cartão" value={f.number} onChange={upd("number")} required />
      <Field label="Nome impresso" value={f.holder} onChange={upd("holder")} required />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Validade" value={f.exp} onChange={upd("exp")} placeholder="MM/AA" />
        <Field label="CVV" value={f.cvv} onChange={upd("cvv")} placeholder="123" />
      </div>

      <button
        type="submit"
        className="w-full rounded-lg py-3 font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        Salvar alterações
      </button>
      <button
        type="button"
        onClick={() => {
          if (confirm("Remover este cartão?")) onRemove();
        }}
        className="w-full rounded-lg border border-red-200 text-red-600 py-3 text-sm font-medium hover:bg-red-50"
      >
        Remover cartão
      </button>
    </form>
  );
}

function ChangePasswordScreen({ onSave }: { onSave: () => void }) {
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [err, setErr] = useState("");
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (f.next.length < 6) return setErr("A nova senha deve ter ao menos 6 caracteres.");
    if (f.next !== f.confirm) return setErr("As senhas não coincidem.");
    onSave();
  };

  return (
    <form onSubmit={submit} className="p-4 space-y-4">
      <SectionWithIcon title="Alterar senha" icon={<IconLock />}>
        <div className="space-y-3">
          <Field label="Senha atual" type="password" value={f.current} onChange={upd("current")} required />
          <Field label="Nova senha" type="password" value={f.next} onChange={upd("next")} required />
          <Field label="Confirmar nova senha" type="password" value={f.confirm} onChange={upd("confirm")} required />
          {err && <div className="text-xs text-red-600">{err}</div>}
          <p className="text-xs text-stone-500">
            Use ao menos 6 caracteres com letras e números para mais segurança.
          </p>
        </div>
      </SectionWithIcon>
      <button
        type="submit"
        className="w-full rounded-lg py-3 font-semibold text-white shadow"
        style={{ backgroundColor: PRIMARY }}
      >
        Salvar nova senha
      </button>
    </form>
  );
}

function PurchaseHistoryScreen({
  bids,
  animals,
  currentUserId,
  onPay,
}: {
  bids: Bid[];
  animals: Animal[];
  currentUserId: number;
  onPay: (bidId: number) => void;
}) {
  const [pixBidId, setPixBidId] = useState<number | null>(null);
  const wonAnimals = animals
    .filter((a) => a.status === "vendido")
    .map((a) => {
      const winningBid = bids
        .filter((b) => b.animalId === a.id)
        .sort((x, y) => y.value - x.value || y.createdAt - x.createdAt)[0];
      return winningBid?.userId === currentUserId ? { animal: a, bid: winningBid } : null;
    })
    .filter((x): x is { animal: Animal; bid: Bid } => x !== null);

  if (wonAnimals.length === 0) {
    return <EmptyState icon={<IconHistory />} title="Nenhum arremate ainda" subtitle="Animais vendidos em que você venceu aparecerão aqui." />;
  }
  const total = wonAnimals.reduce((s, item) => s + item.bid.value, 0);
  return (
    <div className="p-4 space-y-3">
      <div className="rounded-xl border border-stone-200 bg-white p-4 flex items-center justify-between">
        <div>
          <div className="text-xs uppercase text-stone-500">Total arrematado</div>
          <div className="text-xl font-bold" style={{ color: PRIMARY }}>{fmt(total)}</div>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase text-stone-500">Arremates</div>
          <div className="text-xl font-bold text-stone-800">{wonAnimals.length}</div>
        </div>
      </div>
      {wonAnimals.map(({ animal: a, bid: b }) => {
        const pixOpen = pixBidId === b.id;
        return (
          <div key={b.id} className="rounded-xl border border-stone-200 bg-white p-3 space-y-3">
            <div className="flex items-center gap-3">
              <img src={a.image} alt={a.name} className="h-16 w-16 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-stone-800 truncate">{a.name}</div>
                <div className="text-xs text-stone-500 truncate">Valor final · {fmt(b.value)}</div>
                <div className="text-xs font-semibold uppercase mt-0.5" style={{ color: PRIMARY }}>vendido</div>
              </div>
            </div>
            {b.paid ? (
              <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">
                Pagamento confirmado
              </div>
            ) : !pixOpen ? (
              <button
                onClick={() => setPixBidId(b.id)}
                className="w-full rounded-lg py-3 font-semibold text-white"
                style={{ backgroundColor: PRIMARY }}
              >
                Pagar
              </button>
            ) : (
              <div className="space-y-3">
                <PaymentPanel
                  amount={b.value}
                  pixCode={`00020126${String(b.id).padStart(8, "0")}5204000053039865802BR5910AGROBOV6009SAOPAULO${Math.floor(b.value)}`}
                  onConfirm={() => onPay(b.id)}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function AddCardScreen({ onSave }: { onSave: (c: Omit<Card, "id">) => void }) {
  const [f, setF] = useState({ number: "", holder: "", exp: "", cvv: "" });
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const brandFor = (n: string) => {
    const d = n.replace(/\s/g, "");
    if (d.startsWith("4")) return "Visa";
    if (d.startsWith("5")) return "Mastercard";
    if (d.startsWith("3")) return "Amex";
    return "Cartão";
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = f.number.replace(/\s/g, "");
    if (digits.length < 12) return;
    onSave({
      brand: brandFor(f.number),
      last4: digits.slice(-4),
      holder: f.holder || "—",
      exp: f.exp || "00/00",
      number: f.number,
    });
  };

  return (
    <form onSubmit={submit} className="p-4 space-y-3">
      <div
        className="rounded-2xl p-4 text-white shadow-lg"
        style={{ background: `linear-gradient(135deg, ${PRIMARY}, #5a8f4d)` }}
      >
        <div className="text-xs opacity-80">Cartão de crédito</div>
        <div className="mt-6 text-lg tracking-widest font-mono">
          {f.number || "•••• •••• •••• ••••"}
        </div>
        <div className="mt-4 flex justify-between text-xs">
          <div>
            <div className="opacity-70">Titular</div>
            <div className="font-semibold uppercase">{f.holder || "NOME COMPLETO"}</div>
          </div>
          <div>
            <div className="opacity-70">Validade</div>
            <div className="font-semibold">{f.exp || "MM/AA"}</div>
          </div>
        </div>
      </div>

      <Field label="Número do cartão" value={f.number} onChange={upd("number")} placeholder="0000 0000 0000 0000" required />
      <Field label="Nome impresso" value={f.holder} onChange={upd("holder")} required />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Validade" value={f.exp} onChange={upd("exp")} placeholder="MM/AA" />
        <Field label="CVV" value={f.cvv} onChange={upd("cvv")} placeholder="123" />
      </div>

      <label className="flex items-center gap-2 text-xs text-stone-600">
        <input type="checkbox" defaultChecked /> Salvar dados de pagamento para próximas compras
      </label>

      <button
        type="submit"
        className="w-full rounded-lg py-3 font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        Salvar cartão
      </button>
    </form>
  );
}

// ---------- Reusable UI ----------
function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-stone-600">{label}</span>
      <input
        {...props}
        className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2.5 text-sm focus:border-[#336A29] focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  ...props
}: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-stone-600">{label}</span>
      <textarea
        {...props}
        rows={3}
        className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-[#336A29] focus:outline-none"
      />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-stone-100 p-2 text-center">
      <div className="text-[10px] uppercase text-stone-500">{label}</div>
      <div className="text-sm font-bold text-stone-800">{value}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <div className="text-xs font-semibold uppercase text-stone-500 mb-2">{title}</div>
      {children}
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between py-1 text-sm">
      <span className="text-stone-500">{k}</span>
      <span className="text-stone-800 font-medium">{v}</span>
    </div>
  );
}

function EmptyState({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center text-center py-16 px-6">
      <div className="text-stone-300 mb-3 [&_svg]:h-12 [&_svg]:w-12">{icon}</div>
      <div className="font-semibold text-stone-700">{title}</div>
      <div className="text-sm text-stone-500 mt-1">{subtitle}</div>
    </div>
  );
}

// ---------- Icons ----------
function IconHome() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9.5L12 3l9 6.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V9.5z"/></svg>);
}
function IconGavel() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 13l-7 7-3-3 7-7"/><path d="M17.5 6.5l-7 7"/><path d="M14 3l7 7"/><path d="M3 21h10"/></svg>);
}
function IconCow() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4a7 7 0 0 1-14 0V8z"/><path d="M9 13h.01"/><path d="M15 13h.01"/><path d="M9 18c1 1 5 1 6 0"/></svg>);
}
function IconUser() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>);
}
function IconHistory() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>);
}
function IconPin() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>);
}
function IconCard() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>);
}
function IconLock() {
  return (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>);
}

// ---------- Producer gate & signup ----------
function ProducerGateScreen({ onSignup }: { onSignup: () => void }) {
  return (
    <div className="px-6 py-10 text-center">
      <div
        className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
        style={{ backgroundColor: `${PRIMARY}1A`, color: PRIMARY }}
      >
        <IconCow />
      </div>
      <h2 className="text-lg font-semibold text-stone-800">Cadastro de produtor necessário</h2>
      <p className="mt-2 text-sm text-stone-600">
        Para cadastrar um animal, você precisa se cadastrar como produtor.
      </p>
      <button
        onClick={onSignup}
        className="mt-6 w-full rounded-xl py-3 text-sm font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        Cadastrar como Produtor
      </button>
    </div>
  );
}

function ProducerSignupScreen({
  user,
  onSave,
}: {
  user: User;
  onSave: (data: { cnpj: string; farmName: string; ruralCep: string }) => void;
}) {
  const [f, setF] = useState({
    cnpj: user.cnpj ?? "",
    farmName: user.farmName ?? "",
    ruralCep: user.ruralCep ?? "",
  });
  const [err, setErr] = useState("");
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cnpjDigits = f.cnpj.replace(/\D/g, "");
    if (cnpjDigits.length !== 14) {
      setErr("Informe um CNPJ válido (14 dígitos).");
      return;
    }
    if (!f.farmName.trim()) {
      setErr("Informe o nome da fazenda.");
      return;
    }
    const cepDigits = f.ruralCep.replace(/\D/g, "");
    if (cepDigits.length !== 8) {
      setErr("Informe um CEP rural válido (8 dígitos).");
      return;
    }
    setErr("");
    onSave({
      cnpj: f.cnpj.trim(),
      farmName: f.farmName.trim(),
      ruralCep: f.ruralCep.trim(),
    });
  };

  const field = "w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-stone-500";
  const label = "block text-xs font-medium text-stone-600 mb-1";

  return (
    <form onSubmit={submit} className="px-5 py-6 space-y-4">
      <p className="text-sm text-stone-600">
        Preencha os dados da sua propriedade para liberar o cadastro de animais.
      </p>

      <div>
        <label className={label}>CNPJ</label>
        <input
          className={field}
          value={f.cnpj}
          onChange={upd("cnpj")}
          placeholder="00.000.000/0000-00"
          inputMode="numeric"
          maxLength={18}
        />
      </div>

      <div>
        <label className={label}>Nome da Fazenda</label>
        <input
          className={field}
          value={f.farmName}
          onChange={upd("farmName")}
          placeholder="Ex.: Fazenda Boa Vista"
          maxLength={120}
        />
      </div>

      <div>
        <label className={label}>CEP Rural</label>
        <input
          className={field}
          value={f.ruralCep}
          onChange={upd("ruralCep")}
          placeholder="00000-000"
          inputMode="numeric"
          maxLength={9}
        />
      </div>

      {err && <p className="text-sm text-red-600">{err}</p>}

      <button
        type="submit"
        className="w-full rounded-xl py-3 text-sm font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        Concluir cadastro
      </button>
    </form>
  );
}

// ---------- Address Form ----------
function AddressFormScreen({
  initial,
  defaultName,
  onSave,
}: {
  initial: Address;
  defaultName?: string;
  onSave: (a: Address) => void;
}) {
  const [f, setF] = useState<Address>({
    recipientName: initial.recipientName || defaultName || "",
    street: initial.street || "",
    number: initial.number || "",
    complement: initial.complement || "",
    neighborhood: initial.neighborhood || "",
    city: initial.city || "",
    state: initial.state || "",
    zip: initial.zip || "",
  });
  const [err, setErr] = useState("");

  const upd = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !f.recipientName?.trim() ||
      !f.zip.trim() ||
      !f.city.trim() ||
      !f.state.trim() ||
      !f.street.trim() ||
      !f.number.trim()
    ) {
      setErr("Preencha todos os campos obrigatórios.");
      return;
    }
    setErr("");
    onSave(f);
  };

  return (
    <form onSubmit={submit} className="p-4 space-y-3">
      <p className="text-sm text-stone-600">
        Precisamos do seu endereço para enviar o animal. Os dados ficam salvos para próximas compras.
      </p>

      <Field label="Nome completo *" value={f.recipientName} onChange={upd("recipientName")} maxLength={120} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="CEP *" value={f.zip} onChange={upd("zip")} placeholder="00000-000" inputMode="numeric" maxLength={9} />
        <Field label="Estado (UF) *" value={f.state} onChange={upd("state")} maxLength={2} placeholder="SP" />
      </div>
      <Field label="Cidade *" value={f.city} onChange={upd("city")} maxLength={80} />
      <div className="grid grid-cols-[1fr_120px] gap-3">
        <Field label="Rua *" value={f.street} onChange={upd("street")} maxLength={120} />
        <Field label="Número *" value={f.number} onChange={upd("number")} maxLength={10} />
      </div>
      <Field label="Complemento" value={f.complement} onChange={upd("complement")} maxLength={80} placeholder="Apto, bloco, referência" />

      {err && <p className="text-sm text-red-600">{err}</p>}

      <button
        type="submit"
        className="w-full rounded-xl py-3 text-sm font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        Salvar endereço
      </button>
    </form>
  );
}

// ---------- Shipment ----------
function ShipmentScreen({
  shipment,
  animal,
  onAdvance,
  onGoBids,
}: {
  shipment: Shipment;
  animal?: Animal;
  onAdvance: (next: ShipmentStatus) => void;
  onGoBids: () => void;
}) {
  const steps: { key: ShipmentStatus; label: string; emoji: string; color: string }[] = [
    { key: "processando", label: "Processando", emoji: "🟡", color: "#a16207" },
    { key: "enviado", label: "Enviado", emoji: "🔵", color: "#1d4ed8" },
    { key: "entregue", label: "Entregue", emoji: "🟢", color: "#15803d" },
  ];
  const currentIdx = steps.findIndex((s) => s.key === shipment.status);
  const current = steps[currentIdx];
  const next = steps[currentIdx + 1];
  const a = shipment.address;

  return (
    <div className="p-4 space-y-4">
      <div
        className="rounded-xl p-4 text-white"
        style={{ backgroundColor: current.color }}
      >
        <div className="text-xs uppercase opacity-80">Status atual</div>
        <div className="mt-1 text-2xl font-bold">
          {current.emoji} {current.label}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 p-4">
        <div className="text-xs uppercase text-stone-500 mb-2">Acompanhamento</div>
        <ol className="space-y-3">
          {steps.map((s, i) => {
            const done = i <= currentIdx;
            return (
              <li key={s.key} className="flex items-center gap-3">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: done ? s.color : "#d6d3d1" }}
                >
                  {i + 1}
                </span>
                <span className={`text-sm ${done ? "text-stone-800 font-medium" : "text-stone-400"}`}>
                  {s.emoji} {s.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="rounded-xl border border-stone-200 p-4 space-y-1">
        <div className="text-xs uppercase text-stone-500 mb-1">Pedido</div>
        <div className="text-sm text-stone-800 font-semibold">{animal?.name ?? "Animal"}</div>
        <div className="text-xs text-stone-500">{animal?.breed}</div>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-sm text-stone-600">Valor pago</span>
          <span className="text-lg font-bold" style={{ color: PRIMARY }}>{fmt(shipment.amount)}</span>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 p-4">
        <div className="text-xs uppercase text-stone-500 mb-2">Endereço de entrega</div>
        <div className="text-sm text-stone-800 font-medium">{a.recipientName}</div>
        <div className="text-sm text-stone-600">
          {a.street}, {a.number}
          {a.complement ? ` — ${a.complement}` : ""}
        </div>
        {a.neighborhood && <div className="text-sm text-stone-600">{a.neighborhood}</div>}
        <div className="text-sm text-stone-600">
          {a.city} / {a.state} — CEP {a.zip}
        </div>
      </div>

      {next && (
        <button
          onClick={() => onAdvance(next.key)}
          className="w-full rounded-xl border border-stone-200 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          Simular próximo status: {next.emoji} {next.label}
        </button>
      )}

      <button
        onClick={onGoBids}
        className="w-full rounded-xl py-3 text-sm font-semibold text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        Ver meus lances
      </button>
    </div>
  );
}

function ShipmentBlock({
  shipment,
  animals,
  onAdvance,
  onGoBids,
}: {
  shipment: Shipment | undefined;
  animals: Animal[];
  onAdvance: (next: ShipmentStatus) => void;
  onGoBids: () => void;
}) {
  if (!shipment) {
    return <div className="p-6 text-sm text-stone-500">Envio não encontrado.</div>;
  }
  const animal = animals.find((a) => a.id === shipment.animalId);
  return (
    <ShipmentScreen
      shipment={shipment}
      animal={animal}
      onAdvance={onAdvance}
      onGoBids={onGoBids}
    />
  );
}
