// SlashPrompt Configuration
// Before publishing, replace GUMROAD_PRODUCT_ID and GUMROAD_CHECKOUT_URL with your own Gumroad product values.

(function (globalScope) {
  const SLASHPROMPT_CONFIG = {
    APP_NAME: "SlashPrompt",
    VERSION: "1.0.0",
    FREE_PROMPT_LIMIT: 10,
    DEFAULT_TRIGGER: "//",
    ALLOWED_TRIGGERS: ["//", ";", "!!", "/p"],

    // === MONETIZATION (GUMROAD) ===
    // 1. Create a Digital Product on Gumroad (e.g., "SlashPrompt Pro — Lifetime License", $9 one-time)
    // 2. Enable "Generate a unique license key per sale" in Gumroad product settings
    // 3. Copy your Product ID from Gumroad -> Product -> Share / API and paste it below
    GUMROAD_PRODUCT_ID: "REPLACE_WITH_YOUR_GUMROAD_PRODUCT_ID",
    GUMROAD_CHECKOUT_URL: "https://gumroad.com/l/slashprompt-pro",

    PRO_PRICE_LABEL: "$9 one-time",

    // English starter prompts
    STARTER_PROMPTS: [
      {
        id: "starter-polish",
        title: "Polish & Clarify Writing",
        shortcut: "polish",
        category: "Writing",
        body: "Rewrite the text below so it is clear, concise, and natural. Fix grammar without changing the core meaning:\n\n",
        createdAt: 1700000001000
      },
      {
        id: "starter-summary",
        title: "Summarize + Action Items",
        shortcut: "sum",
        category: "AI",
        body: "Summarize the following content into:\n1. Key takeaways (max 5 bullets)\n2. Concrete action items\n3. Open questions or risks\n\nContent:\n",
        createdAt: 1700000002000
      },
      {
        id: "starter-email",
        title: "Professional Email Reply",
        shortcut: "email",
        category: "Work",
        body: "Hi {{name:there}},\n\nThanks for reaching out on {{date}}. Regarding {{topic}}, here is a quick update:\n\n- \n\nLet me know if you need anything else.\n\nBest regards,",
        createdAt: 1700000003000
      },
      {
        id: "starter-code",
        title: "Code Review & Bug Hunt",
        shortcut: "review",
        category: "Coding",
        body: "Review the code below as a senior engineer. Focus on:\n- Bugs and edge cases\n- Security or performance issues\n- Simpler refactoring ideas\n\nReturn concrete fixes only.\n\n```\n\n```",
        createdAt: 1700000004000
      },
      {
        id: "starter-eli5",
        title: "Explain Simply",
        shortcut: "simple",
        category: "Learning",
        body: "Explain {{concept}} in plain language as if to a smart beginner. Use one short real-world analogy and avoid jargon.",
        createdAt: 1700000005000
      },
      {
        id: "starter-today",
        title: "Quick Timestamp Note",
        shortcut: "now",
        category: "Utility",
        body: "[{{date}} {{time}}] ({{title}} — {{url}})\nNotes: ",
        createdAt: 1700000006000
      }
    ],

    // Spanish starter prompts (loaded automatically when browser language is Spanish)
    STARTER_PROMPTS_ES: [
      {
        id: "starter-polish",
        title: "Mejorar y pulir texto",
        shortcut: "pulir",
        category: "Redacción",
        body: "Reescribe el siguiente texto para que sea claro, natural y directo. Corrige errores de ortografía sin cambiar la idea principal:\n\n",
        createdAt: 1700000001000
      },
      {
        id: "starter-summary",
        title: "Resumir + Acciones clave",
        shortcut: "resumen",
        category: "IA",
        body: "Resume el siguiente contenido en:\n1. Puntos clave (máximo 5 viñetas)\n2. Acciones concretas a realizar\n3. Dudas o riesgos pendientes\n\nContenido:\n",
        createdAt: 1700000002000
      },
      {
        id: "starter-email",
        title: "Respuesta de correo profesional",
        shortcut: "correo",
        category: "Trabajo",
        body: "Hola {{nombre:equipo}},\n\nGracias por escribir el {{date}}. Sobre {{tema}}, te comparto esta actualización rápida:\n\n- \n\nCualquier cosa me avisas.\n\nSaludos,",
        createdAt: 1700000003000
      },
      {
        id: "starter-code",
        title: "Revisar código y errores",
        shortcut: "codigo",
        category: "Programación",
        body: "Revisa el siguiente código como desarrollador senior. Enfócate en:\n- Errores y casos borde\n- Problemas de seguridad o rendimiento\n- Mejoras simples de legibilidad\n\nDame solo soluciones concretas.\n\n```\n\n```",
        createdAt: 1700000004000
      },
      {
        id: "starter-eli5",
        title: "Explicar de forma sencilla",
        shortcut: "simple",
        category: "Estudio",
        body: "Explica {{concepto}} en lenguaje sencillo como para alguien que recién empieza. Usa una analogía corta de la vida real y evita tecnicismos innecesarios.",
        createdAt: 1700000005000
      },
      {
        id: "starter-today",
        title: "Nota rápida con fecha y enlace",
        shortcut: "ahora",
        category: "Utilidad",
        body: "[{{date}} {{time}}] ({{title}} — {{url}})\nNotas: ",
        createdAt: 1700000006000
      }
    ]
  };

  globalScope.SLASHPROMPT_CONFIG = SLASHPROMPT_CONFIG;
})(typeof self !== "undefined" ? self : window);
