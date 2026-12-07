# Altalink Internet — App Mobile (SvelteKit + Capacitor)

Aplicativo oficial da **Altalink Internet** para Android e iOS, com teste de velocidade em tempo real, catálogo de planos & TV e atendimento rápido via WhatsApp `(21) 99086-2337`.

## Stack
- **Frontend:** SvelteKit 3 + `@sveltejs/adapter-static` (SPA)
- **Mobile Nativo:** Capacitor (`android/` e `ios/`) + `@capacitor/network` + `@capacitor/status-bar`
- **CI/CD:** GitHub Actions (`.github/workflows/android.yml` e `.github/workflows/ios.yml`)

## Rodando localmente
```bash
npm install
npm run dev
```

Para testar o build de produção:
```bash
npm run check
npm run build
npm run preview
```

Sempre que alterar o código web e quiser atualizar os projetos nativos:
```bash
npm run build
npx cap sync
```

## Como subir para o GitHub e gerar os builds
Você não precisa de Android Studio ou Mac local para validar os builds iniciais:

1. Crie um repositório vazio no GitHub (ex.: `altalink-app`).
2. Na pasta do projeto, inicialize o Git e envie para a branch `main`:
   ```bash
   git init
   git add .
   git commit -m "feat: app Altalink SvelteKit + Capacitor"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/altalink-app.git
   git push -u origin main
   ```
3. No GitHub, abra a aba **Actions**:
   - **Build Android (Capacitor):** gera o `app-debug.apk` pronto para baixar e testar no celular em **Artifacts**.
   - **Build iOS (Capacitor):** valida a compilação do projeto Xcode no macOS.

## Publicação nas Lojas (Google Play e App Store)
- **Android (Google Play):** adicione sua keystore nos *Secrets* do repositório e adicione o passo `./gradlew bundleRelease` no `.github/workflows/android.yml` para gerar o `.aab` assinado.
- **iOS (App Store / TestFlight):** configure certificado de distribuição + provisioning profile da Apple Developer nos *Secrets* do GitHub para exportar o `.ipa` assinado.

## Integração futura com o CRM
A camada de integração já está preparada em `src/lib/services/crm.ts`. Quando as credenciais/API do CRM da Altalink estiverem disponíveis, basta implementar os métodos nesse arquivo para habilitar a Área do Assinante (faturas e status do contrato).
