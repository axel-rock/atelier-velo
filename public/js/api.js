// Every call to the workshop's API goes through here.

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// The API is slow at times, but an answer that takes longer than this will not come.
const TIMEOUT = 15000;

async function request(path, options = {}) {
  const response = await fetch(`api${path}`, {
    // The workshop's data changes all day long: never let the browser reuse an old answer.
    cache: "no-store",
    ...options,
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, body?.error ?? `Erreur ${response.status}`);
  }
  return body;
}

function post(path, data = {}) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export const listRepairs = () => request("/repairs");
export const getRepair = (id) => request(`/repairs/${id}`);
export const advanceRepair = (id) => post(`/repairs/${id}/advance`);
export const getProposal = (id, signal) => request(`/repairs/${id}/message`, { signal });
export const getPart = (order, signal) => request(`/parts/${order}`, { signal });
export const listMessages = () => request("/sms");
export const sendSms = (message) => post("/sms", message);
export const reset = () => post("/reset");
