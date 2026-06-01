## Objetivo

Substituir todo o estado em memória do `src/routes/index.tsx` por leitura/gravação nas tabelas reais (`perfis`, `animais`, `leiloes`, `lances`) e ativar Realtime nos lances.

## Banco (já feito ✅)

- Tabelas criadas com RLS, triggers de validação de lance e criação automática de perfil no signup
- Realtime habilitado em `lances` e `leiloes`

## O que vai mudar no código

### 1. Autenticação real
- Tela atual `AuthScreen` (mock) passa a usar `supabase.auth.signUp` / `signInWithPassword`
- Listener `onAuthStateChange` no topo do `App` carrega/limpa a sessão
- Logout chama `supabase.auth.signOut`
- Cadastro envia `nome`, `telefone` em `options.data` → trigger `handle_new_user` cria o perfil
- Perfil é carregado da tabela `perfis` após login

### 2. Camada de dados (novo arquivo `src/lib/data.ts`)
Funções tipadas isolando o Supabase:
- `listAnimais()`, `criarAnimal()`, `atualizarAnimal()`
- `listLeiloes()`, `criarLeilao()`, `finalizarLeilao()`
- `listLances(leilaoId?)`, `darLance()`
- `getPerfil()`, `atualizarPerfil()`
- `subscribeLancesRealtime(cb)` e `subscribeLeiloesRealtime(cb)`

### 3. Refactor do `index.tsx`
Cada bloco de `useState([])` vira um `useState` alimentado por `useEffect` (load + subscribe):

```text
useState SEED_ANIMALS     →  fetch animais + subscribe leiloes
useState bids []          →  fetch lances + subscribe Realtime
useState auctions []      →  fetch leiloes + subscribe Realtime
useState user (mock)      →  sessão do Supabase + perfil
```

Mutações (criar animal, dar lance, finalizar leilão, atualizar perfil) chamam as funções do `data.ts` e dependem do Realtime para refletir nas outras telas.

### 4. Realtime nos lances
Subscription única no nível do `App`:
```ts
supabase.channel('lances')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'lances' },
      (p) => setBids(prev => [...prev, mapLance(p.new)]))
  .subscribe()
```
Mesmo padrão para `leiloes` (UPDATE de `valor_lance_atual` e `status`).

### 5. Limpeza
- Remoção de `SEED_ANIMALS` e demais mocks
- Cartão de crédito, envio, endereço continuam só no estado local (não tem tabela)
- Tela "Meus arremates" passa a calcular vencedor com `auth.uid()` real

## Riscos e mitigações

- **Arquivo de 2838 linhas**: refactor é amplo. Faço em commits lógicos por tela; testo o fluxo após cada um.
- **Campos do mock ≠ colunas reais** (ex.: `seller`, `price`, `imageUrl`): crio um mapper `mapAnimal(row)` que converte uma linha do banco no shape que os componentes já esperam — minimiza alterações nos componentes.
- **Schema sem campos visuais** (foto principal, nome, raça em pt): uso `identificacao` como nome e a primeira posição de `fotos[]` como imagem.
- **Animais precisam de leilão**: ao criar animal, abre tela existente "Listar animal" que cria a row em `leiloes` junto.
- **Sem alteração de telas existentes**: layouts/componentes preservados — só troco a fonte dos dados.

## Não incluído nesta etapa
- Login Google (posso adicionar depois — só pedir)
- Upload real de fotos (continua como URL string até habilitar Storage)
- Pagamento Pix (continua simulado, não tem tabela)

Após sua aprovação eu começo o refactor.