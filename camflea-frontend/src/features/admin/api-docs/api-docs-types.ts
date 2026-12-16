export type ApiMethod = "GET" | "POST";

export type ApiAuthLevel = "public" | "optional" | "authenticated" | "staff" | "admin";

export type ApiTag =
  | "Auth & Security"
  | "Marketplace & Feed"
  | "Listings"
  | "Transactions & Feedback"
  | "Messages & Notifications"
  | "Profiles"
  | "Storage"
  | "Trust, Safety & Admin"
  | "Server Functions";

export type ApiParamSpec = {
  name: string;
  in: "query";
  type: string;
  required: boolean;
  description: string;
  example?: string;
  enumValues?: string[];
};

export type ApiFieldSpec = {
  name: string;
  type: string;
  required: boolean;
  description: string;
  constraints?: string;
};

export type ApiResponseSpec = {
  status: number;
  description: string;
  example?: unknown;
};

export type ApiEndpointSpec = {
  id: string;
  functionName: string;
  path: string;
  method: ApiMethod;
  tag: ApiTag;
  summary: string;
  description: string;
  auth: ApiAuthLevel;
  mfaNote?: string;
  clientMethod?: string;
  sourceFile: string;
  rpcsAndTables: string[];
  kind: "edge-function" | "server-function";
  contentType?: "application/json" | "multipart/form-data";
  queryParams?: ApiParamSpec[];
  requestBody?: {
    required: boolean;
    description: string;
    contentType: "application/json" | "multipart/form-data";
    fields: ApiFieldSpec[];
    example: unknown;
  };
  responses: ApiResponseSpec[];
};
