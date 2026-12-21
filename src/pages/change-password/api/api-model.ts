// Body of the request. The account goes in the query, like in the other endpoints
export interface PasswordChangeModel {
  currentPassword: string;
  newPassword: string;
}
