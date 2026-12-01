import type { NextConfig } from 'next';
const config: NextConfig = { output: 'standalone', poweredByHeader: false,
  serverExternalPackages: ['wordpos', 'wordnet-db'],
  outputFileTracingIncludes: { '/*': ['./node_modules/wordnet-db/dict/**/*', './node_modules/wordnet-db/LICENSE'] },
};
export default config;
