# AgroBov · Leilões de gado

Protótipo de leilões de gado. O usuário pode consultar os dados de um lote, dar um lance e acompanhar o pagamento simulado e as etapas de entrega.

Desenvolvi a interface e os fluxos do aplicativo em React e TypeScript, com apoio do Lovable na prototipação. O projeto utiliza Supabase.

<details>
<summary>Briefing original do protótipo</summary>


Create a complete mobile app for cattle auction (livestock auction), fully functional from the start.

The app must include:

- Login and registration screen

- Home screen with list of animals for auction

- Animal detail screen with:

  - image

  - weight

  - age

  - current price

- Bid functionality:

  - user can place a bid

  - show confirmation message

After bidding:

- Show a payment section (Pix simulation) on the same screen

- Include:

  - final price

  - "Gerar Pix" button

  - "Confirmar pagamento" button

After payment:

- Show delivery status:

  - pagamento confirmado

  - em transporte

  - entregue

IMPORTANT:

- Build everything already connected and working

- Do not require future fixes

- Do not use complex or dynamic routes

- Keep navigation simple and functional

DESIGN:

- Primary color must be #336A29

- Use a modern, clean interface

- Use the provided logo image in the login screen and header

- Apply the same visual identity across all screens

The app must be ready to use and visually consistent from the start.

</details>

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://smart-herd-auction.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/670bbc8b-ec0b-4511-a8ea-250f9d13b731).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone https://github.com/EmillyLiima/smart-herd-auction.git
cd smart-herd-auction
npm i
npm run dev
```
