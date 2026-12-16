import { jsonResponse } from '../_lib/http.js';
import { handleLoginEventRequest } from '../_lib/login-event-handler.js';

function methodNotAllowed(): Response {
  return jsonResponse(
    { code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' },
    405,
    { Allow: 'POST' },
  );
}

export async function POST(request: Request): Promise<Response> {
  return handleLoginEventRequest(request);
}

export function GET(): Response {
  return methodNotAllowed();
}

export function PUT(): Response {
  return methodNotAllowed();
}

export function PATCH(): Response {
  return methodNotAllowed();
}

export function DELETE(): Response {
  return methodNotAllowed();
}
