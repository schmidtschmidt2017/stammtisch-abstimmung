import nextConfig from "eslint-config-next";

const eslintConfig = [
  ...nextConfig,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "dist/**",
      "build/**",
      "supabase/.branches/**",
      "supabase/.temp/**",
      // Fremdes Uebungs-Repo, das lokal im Projektordner liegt - nicht Teil der App.
      "agentic-engineering-training-python/**",
    ],
  },
];

export default eslintConfig;
