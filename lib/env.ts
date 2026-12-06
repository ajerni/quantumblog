function read(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function supabaseUrl(): string {
  return read("NEXT_PUBLIC_SUPABASE_URL");
}

export function supabaseAnonKey(): string {
  return read("NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

export function supabaseServiceRoleKey(): string {
  return read("SUPABASE_SERVICE_ROLE_KEY");
}

export function siteConfigured(): boolean {
  return Boolean(supabaseUrl() && supabaseAnonKey());
}

export function ingestConfigured(): boolean {
  return Boolean(
    supabaseUrl() &&
      supabaseServiceRoleKey() &&
      read("EXA_API_KEY") &&
      read("OPENROUTER_API_KEY") &&
      read("OPENROUTER_MODEL") &&
      read("S3_ENDPOINT") &&
      read("S3_BUCKET") &&
      read("S3_ACCESS_KEY") &&
      read("S3_SECRET_KEY"),
  );
}

export function s3Config() {
  return {
    endpoint: read("S3_ENDPOINT"),
    bucket: read("S3_BUCKET"),
    region: read("S3_REGION") || "us-east-1",
    accessKey: read("S3_ACCESS_KEY"),
    secretKey: read("S3_SECRET_KEY"),
  };
}
