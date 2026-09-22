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
    ],
  },
];

export default eslintConfig;
