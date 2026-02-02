export interface Auth0Profile {
  id: string;
  displayName: string;
  name?: {
    familyName?: string;
    givenName?: string;
  };
  emails?: Array<{
    value: string;
  }>;
  picture?: string;
  user_id?: string;
  nickname?: string;
  _json?: any;
}

export interface Auth0User {
  accessToken: string;
  refreshToken?: string;
  profile: Auth0Profile;
}
