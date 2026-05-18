import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import logo from "@/assets/agrobov-logo.png";

export const Route = createFileRoute("/")({
  component: Index,
});

type Screen = "auth" | "home" | "detail" | "payment" | "delivery";

type Animal = {
  id: number;
  name: string;
  breed: string;
  weight: number;
  age: number;
  price: number;
  image: string;
};

const ANIMALS: Animal[] = [
  {
    id: 1,
    name: "Touro Nelore",
    breed: "Nelore",
    weight: 720,
    age: 4,
    price: 8500,
    image:
      "https://images.unsplash.com/photo-1546445317-29f4545e9d53?w=800&q=80",
  },
  {
    id: 2,
    name: "Vaca Girolando",
    breed: "Girolando",
    weight: 540,
    age: 5,
    price: 6200,
    image:
      "https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800&q=80",
  },
  {
    id: 3,
    name: "Bezerro Angus",
    breed: "Angus",
    weight: 280,
    age: 1,
    price: 4100,
    image:
      "https://images.unsplash.com/photo-1605191240745-99cef9817be8?w=800&q=80",
  },
  {
    id: 4,
    name: "Touro Brahman",
    breed: "Brahman",
    weight: 810,
    age: 5,
    price: 9800,
    image:
      "https://images.unsplash.com/photo-1583952077630-66deba554c1d?w=800&q=80",
  },
  {
    id: 5,
    name: "Vaca Holandesa",
    breed: "Holandesa",
    weight: 600,
    age: 4,
    price: 7300,
    image:
      "https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?w=800&q=80",
  },
];

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Index() {
  const [screen, setScreen] = useState<Screen>("auth");
  const [user, setUser] = useState<string>("");
  const [selected, setSelected] = useState<Animal | null>(null);
  const [finalPrice, setFinalPrice] = useState(0);

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="mx-auto max-w-md min-h-screen bg-white shadow-xl flex flex-col">
        {screen !== "auth" && (
          <Header
            user={user}
            onHome={() => setScreen("home")}
            onLogout={() => {
              setUser("");
              setScreen("auth");
            }}
          />
        )}
        <main className="flex-1">
          {screen === "auth" && (
            <AuthScreen
              onLogin={(name) => {
                setUser(name);
                setScreen("home");
              }}
            />
          )}
          {screen === "home" && (
            <HomeScreen
              onSelect={(a) => {
                setSelected(a);
                setScreen("detail");
              }}
            />
          )}
          {screen === "detail" && selected && (
            <DetailScreen
              animal={selected}
              onBid={(price) => {
                setFinalPrice(price);
                setScreen("payment");
              }}
            />
          )}
          {screen === "payment" && selected && (
            <PaymentScreen
              animal={selected}
              price={finalPrice}
              onPaid={() => setScreen("delivery")}
            />
          )}
          {screen === "delivery" && selected && (
            <DeliveryScreen
              animal={selected}
              onBack={() => setScreen("home")}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function Header({
  user,
  onHome,
  onLogout,
}: {
  user: string;
  onHome: () => void;
  onLogout: () => void;
}) {
  return (
    <header
      className="flex items-center justify-between px-4 py-3 text-white"
      style={{ backgroundColor: "#336A29" }}
    >
      <button onClick={onHome} className="flex items-center gap-2">
        <img src={logo} alt="agrobov" className="h-10 w-10 rounded-full object-cover" />
        <span className="font-bold text-lg">agrobov</span>
      </button>
      <div className="flex items-center gap-3 text-sm">
        <span className="opacity-90">Olá, {user}</span>
        <button
          onClick={onLogout}
          className="rounded bg-white/15 px-2 py-1 text-xs hover:bg-white/25"
        >
          Sair
        </button>
      </div>
    </header>
  );
}

function AuthScreen({ onLogin }: { onLogin: (name: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    onLogin(name || email.split("@")[0]);
  };

  return (
    <div className="flex flex-col items-center px-6 py-10">
      <img src={logo} alt="agrobov" className="h-32 w-32 rounded-2xl object-cover shadow-lg" />
      <h1 className="mt-4 text-2xl font-bold" style={{ color: "#336A29" }}>
        agrobov
      </h1>
      <p className="text-sm text-stone-500">Leilão de gado online</p>

      <div className="mt-6 flex w-full rounded-lg bg-stone-100 p-1">
        <button
          onClick={() => setMode("login")}
          className={`flex-1 rounded-md py-2 text-sm font-medium ${
            mode === "login" ? "bg-white shadow text-stone-900" : "text-stone-500"
          }`}
        >
          Entrar
        </button>
        <button
          onClick={() => setMode("register")}
          className={`flex-1 rounded-md py-2 text-sm font-medium ${
            mode === "register" ? "bg-white shadow text-stone-900" : "text-stone-500"
          }`}
        >
          Cadastrar
        </button>
      </div>

      <form onSubmit={submit} className="mt-6 w-full space-y-3">
        {mode === "register" && (
          <input
            type="text"
            placeholder="Nome completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-stone-200 px-3 py-3 text-sm focus:border-[#336A29] focus:outline-none"
          />
        )}
        <input
          type="email"
          placeholder="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full rounded-lg border border-stone-200 px-3 py-3 text-sm focus:border-[#336A29] focus:outline-none"
        />
        <input
          type="password"
          placeholder="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full rounded-lg border border-stone-200 px-3 py-3 text-sm focus:border-[#336A29] focus:outline-none"
        />
        <button
          type="submit"
          className="w-full rounded-lg py-3 font-semibold text-white shadow"
          style={{ backgroundColor: "#336A29" }}
        >
          {mode === "login" ? "Entrar" : "Criar conta"}
        </button>
      </form>
    </div>
  );
}

function HomeScreen({ onSelect }: { onSelect: (a: Animal) => void }) {
  return (
    <div className="p-4">
      <h2 className="text-xl font-bold text-stone-800">Animais em leilão</h2>
      <p className="text-sm text-stone-500 mb-4">
        Toque em um animal para dar seu lance
      </p>
      <div className="space-y-3">
        {ANIMALS.map((a) => (
          <button
            key={a.id}
            onClick={() => onSelect(a)}
            className="flex w-full items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-left shadow-sm hover:shadow-md transition"
          >
            <img
              src={a.image}
              alt={a.name}
              className="h-20 w-20 rounded-lg object-cover"
            />
            <div className="flex-1">
              <div className="font-semibold text-stone-800">{a.name}</div>
              <div className="text-xs text-stone-500">
                {a.breed} · {a.weight}kg · {a.age} anos
              </div>
              <div
                className="mt-1 text-sm font-bold"
                style={{ color: "#336A29" }}
              >
                {fmt(a.price)}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function DetailScreen({
  animal,
  onBid,
}: {
  animal: Animal;
  onBid: (price: number) => void;
}) {
  const [bid, setBid] = useState(animal.price + 100);
  const [confirm, setConfirm] = useState(false);

  const placeBid = () => {
    if (bid <= animal.price) return;
    setConfirm(true);
  };

  return (
    <div className="pb-6">
      <img
        src={animal.image}
        alt={animal.name}
        className="h-56 w-full object-cover"
      />
      <div className="p-4 space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-800">{animal.name}</h2>
          <p className="text-sm text-stone-500">{animal.breed}</p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Stat label="Peso" value={`${animal.weight} kg`} />
          <Stat label="Idade" value={`${animal.age} anos`} />
          <Stat label="Lance atual" value={fmt(animal.price)} />
        </div>

        {confirm ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="font-semibold" style={{ color: "#336A29" }}>
              ✓ Lance confirmado!
            </div>
            <p className="mt-1 text-sm text-stone-600">
              Seu lance de {fmt(bid)} foi registrado. Prossiga para o pagamento.
            </p>
            <button
              onClick={() => onBid(bid)}
              className="mt-3 w-full rounded-lg py-3 font-semibold text-white"
              style={{ backgroundColor: "#336A29" }}
            >
              Ir para pagamento
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-stone-200 p-4">
            <label className="text-sm font-medium text-stone-700">
              Seu lance (mínimo {fmt(animal.price + 100)})
            </label>
            <input
              type="number"
              value={bid}
              min={animal.price + 100}
              step={100}
              onChange={(e) => setBid(Number(e.target.value))}
              className="mt-2 w-full rounded-lg border border-stone-200 px-3 py-3 text-lg font-semibold focus:border-[#336A29] focus:outline-none"
            />
            <button
              onClick={placeBid}
              className="mt-3 w-full rounded-lg py-3 font-semibold text-white"
              style={{ backgroundColor: "#336A29" }}
            >
              Dar lance
            </button>
          </div>
        )}
      </div>
    </div>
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

function PaymentScreen({
  animal,
  price,
  onPaid,
}: {
  animal: Animal;
  price: number;
  onPaid: () => void;
}) {
  const [pixCode, setPixCode] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const generatePix = () => {
    const code =
      "00020126" +
      Math.random().toString(36).slice(2, 10).toUpperCase() +
      "5204000053039865802BR5910AGROBOV6009SAOPAULO";
    setPixCode(code);
  };

  const confirm = () => {
    setPaying(true);
    setTimeout(() => onPaid(), 1000);
  };

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold text-stone-800">Pagamento via Pix</h2>

      <div className="rounded-xl border border-stone-200 p-4">
        <div className="flex items-center gap-3">
          <img
            src={animal.image}
            alt={animal.name}
            className="h-14 w-14 rounded-lg object-cover"
          />
          <div>
            <div className="font-semibold text-stone-800">{animal.name}</div>
            <div className="text-xs text-stone-500">{animal.breed}</div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
          <span className="text-sm text-stone-600">Valor final</span>
          <span className="text-2xl font-bold" style={{ color: "#336A29" }}>
            {fmt(price)}
          </span>
        </div>
      </div>

      {!pixCode ? (
        <button
          onClick={generatePix}
          className="w-full rounded-lg py-3 font-semibold text-white"
          style={{ backgroundColor: "#336A29" }}
        >
          Gerar Pix
        </button>
      ) : (
        <div className="space-y-3">
          <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
            <div className="text-xs uppercase text-stone-500 mb-2">
              Código Pix copia e cola
            </div>
            <div className="break-all rounded bg-white p-3 text-xs font-mono text-stone-700 border border-stone-200">
              {pixCode}
            </div>
            <div className="mt-3 flex justify-center">
              <div className="h-32 w-32 bg-[repeating-conic-gradient(#000_0_25%,#fff_0_50%)] bg-[size:8px_8px] rounded" />
            </div>
          </div>
          <button
            onClick={confirm}
            disabled={paying}
            className="w-full rounded-lg py-3 font-semibold text-white disabled:opacity-60"
            style={{ backgroundColor: "#336A29" }}
          >
            {paying ? "Processando..." : "Confirmar pagamento"}
          </button>
        </div>
      )}
    </div>
  );
}

function DeliveryScreen({
  animal,
  onBack,
}: {
  animal: Animal;
  onBack: () => void;
}) {
  const [step, setStep] = useState(0);
  const steps = ["Pagamento confirmado", "Em transporte", "Entregue"];

  useEffect(() => {
    if (step < steps.length - 1) {
      const t = setTimeout(() => setStep((s) => s + 1), 2000);
      return () => clearTimeout(t);
    }
  }, [step]);

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold text-stone-800">Status da entrega</h2>

      <div className="rounded-xl border border-stone-200 p-4 flex items-center gap-3">
        <img
          src={animal.image}
          alt={animal.name}
          className="h-14 w-14 rounded-lg object-cover"
        />
        <div>
          <div className="font-semibold text-stone-800">{animal.name}</div>
          <div className="text-xs text-stone-500">Pedido #{animal.id}00{Date.now() % 100}</div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 p-4 space-y-4">
        {steps.map((label, i) => {
          const done = i <= step;
          return (
            <div key={label} className="flex items-center gap-3">
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                  done ? "" : "bg-stone-300"
                }`}
                style={done ? { backgroundColor: "#336A29" } : {}}
              >
                {done ? "✓" : i + 1}
              </div>
              <div className="flex-1">
                <div
                  className={`text-sm font-medium ${
                    done ? "text-stone-800" : "text-stone-400"
                  }`}
                >
                  {label}
                </div>
                {i === step && i < steps.length - 1 && (
                  <div className="text-xs text-stone-500">Atualizando...</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {step === steps.length - 1 && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-stone-700">
          🎉 Seu animal foi entregue com sucesso!
        </div>
      )}

      <button
        onClick={onBack}
        className="w-full rounded-lg border-2 py-3 font-semibold"
        style={{ borderColor: "#336A29", color: "#336A29" }}
      >
        Voltar ao leilão
      </button>
    </div>
  );
}
