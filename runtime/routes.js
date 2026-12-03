// English address (after #/) -> page file in ui/ (file names follow the Claude Design artifact).
export const ROUTES={
  'dashboard':'Main','shipments':'BangLo','shipment':'ChiTietLo','new-request':'YeuCauMoi',
  'follow-up':'FollowUp','contacts':'DanhBa','cases':'Case','feedback':'GopY','admin':'Report','price-sheet':'CongThuc',
  'm':'Phone','m/shipments':'PBangLo','m/shipment':'PChiTiet','m/new-request':'PYeuCau',
  'm/follow-up':'PFollowUp','m/contacts':'PDanhBa','m/cases':'PCase','m/admin':'PReport','m/price-sheet':'PCongThuc'
};
export const SLUGS=Object.fromEntries(Object.entries(ROUTES).map(([slug,file])=>[file,slug]));
// Reads the page file from an address. Old addresses (#/BangLo) still open and are rewritten to the English one.
export function resolve(hash,narrow){
  const path=decodeURIComponent(hash.replace(/^#\/?/,'')).split(/[?#]/)[0].replace(/\/+$/,'');
  if(ROUTES[path])return {file:ROUTES[path],slug:path};
  if(SLUGS[path])return {file:path,slug:SLUGS[path]};
  if(/^[A-Za-z][A-Za-z0-9]*$/.test(path)&&path)return {file:path,slug:path};
  const file=narrow?'Phone':'Main';
  return {file,slug:SLUGS[file]};
}
