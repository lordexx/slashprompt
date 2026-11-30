# Guía de Lanzamiento — SlashPrompt (Solo los pasos mínimos para ti)

Todo el código, los iconos, los banners de tienda, la política de privacidad y el paquete `.zip` ya están creados. Estos son **los únicos pasos** que necesitas hacer para probarla y publicarla.

---

## Paso 1 — Probar la extensión hoy en tu navegador (2 minutos, \$0)

1. Abre **Google Chrome** o **Microsoft Edge**.
2. En la barra de direcciones escribe:
   - En Chrome: `chrome://extensions`
   - En Edge: `edge://extensions`
3. Activa el interruptor **Modo de desarrollador** (esquina superior derecha / izquierda).
4. Haz clic en **Cargar descomprimida** (*Load unpacked*).
5. Selecciona la carpeta:
   `C:\Users\PC\.gemini\antigravity\scratch\slashprompt-extension`
6. Abre cualquier página (por ejemplo ChatGPT, Gmail o Google), haz clic en un cuadro de texto y escribe **`//`**.
   - Verás aparecer la paleta flotante al instante. Prueba escribir `//email` y presiona **Enter**.
7. *(Opcional)* Para probar las funciones Pro en tu PC antes de configurar Gumroad: abre el icono de SlashPrompt → pestaña **Pro ★** → escribe `DEV-TEST-PRO` y pulsa **Activate**.

---

## Paso 2 — Crear tu producto en Gumroad para cobrar automáticamente (\$0)

1. Crea una cuenta gratuita en [gumroad.com](https://gumroad.com) y conecta tu método de cobro (banco local o PayPal/Payoneer según tu país).
2. Crea un nuevo producto digital:
   - Nombre: `SlashPrompt Pro — Lifetime License`
   - Precio: **\$9 USD** (pago único)
   - Copia la descripción desde `docs/STORE_LISTING.md`.
   - **CRÍTICO:** En la configuración del producto activa **"Generate a unique license key per sale"**.
3. Publica el producto y copia dos datos:
   - Tu enlace de compra (ej. `https://tuusuario.gumroad.com/l/slashprompt-pro`).
   - Tu **Product ID** (en Gumroad: pestaña *Share* o *Content / License key* → API Product ID).
4. Pásame esos 2 datos aquí en el chat (o pégalos en `src/config.js`) y yo vuelvo a generar el `.zip` final listo para tiendas.

---

## Paso 3 — Publicar la Política de Privacidad gratis (\$0)

Las tiendas piden una URL pública de política de privacidad. Ya tienes el archivo listo en `docs/privacy.html`.
- Opción más rápida (\$0): Sube `docs/privacy.html` a un repositorio público de GitHub y activa **GitHub Pages** (te da una URL gratis tipo `https://tuusuario.github.io/slashprompt/privacy.html`).

---

## Paso 4 — Subir la extensión a las tiendas

El paquete ya empaquetado está en `dist/slashprompt-v1.0.0.zip` (y los banners listos están en `assets/store/`).

### A) Microsoft Edge Add-ons (**GRATIS — \$0**)
1. Entra a [partner.microsoft.com/dashboard/microsoftedge](https://partner.microsoft.com/dashboard/microsoftedge) con tu cuenta Microsoft.
2. Haz clic en **Crear nueva extensión** → sube `dist/slashprompt-v1.0.0.zip`.
3. Pega el título, resumen y descripción de `docs/STORE_LISTING.md`.
4. Sube los iconos (`assets/icons/icon128.png`) y las imágenes promocionales (`assets/store/promo-1280x800.png` y `promo-440x280.png`).
5. Envía a revisión (suele aprobarse en 2–5 días).

### B) Chrome Web Store (**\$5 USD pago único — el 80%+ del tráfico**)
1. Entra a [chrome.google.com/webstore/devconsole](https://chrome.google.com/webstore/devconsole) y paga el registro único de \$5 USD.
2. Sube el **mismo** archivo `dist/slashprompt-v1.0.0.zip`.
3. Pega los mismos textos de `docs/STORE_LISTING.md`, sube `promo-1280x800.png` y `promo-440x280.png`, y pega la URL de tu `privacy.html`.
4. En justificación de permisos indica:
   - `storage`: Stores user prompts, settings, and Pro license status locally.
   - `host_permissions (api.gumroad.com)`: Verifies user-entered Pro license keys with Gumroad API only when the user clicks Activate.
5. Envía a revisión (normalmente 1–3 días).

---

## Meta de rentabilidad
- Precio Pro: **\$9 USD** pago único (~8 USD netos después de comisión de Gumroad).
- Solo necesitas **3 ventas al mes** (3 personas de todo el mundo que instalen la versión gratis desde Chrome/Edge y desbloqueen Pro) para generar **~\$24 USD/mes** y cubrir un plan de IA sin costo de servidores.
