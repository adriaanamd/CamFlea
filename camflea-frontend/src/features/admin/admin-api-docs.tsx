import { useMemo, useState } from "react";
import {
  Braces,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Lock,
  Play,
  RotateCcw,
  Search,
  Server,
  Shield,
  ShieldAlert,
  Terminal,
  Unlock,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildOpenApiDocument,
  CAMFLEA_API_ENDPOINTS,
  CAMFLEA_API_TAGS,
  type ApiAuthLevel,
  type ApiEndpointSpec,
  type ApiMethod,
  type ApiTag,
} from "@/features/admin/api-docs-spec";
import {
  buildCurlCommand,
  executeApiEndpoint,
  getEdgeFunctionsBaseUrl,
  type ApiExecutionResult,
} from "@/features/admin/api-docs-runner";

type MethodFilter = "ALL" | ApiMethod;
type AuthFilter = "all" | ApiAuthLevel;

const AUTH_META: Record<
  ApiAuthLevel,
  { label: string; toneClass: string; kind: "open" | "user" | "staff" | "admin" }
> = {
  public: { label: "Public", toneClass: "is-open", kind: "open" },
  optional: { label: "Public / Optional JWT", toneClass: "is-open", kind: "open" },
  authenticated: { label: "Student JWT", toneClass: "is-user", kind: "user" },
  staff: { label: "Staff (Admin / Mod)", toneClass: "is-staff", kind: "staff" },
  admin: { label: "Admin Only", toneClass: "is-admin", kind: "admin" },
};

function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function initialQueryValues(endpoint: ApiEndpointSpec): Record<string, string> {
  const entries: [string, string][] = [];
  for (const param of endpoint.queryParams ?? []) {
    entries.push([param.name, param.example ?? ""]);
  }
  return Object.fromEntries(entries);
}

function initialBodyText(endpoint: ApiEndpointSpec): string {
  if (!endpoint.requestBody) return "";
  return formatJson(endpoint.requestBody.example ?? {});
}

export function AdminApiDocs({
  endpoints = CAMFLEA_API_ENDPOINTS,
  executeEndpoint = executeApiEndpoint,
}: {
  endpoints?: ApiEndpointSpec[];
  executeEndpoint?: typeof executeApiEndpoint;
}) {
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<MethodFilter>("ALL");
  const [authFilter, setAuthFilter] = useState<AuthFilter>("all");
  const [selectedTag, setSelectedTag] = useState<"ALL" | ApiTag>("ALL");
  const [expandedOps, setExpandedOps] = useState<Record<string, boolean>>({
    "auth-session-get": true,
  });
  const [collapsedTags, setCollapsedTags] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);

  const baseUrl = useMemo(() => getEdgeFunctionsBaseUrl(), []);
  const openApiDoc = useMemo(() => buildOpenApiDocument(endpoints, baseUrl), [baseUrl, endpoints]);

  const stats = useMemo(() => {
    const uniqueFunctions = new Set(
      endpoints.filter((ep) => ep.kind === "edge-function").map((ep) => ep.functionName),
    );
    const protectedCount = endpoints.filter(
      (ep) => ep.auth !== "public" && ep.auth !== "optional",
    ).length;
    const staffAdminCount = endpoints.filter(
      (ep) => ep.auth === "staff" || ep.auth === "admin",
    ).length;
    return {
      totalOperations: endpoints.length,
      edgeFunctionCount: uniqueFunctions.size,
      protectedCount,
      staffAdminCount,
    };
  }, [endpoints]);

  const filteredEndpoints = useMemo(() => {
    const query = search.trim().toLowerCase();
    return endpoints.filter((endpoint) => {
      if (methodFilter !== "ALL" && endpoint.method !== methodFilter) return false;
      if (authFilter !== "all" && endpoint.auth !== authFilter) return false;
      if (selectedTag !== "ALL" && endpoint.tag !== selectedTag) return false;
      if (!query) return true;
      const haystack = [
        endpoint.functionName,
        endpoint.path,
        endpoint.method,
        endpoint.tag,
        endpoint.summary,
        endpoint.description,
        endpoint.clientMethod ?? "",
        endpoint.sourceFile,
        ...endpoint.rpcsAndTables,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [authFilter, endpoints, methodFilter, search, selectedTag]);

  const groupedByTag = useMemo(() => {
    return CAMFLEA_API_TAGS.map((tagMeta) => ({
      ...tagMeta,
      items: filteredEndpoints.filter((endpoint) => endpoint.tag === tagMeta.name),
    })).filter((group) => group.items.length > 0);
  }, [filteredEndpoints]);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Clipboard may be unavailable in non-secure contexts; ignore silently.
    }
  }

  function downloadOpenApiJson() {
    const json = JSON.stringify(openApiDoc, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "camflea-openapi-3.1.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function expandAll() {
    setCollapsedTags({});
    setExpandedOps(Object.fromEntries(filteredEndpoints.map((ep) => [ep.id, true])));
  }

  function collapseAll() {
    setExpandedOps({});
  }

  function toggleOp(id: string) {
    setExpandedOps((current) => ({ ...current, [id]: !current[id] }));
  }

  function toggleTag(tag: string) {
    setCollapsedTags((current) => ({ ...current, [tag]: !current[tag] }));
  }

  function resetFilters() {
    setSearch("");
    setMethodFilter("ALL");
    setAuthFilter("all");
    setSelectedTag("ALL");
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    methodFilter !== "ALL" ||
    authFilter !== "all" ||
    selectedTag !== "ALL";

  return (
    <section className="admin-workspace content-view swagger-workspace">
      <header className="admin-workspace-header">
        <div className="admin-workspace-title-block">
          <p className="eyebrow">CAMFLEA OPERATIONS · API REFERENCE</p>
          <h1>API documentation</h1>
          <p className="admin-workspace-subtitle">
            Swagger-style OpenAPI 3.1 reference across CamFlea&apos;s Supabase Edge Functions,
            Postgres RPCs, and server handlers.
          </p>
        </div>
        <div className="admin-header-actions swagger-header-actions">
          <Button type="button" variant="outline" size="sm" onClick={expandAll}>
            Expand all
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={collapseAll}>
            Collapse all
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyText("openapi-spec", JSON.stringify(openApiDoc, null, 2))}
          >
            {copiedKey === "openapi-spec" ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            {copiedKey === "openapi-spec" ? "Copied JSON" : "Copy OpenAPI JSON"}
          </Button>
          <Button type="button" size="sm" onClick={downloadOpenApiJson}>
            <Download aria-hidden="true" />
            Download spec
          </Button>
        </div>
      </header>

      <Card className="swagger-info-card">
        <div className="swagger-info-top">
          <div className="swagger-info-title">
            <div className="swagger-badge-row">
              <Badge className="swagger-oas-badge">OAS 3.1.0</Badge>
              <Badge variant="outline">v{openApiDoc.info.version}</Badge>
              <span className="swagger-server-pill">
                <Server aria-hidden="true" size={13} />
                <code>{baseUrl}</code>
              </span>
            </div>
            <h2>{openApiDoc.info.title}</h2>
            <p>{openApiDoc.info.description}</p>
          </div>
          <Button
            type="button"
            variant={showSecurityPanel ? "default" : "outline"}
            size="sm"
            className="swagger-auth-toggle"
            onClick={() => setShowSecurityPanel((open) => !open)}
          >
            <Shield aria-hidden="true" size={15} />
            Authorize &amp; headers
          </Button>
        </div>

        <div className="swagger-kpi-strip" aria-label="API coverage summary">
          <div className="swagger-kpi-item">
            <span>Total operations</span>
            <strong>{stats.totalOperations}</strong>
          </div>
          <div className="swagger-kpi-item">
            <span>Edge Functions</span>
            <strong>{stats.edgeFunctionCount}</strong>
          </div>
          <div className="swagger-kpi-item">
            <span>Auth protected</span>
            <strong>{stats.protectedCount}</strong>
          </div>
          <div className="swagger-kpi-item">
            <span>Staff &amp; admin</span>
            <strong>{stats.staffAdminCount}</strong>
          </div>
        </div>

        {showSecurityPanel ? (
          <div className="swagger-security-drawer" role="region" aria-label="Security schemes">
            <div className="swagger-security-grid">
              <div className="swagger-security-scheme">
                <div className="swagger-security-head">
                  <strong>SupabaseBearerJwt</strong>
                  <Badge variant="outline">HTTP Bearer</Badge>
                </div>
                <p>
                  Forwards the signed-in user&apos;s Supabase Auth JWT (`Authorization: Bearer
                  &lt;token&gt;`) so Postgres RLS and RPC checks stay authoritative.
                </p>
              </div>
              <div className="swagger-security-scheme">
                <div className="swagger-security-head">
                  <strong>SupabaseApiKey</strong>
                  <Badge variant="outline">Header: apikey</Badge>
                </div>
                <p>
                  Project publishable key injected automatically by{" "}
                  <code>camflea-frontend/src/lib/api/transport.ts</code>.
                </p>
              </div>
              <div className="swagger-security-scheme">
                <div className="swagger-security-head">
                  <strong>CamFleaMfaToken</strong>
                  <Badge variant="outline">Header: x-camflea-mfa-token</Badge>
                </div>
                <p>
                  Required by <code>requireUser()</code> whenever email MFA is enabled on the
                  caller&apos;s account.
                </p>
              </div>
            </div>
            <p className="swagger-security-note">
              Live &ldquo;Try it out&rdquo; requests run through <code>invokeFunction()</code> using
              your current authenticated admin session.
            </p>
          </div>
        ) : null}
      </Card>

      <div className="admin-toolbar swagger-toolbar" role="search" aria-label="Filter API endpoints">
        <div className="swagger-search-row">
          <div className="swagger-search-field">
            <Search aria-hidden="true" size={16} className="swagger-search-icon" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search path, summary, RPC, table, or camfleaApi method..."
              aria-label="Search API endpoints"
              className="swagger-search-input"
            />
            {search ? (
              <button
                type="button"
                className="swagger-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X aria-hidden="true" size={14} />
              </button>
            ) : null}
          </div>

          <div className="swagger-filter-controls">
            <div className="swagger-method-pills" role="group" aria-label="HTTP method filter">
              {(["ALL", "GET", "POST"] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setMethodFilter(method)}
                  className={`swagger-pill${methodFilter === method ? " is-active" : ""}`}
                >
                  {method}
                </button>
              ))}
            </div>

            <label className="swagger-auth-select-wrap">
              <span className="sr-only">Access level</span>
              <select
                aria-label="Access level"
                className="swagger-auth-select"
                value={authFilter}
                onChange={(event) => setAuthFilter(event.target.value as AuthFilter)}
              >
                <option value="all">All access levels</option>
                <option value="optional">Public / Optional JWT</option>
                <option value="authenticated">Student JWT</option>
                <option value="staff">Staff (Admin / Mod)</option>
                <option value="admin">Admin Only</option>
              </select>
            </label>

            <span className="admin-count-badge">
              Showing <strong>{filteredEndpoints.length}</strong> of {endpoints.length}
            </span>
          </div>
        </div>

        <div className="swagger-tag-pills" role="group" aria-label="Domain tag filter">
          <button
            type="button"
            className={`swagger-tag-pill${selectedTag === "ALL" ? " is-active" : ""}`}
            onClick={() => setSelectedTag("ALL")}
          >
            All domains ({endpoints.length})
          </button>
          {CAMFLEA_API_TAGS.map((tagMeta) => {
            const count = endpoints.filter((ep) => ep.tag === tagMeta.name).length;
            if (!count) return null;
            return (
              <button
                key={tagMeta.name}
                type="button"
                className={`swagger-tag-pill${selectedTag === tagMeta.name ? " is-active" : ""}`}
                onClick={() =>
                  setSelectedTag((current) => (current === tagMeta.name ? "ALL" : tagMeta.name))
                }
              >
                {tagMeta.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {groupedByTag.length === 0 ? (
        <Card className="swagger-empty-state">
          <Braces aria-hidden="true" size={26} />
          <h3>No endpoints match the current filters</h3>
          <p>Try clearing the search query or switching HTTP method and access filters.</p>
          {hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : null}
        </Card>
      ) : (
        <div className="swagger-tag-groups">
          {groupedByTag.map((group) => {
            const isTagCollapsed = Boolean(collapsedTags[group.name]);
            return (
              <section
                key={group.name}
                className="swagger-tag-section"
                aria-labelledby={`tag-${group.name}`}
              >
                <button
                  type="button"
                  className="swagger-tag-header"
                  aria-expanded={!isTagCollapsed}
                  onClick={() => toggleTag(group.name)}
                >
                  <div className="swagger-tag-heading">
                    <span className="swagger-tag-chevron" aria-hidden="true">
                      {isTagCollapsed ? <ChevronRight size={18} /> : <ChevronDown size={18} />}
                    </span>
                    <div>
                      <h2 id={`tag-${group.name}`}>{group.name}</h2>
                      <p>{group.description}</p>
                    </div>
                  </div>
                  <span className="admin-count-badge">
                    <strong>{group.items.length}</strong>{" "}
                    {group.items.length === 1 ? "operation" : "operations"}
                  </span>
                </button>

                {!isTagCollapsed ? (
                  <div className="swagger-ops-list">
                    {group.items.map((endpoint) => (
                      <SwaggerOperationRow
                        key={endpoint.id}
                        endpoint={endpoint}
                        baseUrl={baseUrl}
                        expanded={Boolean(expandedOps[endpoint.id])}
                        onToggle={() => toggleOp(endpoint.id)}
                        copiedKey={copiedKey}
                        onCopy={(key, text) => void copyText(key, text)}
                        executeEndpoint={executeEndpoint}
                      />
                    ))}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

function SwaggerOperationRow({
  endpoint,
  baseUrl,
  expanded,
  onToggle,
  copiedKey,
  onCopy,
  executeEndpoint,
}: {
  endpoint: ApiEndpointSpec;
  baseUrl: string;
  expanded: boolean;
  onToggle: () => void;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  executeEndpoint: typeof executeApiEndpoint;
}) {
  const [tryOutOpen, setTryOutOpen] = useState(false);
  const [queryValues, setQueryValues] = useState<Record<string, string>>(() =>
    initialQueryValues(endpoint),
  );
  const [bodyText, setBodyText] = useState<string>(() => initialBodyText(endpoint));
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ApiExecutionResult | null>(null);
  const [selectedResponseStatus, setSelectedResponseStatus] = useState<number>(
    endpoint.responses[0]?.status ?? 200,
  );

  const authMeta = AUTH_META[endpoint.auth];
  const methodClass = endpoint.method === "GET" ? "is-get" : "is-post";
  const activeResponse =
    endpoint.responses.find((item) => item.status === selectedResponseStatus) ??
    endpoint.responses[0];

  const curlSnippet = useMemo(
    () => buildCurlCommand(endpoint, queryValues, bodyText, baseUrl),
    [baseUrl, bodyText, endpoint, queryValues],
  );

  async function handleExecute() {
    setRunning(true);
    try {
      const outcome = await executeEndpoint(endpoint, queryValues, bodyText);
      setResult(outcome);
    } finally {
      setRunning(false);
    }
  }

  function handleResetTryOut() {
    setQueryValues(initialQueryValues(endpoint));
    setBodyText(initialBodyText(endpoint));
    setResult(null);
  }

  return (
    <article className={`swagger-op ${methodClass}${expanded ? " is-expanded" : ""}`}>
      <button
        type="button"
        className="swagger-op-summary"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <div className="swagger-op-summary-left">
          <span className={`swagger-method-badge ${methodClass}`}>{endpoint.method}</span>
          <code className="swagger-op-path">{endpoint.path}</code>
          <span className="swagger-op-desc">{endpoint.summary}</span>
        </div>
        <div className="swagger-op-summary-right">
          {endpoint.mfaNote ? (
            <span className="swagger-mfa-pill" title={endpoint.mfaNote}>
              MFA
            </span>
          ) : null}
          <span className={`swagger-auth-pill ${authMeta.toneClass}`}>
            {authMeta.kind === "open" ? (
              <Unlock aria-hidden="true" size={12} />
            ) : authMeta.kind === "admin" ? (
              <ShieldAlert aria-hidden="true" size={12} />
            ) : (
              <Lock aria-hidden="true" size={12} />
            )}
            {authMeta.label}
          </span>
          <ChevronDown
            aria-hidden="true"
            size={16}
            className={`swagger-op-chevron${expanded ? " is-rotated" : ""}`}
          />
        </div>
      </button>

      {expanded ? (
        <div className="swagger-op-body">
          <div className="swagger-op-overview">
            <p className="swagger-op-full-desc">{endpoint.description}</p>
            <div className="swagger-op-meta-grid">
              <div>
                <span className="swagger-meta-label">Source handler</span>
                <code className="swagger-meta-code">{endpoint.sourceFile}</code>
              </div>
              {endpoint.clientMethod ? (
                <div>
                  <span className="swagger-meta-label">Frontend client</span>
                  <code className="swagger-meta-code">{endpoint.clientMethod}</code>
                </div>
              ) : null}
              <div>
                <span className="swagger-meta-label">Tables, RPCs &amp; storage</span>
                <div className="swagger-resource-list">
                  {endpoint.rpcsAndTables.map((resource) => (
                    <code key={resource} className="swagger-resource-chip">
                      {resource}
                    </code>
                  ))}
                </div>
              </div>
            </div>
            {endpoint.mfaNote ? (
              <p className="swagger-mfa-note">
                <strong>MFA behavior:</strong> {endpoint.mfaNote}
              </p>
            ) : null}
          </div>

          <div className="swagger-subblock">
            <div className="swagger-subblock-header">
              <h3>Parameters</h3>
              <Button
                type="button"
                variant={tryOutOpen ? "secondary" : "outline"}
                size="sm"
                onClick={() => setTryOutOpen((open) => !open)}
              >
                {tryOutOpen ? "Close Try it out" : "Try it out"}
              </Button>
            </div>

            {endpoint.queryParams?.length ? (
              <div className="swagger-table-wrap">
                <table className="swagger-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {endpoint.queryParams.map((param) => (
                      <tr key={param.name}>
                        <td>
                          <code>{param.name}</code>
                          {param.required ? (
                            <span className="swagger-required-tag">* required</span>
                          ) : null}
                          <div className="swagger-param-in">in: {param.in}</div>
                        </td>
                        <td>
                          <code>{param.type}</code>
                          {param.enumValues ? (
                            <div className="swagger-enum-list">
                              Enum: {param.enumValues.join(", ")}
                            </div>
                          ) : null}
                        </td>
                        <td>
                          <p>{param.description}</p>
                          {tryOutOpen ? (
                            <div className="swagger-try-input-wrap">
                              <Label htmlFor={`${endpoint.id}-q-${param.name}`} className="sr-only">
                                {param.name}
                              </Label>
                              <Input
                                id={`${endpoint.id}-q-${param.name}`}
                                value={queryValues[param.name] ?? ""}
                                onChange={(event) =>
                                  setQueryValues((prev) => ({
                                    ...prev,
                                    [param.name]: event.target.value,
                                  }))
                                }
                                placeholder={param.example ?? `Enter ${param.name}`}
                              />
                            </div>
                          ) : param.example ? (
                            <div className="swagger-example-inline">
                              Example: <code>{param.example}</code>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="swagger-none-text">No query parameters.</p>
            )}
          </div>

          {endpoint.requestBody ? (
            <div className="swagger-subblock">
              <div className="swagger-subblock-header">
                <h3>
                  Request body{" "}
                  {endpoint.requestBody.required ? (
                    <span className="swagger-required-tag">* required</span>
                  ) : null}
                </h3>
                <Badge variant="outline">{endpoint.requestBody.contentType}</Badge>
              </div>
              <p className="swagger-subblock-desc">{endpoint.requestBody.description}</p>

              {endpoint.requestBody.fields.length ? (
                <div className="swagger-table-wrap">
                  <table className="swagger-table">
                    <thead>
                      <tr>
                        <th>Field</th>
                        <th>Type</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {endpoint.requestBody.fields.map((field) => (
                        <tr key={field.name}>
                          <td>
                            <code>{field.name}</code>
                            {field.required ? (
                              <span className="swagger-required-tag">* required</span>
                            ) : null}
                          </td>
                          <td>
                            <code>{field.type}</code>
                            {field.constraints ? (
                              <div className="swagger-enum-list">{field.constraints}</div>
                            ) : null}
                          </td>
                          <td>{field.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {tryOutOpen ? (
                <div className="swagger-try-body-wrap">
                  <div className="swagger-code-bar">
                    <Label htmlFor={`${endpoint.id}-body`}>
                      Payload ({endpoint.requestBody.contentType})
                    </Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setBodyText(initialBodyText(endpoint))}
                    >
                      <RotateCcw aria-hidden="true" size={13} />
                      Reset example
                    </Button>
                  </div>
                  <Textarea
                    id={`${endpoint.id}-body`}
                    rows={7}
                    className="swagger-json-editor"
                    value={bodyText}
                    onChange={(event) => setBodyText(event.target.value)}
                  />
                </div>
              ) : (
                <div className="swagger-code-block">
                  <div className="swagger-code-bar">
                    <span>Example payload</span>
                    <button
                      type="button"
                      className="swagger-copy-btn"
                      onClick={() =>
                        onCopy(`${endpoint.id}-req`, formatJson(endpoint.requestBody?.example))
                      }
                    >
                      {copiedKey === `${endpoint.id}-req` ? (
                        <Check aria-hidden="true" size={13} />
                      ) : (
                        <Copy aria-hidden="true" size={13} />
                      )}
                      {copiedKey === `${endpoint.id}-req` ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre>{formatJson(endpoint.requestBody.example)}</pre>
                </div>
              )}
            </div>
          ) : null}

          {tryOutOpen ? (
            <div className="swagger-execute-panel">
              <div className="swagger-execute-bar">
                <div className="swagger-execute-actions">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleExecute()}
                    disabled={running}
                  >
                    <Play aria-hidden="true" size={14} />
                    {running ? "Executing..." : "Execute"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={handleResetTryOut}>
                    Clear response
                  </Button>
                </div>
                {endpoint.method === "POST" ? (
                  <span className="swagger-live-warning">
                    Live Edge Function call using your signed-in admin session.
                  </span>
                ) : null}
              </div>

              <div className="swagger-code-block">
                <div className="swagger-code-bar">
                  <span>
                    <Terminal aria-hidden="true" size={13} className="inline mr-1" />
                    cURL
                  </span>
                  <button
                    type="button"
                    className="swagger-copy-btn"
                    onClick={() => onCopy(`${endpoint.id}-curl`, curlSnippet)}
                  >
                    {copiedKey === `${endpoint.id}-curl` ? (
                      <Check aria-hidden="true" size={13} />
                    ) : (
                      <Copy aria-hidden="true" size={13} />
                    )}
                    {copiedKey === `${endpoint.id}-curl` ? "Copied" : "Copy cURL"}
                  </button>
                </div>
                <pre>{curlSnippet}</pre>
              </div>

              {result ? (
                <div
                  className={`swagger-live-result${result.ok ? " is-ok" : " is-err"}`}
                  role="status"
                >
                  <div className="swagger-code-bar">
                    <span>
                      {result.ok
                        ? `Server response · ${result.status} OK · ${result.durationMs} ms`
                        : `Execution error · ${result.durationMs} ms`}
                    </span>
                    <button
                      type="button"
                      className="swagger-copy-btn"
                      onClick={() =>
                        onCopy(
                          `${endpoint.id}-live`,
                          result.ok ? formatJson(result.data) : result.errorMessage,
                        )
                      }
                    >
                      {copiedKey === `${endpoint.id}-live` ? (
                        <Check aria-hidden="true" size={13} />
                      ) : (
                        <Copy aria-hidden="true" size={13} />
                      )}
                      {copiedKey === `${endpoint.id}-live` ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre>{result.ok ? formatJson(result.data) : result.errorMessage}</pre>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="swagger-subblock">
            <div className="swagger-subblock-header">
              <h3>Responses</h3>
              <div className="swagger-response-tabs" role="tablist" aria-label="Response codes">
                {endpoint.responses.map((response) => (
                  <button
                    key={response.status}
                    type="button"
                    role="tab"
                    aria-selected={activeResponse?.status === response.status}
                    className={`swagger-status-tab${
                      activeResponse?.status === response.status ? " is-active" : ""
                    }${response.status >= 400 ? " is-error" : " is-success"}`}
                    onClick={() => setSelectedResponseStatus(response.status)}
                  >
                    {response.status}
                  </button>
                ))}
              </div>
            </div>

            {activeResponse ? (
              <div className="swagger-response-detail">
                <p className="swagger-subblock-desc">
                  <strong>{activeResponse.status}</strong> — {activeResponse.description}
                </p>
                {activeResponse.example !== undefined ? (
                  <div className="swagger-code-block">
                    <div className="swagger-code-bar">
                      <span>application/json</span>
                      <button
                        type="button"
                        className="swagger-copy-btn"
                        onClick={() =>
                          onCopy(
                            `${endpoint.id}-res-${activeResponse.status}`,
                            formatJson(activeResponse.example),
                          )
                        }
                      >
                        {copiedKey === `${endpoint.id}-res-${activeResponse.status}` ? (
                          <Check aria-hidden="true" size={13} />
                        ) : (
                          <Copy aria-hidden="true" size={13} />
                        )}
                        {copiedKey === `${endpoint.id}-res-${activeResponse.status}`
                          ? "Copied"
                          : "Copy"}
                      </button>
                    </div>
                    <pre>{formatJson(activeResponse.example)}</pre>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
}
