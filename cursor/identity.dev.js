// Cursor app identity: the simulated viewer for local development. Yours to edit; add-app-identity seeds this file once and never rewrites it.
// This viewer is used only when NODE_ENV is not production and DEV_FAKE_VIEWER=1. A production server never reads it.
// The viewer is invented. Change the fields to see another role or email (teamRole: "member"), or set DEV_VIEWER to null to see the signed-out state (missing_header, 401 from requireIdentity), which every page still has to render. Never write a real person's identity here.

/** @type {import("./identity.js").DevViewer | null} */
export const DEV_VIEWER = {
  sub: "user:dev",
  email: "dev@example.com",
  name: "Dev Viewer",
  teamId: 1,
  teamRole: "admin",
};
