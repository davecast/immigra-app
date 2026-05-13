export type AppEnv = "local" | "development" | "staging" | "production";

type EnvConfig = {
  backendUrl: string;
};

const envConfigs: Record<AppEnv, EnvConfig> = {
  local:       { backendUrl: "http://127.0.0.1:8000" },
  development: { backendUrl: "https://api.taxapp.dev" },
  staging:     { backendUrl: "https://api.taxapp.dev" },
  production:  { backendUrl: "https://api.taxapp.dev" },
};

const VALID_APP_ENVS: readonly AppEnv[] = ["local", "development", "staging", "production"];

function isAppEnv(value: string | undefined): value is AppEnv {
  return typeof value === "string" && (VALID_APP_ENVS as readonly string[]).includes(value);
}

function resolveEnv(): AppEnv {
  const raw = process.env.APP_ENV ?? process.env.NEXT_PUBLIC_APP_ENV;

  if (raw == null || raw === "") {
    return "development";
  }

  if (isAppEnv(raw)) {
    return raw;
  }

  console.warn(
    `[config/env] Unknown APP_ENV value "${raw}". Falling back to "development".`,
  );
  return "development";
}

export const APP_ENV: AppEnv = resolveEnv();
export const envConfig: EnvConfig = envConfigs[APP_ENV];
