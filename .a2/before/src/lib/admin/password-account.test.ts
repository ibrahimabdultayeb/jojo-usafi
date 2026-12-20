import { beforeEach, expect, it, vi } from "vitest";
import { adoptPasswordLink, setPasswordForAccount } from "./password-account";
const auth = { getUser: vi.fn(), getSession: vi.fn(), signOut: vi.fn(), setSession: vi.fn(), updateUser: vi.fn() };
const client = () => auth as unknown as Parameters<typeof adoptPasswordLink>[0];
beforeEach(() => {
  vi.resetAllMocks();
  auth.getUser.mockResolvedValue({ data: { user: { id: "invited", email: "fixture@example.com" } }, error: null });
  auth.getSession.mockResolvedValue({ data: { session: { user: { id: "other" } } }, error: null });
  auth.signOut.mockResolvedValue({ error: null });
  auth.setSession.mockResolvedValue({ data: { session: { user: { id: "invited" } } }, error: null });
  auth.updateUser.mockResolvedValue({ error: null });
});
const hash = "#access_token=fixture-access&refresh_token=fixture-refresh&type=invite";
it("verifies the invite then locally signs out a different account before adoption", async () => {
  expect(await adoptPasswordLink(client(), hash)).toMatchObject({id:"invited",switched:true});
  expect(auth.getUser).toHaveBeenCalledWith("fixture-access");
  expect(auth.signOut).toHaveBeenCalledWith({scope:"local"});
  expect(auth.signOut.mock.invocationCallOrder[0]).toBeLessThan(auth.setSession.mock.invocationCallOrder[0]);
});
it.each(["#error=expired", "#access_token=only", "#type=invite"])("never falls back to the old account for %s", async fragment => {
  expect(await adoptPasswordLink(client(), fragment)).toBeNull();
  expect(auth.updateUser).not.toHaveBeenCalled();
  expect(auth.getSession).not.toHaveBeenCalled();
});
it("refuses adoption if signing out fails", async () => {
  auth.signOut.mockResolvedValue({error:{message:"offline"}});
  await expect(adoptPasswordLink(client(), hash)).rejects.toThrow("Could not switch accounts");
  expect(auth.setSession).not.toHaveBeenCalled();
});
it("does not sign out the same account", async () => {
  auth.getSession.mockResolvedValue({data:{session:{user:{id:"invited"}}},error:null});
  expect((await adoptPasswordLink(client(), hash))?.switched).toBe(false);
  expect(auth.signOut).not.toHaveBeenCalled();
});
it("does not change a password if another tab changed the account", async () => {
  expect((await setPasswordForAccount(client(),"other","fixture-password")).error).not.toBeNull();
  expect(auth.updateUser).not.toHaveBeenCalled();
});
it("supports verified code-callback sessions without a fragment", async () => {
  expect((await adoptPasswordLink(client(), ""))?.id).toBe("invited");
  expect(auth.setSession).not.toHaveBeenCalled();
  expect((await setPasswordForAccount(client(),"invited","fixture-password")).error).toBeNull();
});
