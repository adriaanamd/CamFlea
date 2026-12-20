import {
  Check,
  ChevronDown,
  Copy,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Unlock,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildCurlCommand,
  executeApiEndpoint,
  type ApiExecutionResult,
} from "@/features/admin/api-docs/api-docs-runner";
import { type ApiAuthLevel, type ApiEndpointSpec } from "@/features/admin/api-docs/api-docs-spec";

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

export function SwaggerOperationRow({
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
                        <td data-label="Name">
                          <code>{param.name}</code>
                          {param.required ? (
                            <span className="swagger-required-tag">* required</span>
                          ) : null}
                          <div className="swagger-param-in">in: {param.in}</div>
                        </td>
                        <td data-label="Type">
                          <code>{param.type}</code>
                          {param.enumValues ? (
                            <div className="swagger-enum-list">
                              Enum: {param.enumValues.join(", ")}
                            </div>
                          ) : null}
                        </td>
                        <td data-label="Description">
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
                          <td data-label="Field">
                            <code>{field.name}</code>
                            {field.required ? (
                              <span className="swagger-required-tag">* required</span>
                            ) : null}
                          </td>
                          <td data-label="Type">
                            <code>{field.type}</code>
                            {field.constraints ? (
                              <div className="swagger-enum-list">{field.constraints}</div>
                            ) : null}
                          </td>
                          <td data-label="Description">{field.description}</td>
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
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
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
