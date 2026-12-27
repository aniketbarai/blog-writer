import { describe, expect, it } from "vitest";
import { isPrivateIp } from "./safe-request";

describe("SSRF IP filtering", () => {
  it.each(["127.0.0.1", "10.0.0.1", "169.254.169.254", "192.168.1.1", "0.0.0.0", "::1", "fc00::1", "::ffff:127.0.0.1", "100.64.0.1"]) ("blocks %s", (ip) => expect(isPrivateIp(ip)).toBe(true));
  it.each(["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"]) ("allows public %s", (ip) => expect(isPrivateIp(ip)).toBe(false));
});
