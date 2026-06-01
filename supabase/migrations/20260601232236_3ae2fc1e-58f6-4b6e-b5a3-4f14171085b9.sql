
-- 1. Perfis
create table public.perfis (
  id uuid references auth.users on delete cascade not null primary key,
  nome text not null,
  tipo_usuario text check (tipo_usuario in ('Produtor', 'Comprador', 'Administrador')),
  cpf_cnpj text unique,
  telefone text,
  created_at timestamp with time zone default now()
);
grant select on public.perfis to anon;
grant select, insert, update, delete on public.perfis to authenticated;
grant all on public.perfis to service_role;
alter table public.perfis enable row level security;

create policy "Perfis visíveis para todos" on public.perfis for select using (true);
create policy "Usuário insere próprio perfil" on public.perfis for insert with check (auth.uid() = id);
create policy "Usuário atualiza próprio perfil" on public.perfis for update using (auth.uid() = id);
create policy "Usuário deleta próprio perfil" on public.perfis for delete using (auth.uid() = id);

-- 2. Animais
create table public.animais (
  id uuid default gen_random_uuid() primary key,
  produtor_id uuid references public.perfis(id) on delete cascade not null,
  identificacao text not null,
  raca text,
  idade int,
  peso float,
  lance_minimo decimal(12,2),
  status text default 'cadastrado',
  fotos text[],
  created_at timestamp with time zone default now()
);
grant select on public.animais to anon;
grant select, insert, update, delete on public.animais to authenticated;
grant all on public.animais to service_role;
alter table public.animais enable row level security;

create policy "Animais visíveis para todos" on public.animais for select using (true);
create policy "Produtor insere animal" on public.animais for insert with check (auth.uid() = produtor_id);
create policy "Produtor atualiza próprio animal" on public.animais for update using (auth.uid() = produtor_id);
create policy "Produtor deleta próprio animal" on public.animais for delete using (auth.uid() = produtor_id);

-- 3. Leilões
create table public.leiloes (
  id uuid default gen_random_uuid() primary key,
  animal_id uuid references public.animais(id) on delete cascade not null,
  data_inicio timestamp with time zone not null,
  data_fim timestamp with time zone not null,
  valor_lance_atual decimal(12,2) default 0,
  status text default 'pendente'
);
grant select on public.leiloes to anon;
grant select, insert, update, delete on public.leiloes to authenticated;
grant all on public.leiloes to service_role;
alter table public.leiloes enable row level security;

create policy "Leilões visíveis para todos" on public.leiloes for select using (true);
create policy "Produtor cria leilão do seu animal" on public.leiloes for insert
  with check (exists (select 1 from public.animais a where a.id = animal_id and a.produtor_id = auth.uid()));
create policy "Produtor atualiza leilão do seu animal" on public.leiloes for update
  using (exists (select 1 from public.animais a where a.id = animal_id and a.produtor_id = auth.uid()));
create policy "Produtor deleta leilão do seu animal" on public.leiloes for delete
  using (exists (select 1 from public.animais a where a.id = animal_id and a.produtor_id = auth.uid()));

-- 4. Lances
create table public.lances (
  id uuid default gen_random_uuid() primary key,
  leilao_id uuid references public.leiloes(id) on delete cascade not null,
  comprador_id uuid references public.perfis(id) on delete cascade not null,
  valor decimal(12,2) not null,
  created_at timestamp with time zone default now()
);
grant select on public.lances to anon;
grant select, insert, update, delete on public.lances to authenticated;
grant all on public.lances to service_role;
alter table public.lances enable row level security;

create policy "Lances visíveis para todos" on public.lances for select using (true);
create policy "Comprador insere próprio lance" on public.lances for insert with check (auth.uid() = comprador_id);

-- 5. Validação de lances
create or replace function public.validar_lance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lance_atual decimal(12,2);
  v_lance_minimo decimal(12,2);
begin
  select l.valor_lance_atual, a.lance_minimo
  into v_lance_atual, v_lance_minimo
  from public.leiloes l
  join public.animais a on l.animal_id = a.id
  where l.id = new.leilao_id;

  if v_lance_atual = 0 then
    if new.valor < v_lance_minimo then
      raise exception 'O primeiro lance não pode ser menor que o lance mínimo do animal (R$ %)', v_lance_minimo;
    end if;
  elsif new.valor <= v_lance_atual then
    raise exception 'O valor do lance deve ser maior que o lance atual (R$ %)', v_lance_atual;
  end if;

  update public.leiloes set valor_lance_atual = new.valor where id = new.leilao_id;
  return new;
end;
$$;

create trigger trigger_validar_lance
  before insert on public.lances
  for each row execute function public.validar_lance();

-- 6. Sincroniza novos usuários
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, nome, tipo_usuario, telefone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'nome', 'Usuário Novo'),
    'Comprador',
    new.phone
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. Realtime nos lances e leilões
alter table public.lances replica identity full;
alter table public.leiloes replica identity full;
alter publication supabase_realtime add table public.lances;
alter publication supabase_realtime add table public.leiloes;
