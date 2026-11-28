# Porta a Porta

Aplicativo de celular onde um morador compra do vizinho que cozinha, dentro do próprio
condomínio. Substitui o grupo de WhatsApp do prédio: catálogo, preço, pedido vinculado à
unidade e um chat por pedido, numa vitrine fechada que só enxerga o seu condomínio.

React Native + Expo + TypeScript, com banco SQLite no próprio aparelho.

---

## Como rodar

Precisa ter **Node.js 20 ou mais novo** (`node -v`) e, para ver o app na tela, uma destas três
coisas: o **Expo Go** instalado no celular (no mesmo Wi-Fi do computador), **Xcode** num Mac,
ou o **Android Studio**.

```bash
git clone https://github.com/CaioPedrosaa/porta-a-porta.git
```

```bash
cd porta-a-porta
```

```bash
npm install
```

```bash
npx expo start
```

O terminal mostra um QR Code e fica aberto. Escaneie com o Expo Go, ou aperte **`i`** para o
simulador de iPhone e **`a`** para o emulador de Android. Para parar: **Ctrl + C**.

O gerenciador de pacotes é o **npm** — o `package-lock.json` é que manda. Não misture com yarn
nem pnpm.

### Conferir a saúde do projeto

```bash
npx tsc --noEmit
```

```bash
npm test
```

Não responder nada no primeiro é o resultado bom: zero erro de tipagem. O segundo roda a suíte
automatizada — **12 suítes e 153 testes** em 28/11/2026, parte deles contra um banco SQLite de
verdade.

---

## Contas de demonstração

O banco se cria e se popula sozinho na primeira vez que o app abre: o Condomínio Porta a Porta,
6 moradores, 18 produtos em 6 lojas e um pedido finalizado para cada morador.

**A senha de todas as contas é `123456`.** O código de convite do condomínio é **`PORTA1`**.

| E-mail | Unidade | Papel |
|---|---|---|
| `davi@email.com` | Bloco A - 1 | Síndico — é o único que vê a tela de Moradores e convites |
| `roberta@email.com` | Bloco A - 101 | Morador (compra e vende) |
| `caio@email.com` | Bloco A - 101 | Morador (compra e vende) |
| `marina@email.com` | Bloco B - 204 | Morador (compra e vende) |
| `thiago@email.com` | Bloco B - 302 | Morador (compra e vende) |
| `helena@email.com` | Bloco C - 108 | Morador (compra e vende) |

No condomínio a mesma pessoa compra e vende, então o padrão de quem se cadastra é **AMBOS**.
Para ver o lado vendedor de qualquer conta: **Perfil → Perfil de vendedor**.

---

## O que o aplicativo faz

São 16 telas — 15 rotas mais a tela de espera de quem ainda não foi confirmado — e três folhas
deslizantes: o item, o carrinho e o detalhe do pedido. Todas em modo claro e escuro,
acompanhando o tema do celular. O caminho principal funciona de ponta a ponta, gravando tudo
em banco:

1. **Entrar** com e-mail e senha — a senha é conferida contra um hash, não contra texto guardado.
2. **Vitrine** — as lojas ativas do seu condomínio, com foto, nota e busca por nome de loja ou
   de prato.
3. **Loja** — o cardápio daquele vizinho. É daqui que o item vai para o carrinho.
4. **Carrinho e pedido** — a quantidade se escolhe ao adicionar o item (1 a 20); o carrinho
   leva à revisão, e é lá que o pedido é confirmado. Ele nasce com status Pendente.
5. **Acompanhar** — o vendedor avança Pendente → Aceito → Em preparo → A caminho → Finalizado,
   e a tela do comprador acompanha.
6. **Conversar** — cada pedido abre um chat de texto, onde a entrega é combinada.
7. **Avaliar** — pedido finalizado recebe nota de 1 a 5, que não pode ser editada depois e muda
   a nota da loja na vitrine.
8. **Vender** — cadastro de produto com edição e desativação, limite de 15 produtos ativos
   checado no banco, e um dashboard com receita, ticket médio e vendas recentes.
9. **Administrar** (só o síndico) — gera o código de convite com prazo e confirma ou recusa
   quem pediu entrada.

---

## Stack e estrutura

Expo SDK 57 · React Native 0.86 · React 19.2 · TypeScript 6 · `expo-sqlite` 57 ·
react-navigation v7 · jest + jest-expo.

| Onde | O que vive ali |
|---|---|
| `App.tsx` | Só as duas folhas deslizantes. Não faz consulta ao banco. |
| `src/screens/` | As telas. |
| `src/navigation/` | As rotas: native-stack com as abas dentro. |
| `src/data/` | O estado do app e a ponte entre tela e banco. |
| `src/database/` | Conexão, migrações, consultas, sessão e senha. |
| `src/theme/` | Cores, tipografia e espaçamento, nos dois temas. |
| `src/components/` | As peças reaproveitadas em todas as telas. |

O banco é um arquivo SQLite (`porta_a_porta.db`) dentro do próprio aparelho, com **10 tabelas**
e esquema na **versão 4**, controlada por `PRAGMA user_version`. Mudança de esquema entra como
um passo novo de migração, nunca editando um passo que já rodou — senão o banco de quem já tem
o app instalado seria apagado.

---

## O que está declarado como limite

Nada disto é esquecimento; está assumido e explicado no documento do projeto:

- **Não há servidor.** Cada aparelho tem o seu banco, então comprador e vendedor precisam estar
  no mesmo aparelho para a demonstração.
- **Senha é SHA-256 com salt individual, não bcrypt.** bcrypt e Argon2 exigem compilar código
  nativo, o que tiraria o app do Expo Go.
- **Sem notificação push** — o comprador descobre a mudança de status ao abrir o app.
- **Sem upload de imagem** — a foto do produto é um endereço digitado ou um arquivo embarcado.
- **Sem pagamento e sem entregador** — a entrega é combinada no chat, no corredor do prédio.
- Não dá para cancelar um pedido. Dentro do carrinho também não dá para remover um item nem
  mudar a quantidade — isso se decide na hora de adicionar.

Trabalho de faculdade de Davi Cardoso, Caio Pedrosa e Daniel Andrade.
