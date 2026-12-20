import {
  Braces,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Search,
  Server,
  Shield,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { SwaggerOperationRow } from "@/features/admin/api-docs/admin-api-operation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { executeApiEndpoint, getEdgeFunctionsBaseUrl } from "@/features/admin/api-docs/api-docs-runner";
import {
  buildOpenApiDocument,
  CAMFLEA_API_ENDPOINTS,
  CAMFLEA_API_TAGS,
  type ApiAuthLevel,
  type ApiEndpointSpec,
  type ApiMethod,
  type ApiTag,
} from "@/features/admin/api-docs/api-docs-spec";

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
                <Server aria-hidden="true" size={13} className="shrink-0" />
                <code title={baseUrl}>{baseUrl}</code>
                <button
                  type="button"
                  className="swagger-server-copy"
                  aria-label="Copy base URL"
                  onClick={() => void copyText("server-url", baseUrl)}
                >
                  {copiedKey === "server-url" ? (
                    <Check aria-hidden="true" size={13} />
                  ) : (
                    <Copy aria-hidden="true" size={13} />
                  )}
                </button>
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

      <div
        className="admin-toolbar swagger-toolbar"
        role="search"
        aria-label="Filter API endpoints"
      >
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
