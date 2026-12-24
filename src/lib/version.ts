import { ApiVersion, ClientOptions } from "@/types";

const V2_PATH = /(?:^|\/)v2(?:\/|$)/;
const V3_PATH = /(?:^|\/)v3(?:\/|$)/;

export function inferApiVersion(apiPath?: string): ApiVersion | undefined {
  if (!apiPath) {
    return undefined;
  }
  if (V2_PATH.test(apiPath)) {
    return 2;
  }
  if (V3_PATH.test(apiPath)) {
    return 3;
  }
  return undefined;
}

export function resolveApiVersion(
  options: Pick<ClientOptions, "apiPath" | "apiVersion">
): ApiVersion {
  if (options.apiVersion === 2 || options.apiVersion === 3) {
    return options.apiVersion;
  }
  return inferApiVersion(options.apiPath) ?? 3;
}

export function resolveApiPath(
  options: Pick<ClientOptions, "apiPath" | "apiVersion">,
  version: ApiVersion = resolveApiVersion(options)
): string {
  if (options.apiPath) {
    return options.apiPath;
  }
  return version === 2 ? "/api/v2" : "/api/v3";
}

export function requireV3(version: ApiVersion, feature: string): void {
  if (version !== 3) {
    throw new Error(`${feature} requires API v3`);
  }
}
