export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? 'Techkilla SuperAdmin',
  isProd: process.env.NODE_ENV === 'production',
};
