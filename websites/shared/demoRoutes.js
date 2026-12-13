// Addresses of the Try PVADE demos (checklists/Try-PVADE-Redesign.md, step 6). Ids of the former demo gallery lead to
// the demo that replaced them; examples without a hands-on demo keep their "View example" page. Company, Documentation
// and the Demo site all link through this map, so an address changes in one place.
export const demoRoutes = {
  'booking-receipt': '#try/invoice',
  'master-detail-report': '#try/report?d=grouped&s=short',
  'chart-report': '#try/report?d=chart&s=short',
  'pdf-viewer-annotations-forms': '#try/viewer',
  'spreadsheet-import-export': '#demo/spreadsheet-import-export',
  'provider-migration-examples': '#demo/provider-migration-examples',
};

/** Hash route of a public demo; planned or unknown ids have none (decision L, checklists/Docs-Demo-Redesign.md). */
export function demoRoute(id) {
  const route = demoRoutes[id];
  if (!route) throw new Error(`No public demo with id "${id}"`);
  return route;
}
