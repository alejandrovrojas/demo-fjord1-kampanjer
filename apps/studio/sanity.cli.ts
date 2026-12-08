import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? 'cfeond31',
    dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  },
  studioHost: 'fjord1-poc',
  deployment: { appId: 'f7quhxyxemdvit0qo4x8jzat', autoUpdates: true },
  typegen: {
    enabled: true,
    path: ['../web/src/**/*.{ts,tsx}'],
    schema: './schema.json',
    generates: '../../packages/sanity-types/src/sanity.types.ts',
    overloadClientMethods: true,
  },
})
