export function assertReadOnlyWorkflowRequest(path, method = "GET") {
  const normalized = String(path).replace(/^\//, "");
  const verb = method.toUpperCase();
  if (verb === "POST" && normalized === "jobs/search") return;
  if (verb === "GET" && /^jobs\/[A-Za-z0-9_-]+(?:\/(?:comments|history))?(?:\?extProps=true)?$/.test(normalized)) return;
  throw new Error("Workflow changes and Teams notifications are disabled in this test app.");
}
