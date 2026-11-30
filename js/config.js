export const config = {
  clientId: "1bb6ea71-6a13-45d7-92e1-47dde3f8e7ce",
  tenantId: "a924841b-c707-4bc7-b859-f7a0d03a62f1",
  siteHost: "trustanavn.sharepoint.com",
  sitePath: "/sites/aog",
  redirectUri: location.origin + location.pathname,
  scopes: ["User.Read", "Sites.ReadWrite.All", "Sites.Manage.All"],
};
config.authority = `https://login.microsoftonline.com/${config.tenantId}`;
