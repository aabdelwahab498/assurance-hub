/** Platform Settings — DTOs. */
export interface ApiKeyDraft {
  name: string;
  scopes: string[];
}

export interface ApiKeyIssuedDto {
  key: import("./models").ApiKey;
  secret: string;
}
